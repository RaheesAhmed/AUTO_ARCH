
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ResearchState, 
  LogEntry, 
  AgentRole, 
  Architecture, 
  ExperimentResult,
  ResearchConfig
} from './types';
import { callAgentStream, generateArchitectureTool, savePrincipleTool } from './services/geminiService';
import GenerativeWorkspace from './components/GenerativeWorkspace';
import { Play, Square, Send, Paperclip, Mic, Settings, Command, X, Check, Activity, Sparkles, ChevronDown } from 'lucide-react';
import { DEFAULT_MAX_ITERATIONS } from './constants';

const INITIAL_CONFIG: ResearchConfig = {
    maxIterations: DEFAULT_MAX_ITERATIONS,
    useSyntheticTraining: true
};

const INITIAL_STATE: ResearchState = {
  config: INITIAL_CONFIG,
  currentIteration: 0,
  activeHypothesis: null,
  generatedArchitectures: [],
  completedExperiments: [],
  discoveredPrinciples: [],
  breakthroughDetected: false,
  isRunActive: false,
  statusMessage: "System Ready",
  activeAgent: null,
  researchPaper: null,
  userInput: "",
  userFiles: []
};

const generateId = () => Math.random().toString(36).substring(2, 9);

function App() {
  const [state, setState] = useState<ResearchState>(INITIAL_STATE);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const stateRef = useRef(state);
  const logsRef = useRef(logs);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    stateRef.current = state;
    logsRef.current = logs;
  }, [state, logs]);

  // Auto-scroll to bottom when logs update
  useEffect(() => {
    if (scrollRef.current) {
        // Only auto-scroll if we are near bottom or it's a new log
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs.length, state.activeAgent]);

  const addLog = (role: AgentRole, content: string, type: LogEntry['type'] = 'info', artifacts?: LogEntry['artifacts']) => {
    const iter = stateRef.current.currentIteration || 1; 
    const entry: LogEntry = {
      id: generateId(),
      iteration: iter, 
      timestamp: Date.now(),
      role,
      content,
      type,
      artifacts
    };
    setLogs(prev => [...prev, entry]);
    setActiveLogId(entry.id);
    return entry.id;
  };

  const updateLogContent = (id: string, content: string) => {
    setLogs(prev => prev.map(log => log.id === id ? { ...log, content } : log));
  };

  const updateStatus = (msg: string, agent?: AgentRole) => {
    setState(prev => ({ 
      ...prev, 
      statusMessage: msg,
      activeAgent: agent || null
    }));
  };

  const runOrchestrationLoop = useCallback(async () => {
    if (!stateRef.current.isRunActive) return;
    
    // Check Termination
    if (stateRef.current.breakthroughDetected || stateRef.current.currentIteration >= stateRef.current.config.maxIterations) {
      if (!stateRef.current.researchPaper) {
        updateStatus("Finalizing Research...", AgentRole.WRITER);
        const logId = addLog(AgentRole.WRITER, "Generating Research Paper...", 'action');
        
        const context = `
          Completed ${stateRef.current.currentIteration} iterations.
          Discovered Principles: ${JSON.stringify(stateRef.current.discoveredPrinciples)}
        `;
        
        const response = await callAgentStream(
            AgentRole.WRITER, 
            context, 
            [], 
            [],
            (chunk) => updateLogContent(logId, chunk)
        );
        
        setState(prev => ({
          ...prev,
          researchPaper: response.text,
          isRunActive: false,
          statusMessage: "Mission Complete",
          activeAgent: null
        }));
      }
      return;
    }

    const currentIter = stateRef.current.currentIteration + 1;
    setState(prev => ({ ...prev, currentIteration: currentIter }));
    
    // --- 1. DIRECTOR ---
    updateStatus("Formulating Hypothesis", AgentRole.DIRECTOR);
    const dirLogId = addLog(AgentRole.DIRECTOR, "", 'action');
    
    const dirContext = `
      Iteration: ${currentIter}.
      Current Principles: ${JSON.stringify(stateRef.current.discoveredPrinciples)}.
      User Guidance: ${stateRef.current.userInput || "None"}.
    `;
    if (stateRef.current.userInput) setState(prev => ({...prev, userInput: ""}));

    const dirRes = await callAgentStream(
        AgentRole.DIRECTOR, 
        dirContext, 
        stateRef.current.userFiles, 
        [], 
        (chunk) => updateLogContent(dirLogId, chunk)
    );

    const citations = dirRes.groundingChunks?.map(c => c.web?.uri || "").filter(Boolean);
    setLogs(prev => prev.map(log => log.id === dirLogId ? { 
        ...log, 
        artifacts: { citations } 
    } : log));

    const hypothesis = dirRes.text;
    setState(prev => ({ ...prev, activeHypothesis: hypothesis }));
    
    await new Promise(r => setTimeout(r, 1000));

    // --- 2. GENERATOR ---
    updateStatus("Designing Architecture", AgentRole.GENERATOR);
    const genLogId = addLog(AgentRole.GENERATOR, "", 'action');

    const genRes = await callAgentStream(
        AgentRole.GENERATOR,
        `Hypothesis: ${hypothesis}. \nIMPORTANT: Calculate parameters using Python first.`,
        [],
        [generateArchitectureTool],
        (chunk) => updateLogContent(genLogId, chunk)
    );

    if (genRes.executableCode) {
        setLogs(prev => prev.map(log => log.id === genLogId ? {
            ...log,
            artifacts: {
                code: genRes.executableCode,
                executionOutput: genRes.codeExecutionResult?.output
            }
        } : log));
    }

    let newArch: Architecture | null = null;
    if (genRes.functionCalls?.length) {
        const call = genRes.functionCalls.find(fc => fc.name === 'generate_architecture');
        if (call) {
            const args = call.args as any;
            newArch = {
                id: generateId(),
                iteration: currentIter,
                name: args.name,
                description: args.description,
                layers: args.layers
            };
            setState(prev => ({
                ...prev,
                generatedArchitectures: [...prev.generatedArchitectures, newArch!]
            }));
        }
    }

    if (!newArch) {
        addLog(AgentRole.SYSTEM, "Generation failed. Retrying...", 'error');
        runOrchestrationLoop(); 
        return;
    }

    await new Promise(r => setTimeout(r, 1000));

    // --- 3. EXECUTOR ---
    updateStatus("Running Computation", AgentRole.EXECUTOR);
    const execLogId = addLog(AgentRole.EXECUTOR, "", 'action');

    const execRes = await callAgentStream(
        AgentRole.EXECUTOR,
        `Architecture: ${JSON.stringify(newArch)}. \nTask: Perform REAL computation/training as per instructions.`,
        [],
        [], 
        (chunk) => updateLogContent(execLogId, chunk)
    );

    if (execRes.executableCode) {
         setLogs(prev => prev.map(log => log.id === execLogId ? {
            ...log,
            artifacts: {
                code: execRes.executableCode,
                executionOutput: execRes.codeExecutionResult?.output
            }
        } : log));
    }

    const output = execRes.codeExecutionResult?.output || "";
    const accMatch = output.match(/Accuracy:?\s*0?\.?(\d+)/i) || output.match(/(\d+\.\d+)%/);
    const accuracy = accMatch ? parseFloat(accMatch[1]) / (accMatch[0].includes('%') ? 100 : 100) : 0.0; 
    
    const lossCurve: any[] = [];
    const lines = output.split('\n');
    lines.forEach(line => {
        const epochM = line.match(/Epoch\s+(\d+)/i);
        const lossM = line.match(/Loss[:\s]+([\d\.]+)/i);
        if (epochM && lossM) {
            lossCurve.push({
                epoch: parseInt(epochM[1]),
                loss: parseFloat(lossM[1]),
                accuracy: accuracy
            });
        }
    });

    if (lossCurve.length === 0) {
        lossCurve.push({ epoch: 1, loss: 0.5, accuracy });
    }

    const result: ExperimentResult = {
        architectureId: newArch.id,
        iteration: currentIter,
        finalAccuracy: accuracy,
        trainingTime: 100,
        convergenceEpoch: lossCurve.length,
        lossCurve: lossCurve,
        status: 'completed'
    };

    setState(prev => ({
        ...prev,
        completedExperiments: [...prev.completedExperiments, result]
    }));

    await new Promise(r => setTimeout(r, 1000));

    // --- 4. ANALYZER ---
    updateStatus("Analyzing Data", AgentRole.ANALYZER);
    const anaLogId = addLog(AgentRole.ANALYZER, "", 'action');

    const anaRes = await callAgentStream(
        AgentRole.ANALYZER,
        `Hypothesis: ${hypothesis}. \nReal Execution Output: ${output}`,
        [],
        [],
        (chunk) => updateLogContent(anaLogId, chunk)
    );

    await new Promise(r => setTimeout(r, 1000));

    // --- 5. SYNTHESIZER ---
    updateStatus("Updating Knowledge", AgentRole.SYNTHESIZER);
    const synLogId = addLog(AgentRole.SYNTHESIZER, "", 'action');

    const synRes = await callAgentStream(
        AgentRole.SYNTHESIZER,
        `Analyzer Report: ${anaRes.text}`,
        [],
        [savePrincipleTool],
        (chunk) => updateLogContent(synLogId, chunk)
    );

    if (synRes.functionCalls?.length) {
        const call = synRes.functionCalls.find(fc => fc.name === 'save_principle');
        if (call) {
             const args = call.args as any;
             setState(prev => ({
                 ...prev,
                 discoveredPrinciples: [...prev.discoveredPrinciples, args.principle],
                 breakthroughDetected: args.confidence > 0.98
             }));
        }
    }

    await new Promise(r => setTimeout(r, 1000));
    setTimeout(() => runOrchestrationLoop(), 100);

  }, []);

  useEffect(() => {
    if (state.isRunActive && state.currentIteration === 0) {
      runOrchestrationLoop();
    }
  }, [state.isRunActive, runOrchestrationLoop, state.currentIteration]);

  const handleUserSubmit = () => {
      if (!state.userInput.trim() && state.userFiles.length === 0) return;
      addLog(AgentRole.USER, state.userInput || "Sent attachments.");
      if (!state.isRunActive) {
          setState(prev => ({ ...prev, isRunActive: true }));
      }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
          setState(prev => ({...prev, userFiles: Array.from(e.target.files || [])}));
      }
  };

  return (
    <div className="h-screen w-screen bg-[#02040a] text-cyber-100 font-sans flex flex-col overflow-hidden relative selection:bg-cyber-accent/20">
        <div className="scanline-overlay fixed inset-0 pointer-events-none z-50 opacity-10"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-grid-pattern bg-[length:32px_32px] opacity-[0.03] pointer-events-none"></div>

        {/* Settings Modal */}
        {showSettings && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                <div className="glass-panel-heavy rounded-xl p-6 max-w-md w-full shadow-2xl animate-fade-in-up border border-cyber-600/50">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-cyber-100 flex items-center gap-2 font-mono">
                            <Settings className="w-5 h-5 text-cyber-400" /> SYSTEM_CONFIG
                        </h2>
                        <button onClick={() => setShowSettings(false)} className="text-cyber-500 hover:text-white transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="block text-xs font-bold text-cyber-400 uppercase tracking-widest mb-2">
                                Max Research Cycles
                            </label>
                            <input 
                                type="number" 
                                min="1" max="50"
                                value={state.config.maxIterations}
                                onChange={(e) => setState(prev => ({...prev, config: {...prev.config, maxIterations: parseInt(e.target.value)}}))}
                                className="w-full bg-cyber-900/50 border border-cyber-600 rounded p-3 text-cyber-100 focus:border-cyber-accent outline-none font-mono"
                            />
                        </div>
                        
                        <div 
                             className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all ${state.config.useSyntheticTraining ? 'bg-green-900/10 border-green-800' : 'bg-cyber-900/30 border-cyber-700 hover:border-cyber-500'}`}
                             onClick={() => setState(prev => ({...prev, config: {...prev.config, useSyntheticTraining: !prev.config.useSyntheticTraining}}))}
                        >
                             <div className={`w-5 h-5 rounded border flex items-center justify-center ${state.config.useSyntheticTraining ? 'bg-green-500 border-green-400' : 'border-cyber-500'}`}>
                                 {state.config.useSyntheticTraining && <Check className="w-3 h-3 text-black" />}
                             </div>
                             <div>
                                 <div className="text-sm font-bold text-cyber-100">Force Real Computation</div>
                                 <div className="text-xs text-cyber-500 mt-1">Require Executor to run actual Python code.</div>
                             </div>
                        </div>

                        <button onClick={() => setShowSettings(false)} className="w-full py-3 bg-cyber-600 hover:bg-cyber-500 rounded text-white font-bold uppercase tracking-wider shadow-lg shadow-cyber-900/50 transition-all">
                            Apply Configuration
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* 1. HEADER (Slim) */}
        <header className="h-14 border-b border-cyber-800/50 bg-[#02040a]/80 backdrop-blur-lg flex items-center justify-between px-6 shrink-0 z-40 sticky top-0">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-cyber-900 border border-cyber-700 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(0,240,255,0.1)]">
                    <Command className="w-4 h-4 text-cyber-accent" />
                </div>
                <h1 className="font-mono font-bold tracking-tight text-lg text-white">
                    AUTO_ARCH <span className="text-cyber-500 text-xs ml-1 font-sans">OS v3.0</span>
                </h1>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-cyber-900/50 rounded-full border border-cyber-800">
                     <span className={`w-1.5 h-1.5 rounded-full ${state.isRunActive ? 'bg-green-500 animate-pulse' : 'bg-cyber-600'}`}></span>
                     <span className="text-[10px] font-mono text-cyber-400 uppercase tracking-widest w-24 text-center">{state.statusMessage}</span>
                </div>

                <button 
                    onClick={() => setShowSettings(true)}
                    className="p-2 hover:bg-cyber-800 rounded-full text-cyber-400 hover:text-white transition-colors"
                >
                    <Settings className="w-4 h-4" />
                </button>
            </div>
        </header>

        {/* 2. INPUT DECK (Top Prominent) */}
        <div className="z-30 bg-[#02040a] border-b border-cyber-800/50 pb-6 pt-4 px-4 shadow-2xl shadow-black/50">
            <div className="max-w-4xl mx-auto space-y-3">
                
                {/* Prompt Bar */}
                <div className="glass-panel rounded-xl p-1.5 flex items-center gap-2 relative transition-all ring-1 ring-cyber-700/50 focus-within:ring-cyber-500 focus-within:ring-2 shadow-[0_4px_20px_rgba(0,0,0,0.5)] bg-[#08101f]">
                     <div className="flex gap-1 border-r border-cyber-800 pr-2 mr-1">
                         <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
                         <button 
                            onClick={() => fileInputRef.current?.click()} 
                            className={`p-3 rounded-lg transition-all relative group ${state.userFiles.length > 0 ? 'bg-cyber-800 text-cyber-accent' : 'hover:bg-cyber-800 text-cyber-400'}`}
                            title="Attach PDF/Images"
                         >
                             <Paperclip className="w-5 h-5" />
                             {state.userFiles.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-cyber-accent rounded-full animate-pulse border border-black"></span>}
                         </button>
                     </div>
                     
                     <div className="flex-1">
                         <input 
                            type="text" 
                            value={state.userInput}
                            onChange={(e) => setState(prev => ({...prev, userInput: e.target.value}))}
                            onKeyDown={(e) => e.key === 'Enter' && handleUserSubmit()}
                            placeholder="Input research parameters or specific architectural constraints..."
                            className="w-full bg-transparent border-none outline-none focus:ring-0 text-base font-sans text-cyber-100 placeholder-cyber-600 h-10 px-2"
                         />
                     </div>
                     
                     <button 
                        onClick={() => {
                            if (state.isRunActive) {
                                setState(prev => ({ ...prev, isRunActive: false }));
                            } else {
                                handleUserSubmit();
                            }
                        }}
                        className={`px-6 py-3 rounded-lg shadow-lg transition-all font-bold tracking-wide flex items-center gap-2 ${
                            state.isRunActive
                            ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/50'
                            : (!state.userInput.trim() && state.userFiles.length === 0) 
                                ? 'bg-cyber-800 text-cyber-600 cursor-not-allowed border border-cyber-700'
                                : 'bg-cyber-accent text-cyber-950 hover:bg-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.4)]'
                        }`}
                     >
                         {state.isRunActive ? <Square className="w-4 h-4 fill-current" /> : <Sparkles className="w-4 h-4" />}
                         {state.isRunActive ? 'HALT' : 'INITIATE'}
                     </button>
                </div>

                {/* File Chips */}
                {state.userFiles.length > 0 && (
                    <div className="flex gap-2 pl-2">
                        {state.userFiles.map((f, i) => (
                            <div key={i} className="flex items-center gap-2 text-[10px] bg-cyber-800/80 border border-cyber-700 rounded-full px-3 py-1 text-cyber-300 animate-fade-in">
                                <span className="truncate max-w-[150px] font-mono">{f.name}</span>
                                <button onClick={() => setState(prev => ({...prev, userFiles: prev.userFiles.filter((_, idx) => idx !== i)}))} className="hover:text-white rounded-full bg-black/20 p-0.5">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* 3. MAIN FEED (Scrollable) */}
        <div className="flex-1 overflow-y-auto scroll-smooth relative" ref={scrollRef}>
            <div className="max-w-4xl mx-auto p-6 pb-20 min-h-full flex flex-col justify-end">
                {logs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-cyber-600 opacity-50 space-y-4 my-auto">
                        <div className="w-20 h-20 rounded-full border border-cyber-800 flex items-center justify-center bg-[#060b14]">
                            <Activity className="w-8 h-8" />
                        </div>
                        <p className="font-mono text-sm tracking-widest uppercase">Awaiting Initialization Sequence...</p>
                    </div>
                ) : (
                    <GenerativeWorkspace state={state} logs={logs} />
                )}
            </div>
            
            {/* Scroll Anchor */}
            <div className="h-10"></div>
        </div>

        {/* Floating Metrics (Bottom Right) */}
        {state.currentIteration > 0 && (
            <div className="fixed bottom-6 right-6 z-40 hidden xl:block">
                 <div className="glass-panel p-4 rounded-xl flex flex-col gap-3 animate-slide-up">
                      <h4 className="text-[10px] font-bold text-cyber-500 uppercase tracking-widest border-b border-cyber-700 pb-2 mb-1">Live Telemetry</h4>
                      <div className="flex items-center gap-3">
                          <Activity className="w-4 h-4 text-green-400" />
                          <div>
                              <div className="text-[10px] text-cyber-400">Iteration</div>
                              <div className="text-sm font-mono font-bold text-white">{state.currentIteration} / {state.config.maxIterations}</div>
                          </div>
                      </div>
                      <div className="flex items-center gap-3">
                          <Command className="w-4 h-4 text-purple-400" />
                          <div>
                              <div className="text-[10px] text-cyber-400">Principles</div>
                              <div className="text-sm font-mono font-bold text-white">{state.discoveredPrinciples.length}</div>
                          </div>
                      </div>
                 </div>
            </div>
        )}
    </div>
  );
}

export default App;
