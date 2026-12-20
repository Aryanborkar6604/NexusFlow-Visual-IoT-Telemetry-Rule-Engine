import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Activity } from 'lucide-react';

export const MovingAverageNode = memo(({ data, selected }) => {
  const windowSize = data.windowSize || 5;
  const liveValue = data.liveValue;
  const isPulsing = data.isPulsing;

  return (
    <div
      className={`relative min-w-[200px] rounded-xl border border-t-2 border-t-violet-500 bg-[#0d1320]/95 backdrop-blur-xl p-3.5 shadow-2xl shadow-black/60 transition-all ${
        selected
          ? 'border-violet-400/70 ring-2 ring-violet-500/25'
          : 'border-white/[0.08] hover:border-violet-500/40'
      } ${isPulsing ? 'node-active-pulse' : ''}`}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-violet-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/[0.06]">
        <div className="w-6 h-6 rounded-md bg-violet-500/15 border border-violet-500/25 text-violet-400 flex items-center justify-center">
          <Activity className="w-3.5 h-3.5" />
        </div>
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
          Moving Average
        </h4>
      </div>

      {/* Config */}
      <div className="flex justify-between items-center text-xs gap-3">
        <span className="text-slate-500 text-[11px]">Window</span>
        <span className="font-mono font-semibold text-white text-[11px] tabular-nums">
          {windowSize} samples
        </span>
      </div>

      {/* Live Value */}
      {liveValue !== undefined && (
        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Smoothed</span>
          <span className="font-mono font-semibold text-violet-300 bg-violet-500/10 px-2 py-0.5 rounded-md border border-violet-500/20 tabular-nums">
            {liveValue}
          </span>
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-violet-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />
    </div>
  );
});
