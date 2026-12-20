import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { BellRing } from 'lucide-react';

export const SmsAlertNode = memo(({ data, selected }) => {
  const recipient = data.recipient || '+15550199';
  const isPulsing = data.isPulsing;
  const triggerCount = data.triggerCount || 0;

  return (
    <div
      className={`relative min-w-[200px] rounded-xl border border-t-2 border-t-rose-500 bg-[#0d1320]/95 backdrop-blur-xl p-3.5 shadow-2xl shadow-black/60 transition-all ${
        selected
          ? 'border-rose-400/70 ring-2 ring-rose-500/25'
          : 'border-white/[0.08] hover:border-rose-500/40'
      } ${isPulsing ? 'node-alert-pulse' : ''}`}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-rose-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/[0.06]">
        <div className="w-6 h-6 rounded-md bg-rose-500/15 border border-rose-500/25 text-rose-400 flex items-center justify-center">
          <BellRing className="w-3.5 h-3.5" />
        </div>
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
          SMS Alert
        </h4>
      </div>

      {/* Config */}
      <div className="text-xs space-y-1.5">
        <div className="flex justify-between items-center gap-3">
          <span className="text-slate-500 text-[11px]">To</span>
          <span className="font-mono text-white text-[11px] truncate max-w-[120px]">{recipient}</span>
        </div>
        {triggerCount > 0 && (
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-500">Dispatched</span>
            <span className="font-mono font-semibold text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20 tabular-nums">
              {triggerCount}×
            </span>
          </div>
        )}
      </div>
    </div>
  );
});
