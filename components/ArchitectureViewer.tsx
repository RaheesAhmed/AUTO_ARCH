
import React from 'react';
import { Architecture } from '../types';
import { Layers, Box, Cpu } from 'lucide-react';

interface ArchitectureViewerProps {
  architecture: Architecture | null;
}

const ArchitectureViewer: React.FC<ArchitectureViewerProps> = ({ architecture }) => {
  if (!architecture) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-cyber-500 opacity-50 space-y-3">
        <div className="w-16 h-16 rounded-full border border-cyber-700 flex items-center justify-center bg-cyber-900/50">
           <Layers className="w-8 h-8" />
        </div>
        <p className="text-xs font-mono tracking-widest uppercase">Awaiting Design Protocol</p>
      </div>
    );
  }

  // Calculate some visual metrics
  const maxLayers = 12;
  const layersToShow = architecture.layers.length > maxLayers 
    ? [...architecture.layers.slice(0, maxLayers - 1), { type: '...' } as any] 
    : architecture.layers;

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-start mb-6 pb-4 border-b border-white/5">
        <div>
            <div className="flex items-center gap-2 mb-1">
                <Box className="w-4 h-4 text-cyber-accent" />
                <h3 className="text-sm font-bold text-cyber-100 tracking-wide font-mono">
                    {architecture.name}
                </h3>
            </div>
            <p className="text-[10px] text-cyber-400 max-w-lg leading-relaxed">
                {architecture.description}
            </p>
        </div>
        <div className="flex flex-col items-end">
             <span className="text-[9px] font-bold text-cyber-600 uppercase tracking-widest mb-1">ID_REF</span>
             <span className="text-xs font-mono text-cyber-300 bg-cyber-900 px-2 py-0.5 rounded border border-cyber-700">
                {architecture.id.substring(0, 6)}
             </span>
        </div>
      </div>

      <div className="relative space-y-1 pl-2">
        {/* Connection Line Container - Relative to this list */}
        <div className="absolute left-[27px] top-4 bottom-4 w-px bg-cyber-800 -z-10"></div>
        
        {layersToShow.map((layer, idx) => (
          <div key={idx} className="group flex items-start gap-4 animate-slide-up" style={{ animationDelay: `${idx * 0.05}s` }}>
            {/* Index Node */}
            <div className={`
                w-10 h-10 shrink-0 rounded-lg flex items-center justify-center text-[10px] font-bold z-10 border transition-all shadow-sm
                ${layer.type === '...' ? 'bg-transparent border-none text-cyber-600' : 'bg-[#0b1221] border-cyber-800 group-hover:border-cyber-accent group-hover:text-cyber-accent text-cyber-400'}
            `}>
              {layer.type === '...' ? '•••' : idx + 1}
            </div>
            
            {/* Layer Card */}
            <div className={`
                flex-1 p-3 rounded-lg border mb-2 transition-all relative overflow-hidden
                ${layer.type === '...' ? 'opacity-0' : 'bg-cyber-900/30 border-cyber-700 hover:border-cyber-500 hover:bg-cyber-800/40'}
            `}>
                <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-cyber-200 font-mono">{layer.type}</span>
                    <Cpu className="w-3 h-3 text-cyber-600" />
                </div>
                {layer.params && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
                        {Object.entries(layer.params).map(([k, v]) => (
                            <div key={k} className="flex flex-col">
                                <span className="text-[9px] text-cyber-500 uppercase">{k}</span>
                                <span className="text-[10px] text-cyber-300 font-mono">{v as React.ReactNode}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ArchitectureViewer;
