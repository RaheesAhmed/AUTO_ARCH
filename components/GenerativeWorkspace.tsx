
import React from 'react';
import { AgentRole, LogEntry, ResearchState } from '../types';
import ArchitectureViewer from './ArchitectureViewer';
import ExperimentChart from './ExperimentChart';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Globe, Terminal, Zap, Cpu, Search, Brain, Target, Activity, PenTool, CheckCircle, ArrowRight
} from 'lucide-react';

interface FeedProps {
  state: ResearchState;
  logs: LogEntry[];
}

// Map roles to icons and colors
const AgentConfig: Record<AgentRole, { icon: any, color: string, label: string }> = {
  [AgentRole.DIRECTOR]: { icon: Brain, color: "text-purple-400", label: "RESEARCH DIRECTOR" },
  [AgentRole.GENERATOR]: { icon: Cpu, color: "text-blue-400", label: "LEAD ARCHITECT" },
  [AgentRole.EXECUTOR]: { icon: Terminal, color: "text-green-400", label: "HPC EXECUTOR" },
  [AgentRole.ANALYZER]: { icon: Search, color: "text-yellow-400", label: "DATA SCIENTIST" },
  [AgentRole.SYNTHESIZER]: { icon: Activity, color: "text-pink-400", label: "KNOWLEDGE SYNTHESIZER" },
  [AgentRole.WRITER]: { icon: PenTool, color: "text-white", label: "PUBLISHER" },
  [AgentRole.SYSTEM]: { icon: Zap, color: "text-red-400", label: "SYSTEM KERNEL" },
  [AgentRole.USER]: { icon: Target, color: "text-cyber-accent", label: "HUMAN OPERATOR" }
};

const GenerativeWorkspace: React.FC<FeedProps> = ({ state, logs }) => {
  
  // Group logs by iteration for visual separation
  const logsByIteration = logs.reduce((acc, log) => {
      const iter = log.iteration;
      if (!acc[iter]) acc[iter] = [];
      acc[iter].push(log);
      return acc;
  }, {} as Record<number, LogEntry[]>);

  return (
    <div className="space-y-12">
      {Object.entries(logsByIteration).map(([iterStr, iterLogs]) => {
          const iterNum = parseInt(iterStr);
          return (
            <div key={iterStr} className="relative animate-fade-in">
                {/* Iteration Divider */}
                <div className="flex items-center gap-4 mb-8 opacity-50">
                    <div className="h-px bg-cyber-700 flex-1"></div>
                    <div className="font-mono text-xs text-cyber-500 bg-cyber-900/50 px-3 py-1 rounded border border-cyber-800">
                        ITERATION_SEQUENCE_0{iterStr}
                    </div>
                    <div className="h-px bg-cyber-700 flex-1"></div>
                </div>

                <div className="space-y-8">
                    {iterLogs.map((log) => (
                        <FeedItem key={log.id} log={log} state={state} />
                    ))}
                </div>
            </div>
          );
      })}
    </div>
  );
};

const FeedItem: React.FC<{ log: LogEntry, state: ResearchState }> = ({ log, state }) => {
    const config = AgentConfig[log.role] || AgentConfig[AgentRole.SYSTEM];
    const Icon = config.icon;
    
    // Determine artifacts to show based on role & state
    const relatedArchitecture = log.role === AgentRole.GENERATOR 
        ? state.generatedArchitectures.find(a => a.iteration === log.iteration) 
        : null;

    const relatedExperiment = log.role === AgentRole.EXECUTOR || log.role === AgentRole.ANALYZER
        ? state.completedExperiments.find(e => e.iteration === log.iteration)
        : null;
    
    // Styling for User vs Agent
    const isUser = log.role === AgentRole.USER;

    return (
        <div className={`flex gap-4 ${isUser ? 'flex-row-reverse' : ''} group`}>
            
            {/* Avatar Column */}
            <div className="shrink-0 flex flex-col items-center">
                <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shadow-lg transition-all ${isUser ? 'bg-cyber-800 border-cyber-600' : 'bg-[#0b1221] border-cyber-800 group-hover:border-cyber-600'}`}>
                    <Icon className={`w-5 h-5 ${config.color}`} />
                </div>
                {!isUser && <div className="w-px h-full bg-cyber-800/50 my-2 group-hover:bg-cyber-700 transition-colors"></div>}
            </div>

            {/* Content Column */}
            <div className={`flex-1 max-w-[90%] space-y-4 ${isUser ? 'items-end flex flex-col' : ''}`}>
                
                {/* Header */}
                <div className={`flex items-center gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
                    <span className={`text-[10px] font-bold tracking-widest ${config.color}`}>{config.label}</span>
                    <span className="text-[10px] text-cyber-600 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>

                {/* Main Text Bubble */}
                {log.content && (
                    <div className={`
                        p-4 rounded-xl text-sm leading-relaxed shadow-lg backdrop-blur-sm border
                        ${isUser 
                            ? 'bg-cyber-600/20 border-cyber-500/30 text-cyber-100 rounded-tr-none' 
                            : 'bg-cyber-900/60 border-cyber-800 text-cyber-200 rounded-tl-none hover:border-cyber-700 transition-colors'}
                    `}>
                        <div className="prose prose-invert prose-sm max-w-none font-sans prose-p:text-cyber-200 prose-headings:text-cyber-100 prose-strong:text-cyber-accent prose-code:text-cyber-300 prose-pre:bg-[#050a10] prose-pre:border prose-pre:border-cyber-800">
                           <ReactMarkdown remarkPlugins={[remarkGfm]}>
                               {log.content}
                           </ReactMarkdown>
                           {/* Cursor for streaming effect could go here */}
                        </div>
                    </div>
                )}

                {/* --- GENERATIVE UI BLOCKS --- */}

                {/* 1. CITATIONS (Director) */}
                {log.artifacts?.citations && log.artifacts.citations.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">
                        {log.artifacts.citations.map((cite, i) => (
                            <a key={i} href={cite} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded-lg bg-[#050a10] border border-cyber-800 hover:border-cyber-500 transition-all group/cite no-underline">
                                <div className="bg-cyber-900 p-1.5 rounded text-cyber-400 group-hover/cite:text-white"><Globe className="w-3 h-3" /></div>
                                <div className="truncate text-xs text-cyber-400 group-hover/cite:text-cyber-200 font-mono flex-1">{cite}</div>
                            </a>
                        ))}
                    </div>
                )}

                {/* 2. CODE BLOCK (Generator / Executor) */}
                {log.artifacts?.code && (
                    <div className="w-full rounded-lg overflow-hidden border border-cyber-800 bg-[#02040a] font-mono text-xs shadow-xl">
                        <div className="flex items-center justify-between px-4 py-2 bg-cyber-900/50 border-b border-cyber-800">
                            <span className="text-cyber-500 flex items-center gap-2"><Terminal className="w-3 h-3" /> PYTHON_KERNEL</span>
                            <div className="flex gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50"></div>
                            </div>
                        </div>
                        <div className="p-4 overflow-x-auto text-blue-300/90 selection:bg-blue-900/30">
                            <pre>{log.artifacts.code}</pre>
                        </div>
                        {log.artifacts.executionOutput && (
                            <div className="border-t border-cyber-800">
                                <div className="px-4 py-1 bg-cyber-900/30 text-[10px] text-cyber-500 uppercase font-bold">Standard Output</div>
                                <div className="p-4 bg-black/50 text-green-400/80 max-h-40 overflow-y-auto">
                                    <pre className="whitespace-pre-wrap">{log.artifacts.executionOutput}</pre>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 3. ARCHITECTURE VIEWER (Generator) */}
                {log.role === AgentRole.GENERATOR && relatedArchitecture && (
                     <div className="w-full mt-2 animate-slide-up">
                         <div className="glass-panel p-1 rounded-xl border border-cyber-700/50">
                             <div className="bg-[#080c14] rounded-lg p-6 min-h-[300px]">
                                 <ArchitectureViewer architecture={relatedArchitecture} />
                             </div>
                         </div>
                     </div>
                )}

                {/* 4. EXPERIMENT CHART (Executor) */}
                {log.role === AgentRole.EXECUTOR && relatedExperiment && (
                    <div className="w-full mt-2 animate-slide-up">
                         <div className="glass-panel p-1 rounded-xl border border-cyber-700/50">
                             <div className="bg-[#080c14] rounded-lg p-6 h-[300px]">
                                 <ExperimentChart result={relatedExperiment} />
                             </div>
                         </div>
                    </div>
                )}

                {/* 5. PRINCIPLE CARD (Synthesizer) */}
                {log.role === AgentRole.SYNTHESIZER && state.discoveredPrinciples.length > 0 && (
                    <div className="w-full mt-2 animate-slide-up">
                        <div className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 p-4 rounded-xl flex items-start gap-4">
                            <div className="p-2 bg-purple-500/20 rounded-lg text-purple-300">
                                <CheckCircle className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-purple-300 uppercase tracking-widest mb-1">Knowledge Synthesized</h4>
                                <p className="text-sm text-cyber-100 italic">
                                    "{state.discoveredPrinciples[state.discoveredPrinciples.length - 1]}"
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GenerativeWorkspace;
