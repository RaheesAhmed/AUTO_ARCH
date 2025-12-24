import React from 'react';
import { ExperimentResult } from '../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface ExperimentChartProps {
  result: ExperimentResult | null;
}

const ExperimentChart: React.FC<ExperimentChartProps> = ({ result }) => {
  if (!result) {
    return (
      <div className="bg-cyber-800/50 rounded-lg border border-cyber-600 h-64 flex flex-col items-center justify-center text-cyber-400 p-4">
        <p className="text-sm">Waiting for experiment data...</p>
      </div>
    );
  }

  return (
    <div className="bg-cyber-800/50 rounded-lg border border-cyber-600 p-4 h-64 flex flex-col">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-cyber-300 uppercase tracking-wide">Training Metrics</h4>
        <div className="flex gap-4 text-xs font-mono">
           <span className="text-emerald-400">Acc: {(result.finalAccuracy * 100).toFixed(1)}%</span>
           <span className="text-blue-400">Epochs: {result.convergenceEpoch}</span>
        </div>
      </div>
      
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={result.lossCurve}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1d3557" vertical={false} />
            <XAxis 
                dataKey="epoch" 
                stroke="#457b9d" 
                fontSize={10} 
                tickLine={false}
                axisLine={false}
            />
            <YAxis 
                stroke="#457b9d" 
                fontSize={10} 
                tickLine={false}
                axisLine={false}
                domain={[0, 1]}
            />
            <Tooltip 
                contentStyle={{ backgroundColor: '#0a1529', borderColor: '#1d3557', color: '#f1faee' }}
                itemStyle={{ color: '#a8dadc' }}
            />
            <Line 
                type="monotone" 
                dataKey="accuracy" 
                stroke="#2a9d8f" 
                strokeWidth={2} 
                dot={false}
                activeDot={{ r: 4 }}
            />
            <Line 
                type="monotone" 
                dataKey="loss" 
                stroke="#e63946" 
                strokeWidth={2} 
                dot={false} 
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ExperimentChart;
