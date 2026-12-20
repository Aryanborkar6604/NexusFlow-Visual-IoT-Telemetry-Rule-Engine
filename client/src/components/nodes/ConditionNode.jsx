import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitCompare } from 'lucide-react';

export const ConditionNode = memo(({ data, selected }) => {
  const operator = data.operator || '>';
  const value = data.value !== undefined ? data.value : 80;
  const liveValue = data.liveValue;
  const isPulsing = data.isPulsing;

  return (
    <div
      className={`relative min-w-[200px] rounded-xl border border-t-2 border-t-amber-500 bg-[#0d1320]/95 backdrop-blur-xl p-3.5 shadow-2xl shadow-black/60 transition-all ${
        selected
          ? 'border-amber-400/70 ring-2 ring-amber-500/25'
          : 'border-white/[0.08] hover:border-amber-500/40'
      } ${isPulsing ? 'node-active-pulse' : ''}`}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/[0.06]">
        <div className="w-6 h-6 rounded-md bg-amber-500/15 border border-amber-500/25 text-amber-400 flex items-center justify-center">
          <GitCompare className="w-3.5 h-3.5" />
        </div>
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          Threshold Rule
        </h4>
      </div>

      {/* Config */}
      <div className="flex justify-between items-center text-xs gap-3">
        <span className="text-slate-500 text-[11px]">Trigger if</span>
        <span className="font-mono font-semibold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 tabular-nums text-[11px]">
          {operator} {value}
        </span>
      </div>

      {/* Live Value */}
      {liveValue !== undefined && (
        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Matched</span>
          <span className="font-mono font-semibold text-amber-300 tabular-nums">
            {liveValue}
          </span>
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />
    </div>
  );
});
