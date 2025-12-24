
import React, { useEffect, useRef } from 'react';
import { LogEntry, AgentRole } from '../types';
import { Terminal, Cpu, PenTool, Search, Activity, Brain, Server, User, FileCode, Circle } from 'lucide-react';

interface LogStreamProps {
  logs: LogEntry[];
  onSelectLog: (id: string) => void;
  activeLogId: string | null;
}

const RoleIcon = ({ role }: { role: AgentRole }) => {
  switch (role) {
    case AgentRole.DIRECTOR: return <Brain className="w-3.5 h-3.5 text-purple-400" />;
    case AgentRole.GENERATOR: return <Cpu className="w-3.5 h-3.5 text-blue-400" />;
    case AgentRole.EXECUTOR: return <Server className="w-3.5 h-3.5 text-green-400" />;
    case AgentRole.ANALYZER: return <Search className="w-3.5 h-3.5 text-yellow-400" />;
    case AgentRole.SYNTHESIZER: return <Activity className="w-3.5 h-3.5 text-pink-400" />;
    case AgentRole.WRITER: return <PenTool className="w-3.5 h-3.5 text-white" />;
    case AgentRole.USER: return <User className="w-3.5 h-3.5 text-cyber-accent" />;
    default: return <Terminal className="w-3.5 h-3.5 text-gray-400" />;
  }
};

const LogStream: React.FC<LogStreamProps> = ({ logs, onSelectLog, activeLogId }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  const groupedLogs = logs.reduce((acc, log) => {
    const iter = log.iteration;
    if (!acc[iter]) acc[iter] = [];
    acc[iter].push(log);
    return acc;
  }, {} as Record<number, LogEntry[]>);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  return (
    <div className="h-full overflow-y-auto pr-2 font-mono relative">
      <div className="absolute left-3 top-0 bottom-0 w-px bg-cyber-800 z-0"></div>
      
      {Object.entries(groupedLogs).map(([iterStr, iterLogs]) => (
        <div key={iterStr} className="mb-6 relative z-10 animate-fade-in">
          {/* Iteration Marker */}
          <div className="flex items-center gap-3 mb-3 pl-1">
             <div className="w-4 h-4 rounded-full bg-cyber-800 border border-cyber-600 flex items-center justify-center">
                 <div className="w-1.5 h-1.5 rounded-full bg-cyber-400"></div>
             </div>
             <span className="text-[10px] font-bold text-cyber-500 uppercase tracking-widest bg-cyber-900/80 backdrop-blur px-2 py-0.5 rounded">
                Iteration {iterStr}
             </span>
          </div>
          
          <div className="space-y-2 pl-6">
            {iterLogs.map((log) => {
                const isActive = activeLogId === log.id;
                return (
                  <div 
                    key={log.id} 
                    onClick={() => onSelectLog(log.id)}
                    className={`
                        relative group cursor-pointer rounded-lg border transition-all duration-200 p-2.5
                        ${isActive 
                            ? 'bg-cyber-800/80 border-cyber-500 shadow-[0_0_10px_rgba(42,90,138,0.2)]' 
                            : 'bg-cyber-900/40 border-cyber-800 hover:border-cyber-600 hover:bg-cyber-800/40'}
                    `}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                            <RoleIcon role={log.role} />
                            <span className={`text-[10px] font-bold uppercase tracking-wide ${isActive ? 'text-white' : 'text-cyber-300'}`}>
                                {log.role.split(' ')[0]}
                            </span>
                        </div>
                        <span className="text-[9px] text-cyber-600 font-mono">
                            {new Date(log.timestamp).toLocaleTimeString([], {minute:'2-digit', second:'2-digit'})}
                        </span>
                    </div>
                    
                    <div className={`text-[11px] leading-relaxed break-words font-sans ${isActive ? 'text-cyber-100' : 'text-cyber-400 line-clamp-2 group-hover:text-cyber-300'}`}>
                        {log.content || <span className="italic opacity-50 flex items-center gap-1"><span className="animate-pulse w-1 h-1 bg-current rounded-full"></span> Thinking...</span>}
                    </div>

                    {log.artifacts?.code && (
                        <div className="mt-2 flex items-center gap-1.5 text-[9px] text-blue-400 bg-blue-900/10 w-fit px-2 py-0.5 rounded border border-blue-900/30">
                            <FileCode className="w-3 h-3" />
                            <span>CODE EXECUTION</span>
                        </div>
                    )}
                  </div>
                );
            })}
          </div>
        </div>
      ))}
      <div ref={bottomRef} className="h-4" />
    </div>
  );
};

export default LogStream;
