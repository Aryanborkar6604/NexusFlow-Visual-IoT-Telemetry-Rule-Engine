import React from 'react';
import { Thermometer, Activity, GitCompare, BellRing, GripVertical } from 'lucide-react';

const PALETTE_ITEMS = [
  {
    type: 'sensor',
    label: 'Sensor Source',
    desc: 'Reads live device telemetry stream',
    icon: Thermometer,
    accent: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    hover: 'hover:border-sky-500/40',
  },
  {
    type: 'movingAverage',
    label: 'Moving Average',
    desc: 'Smooths noisy values over N samples',
    icon: Activity,
    accent: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    hover: 'hover:border-violet-500/40',
  },
  {
    type: 'condition',
    label: 'Threshold Rule',
    desc: 'Filters readings against a threshold',
    icon: GitCompare,
    accent: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    hover: 'hover:border-amber-500/40',
  },
  {
    type: 'sms',
    label: 'SMS Alert',
    desc: 'Dispatches debounced alert action',
    icon: BellRing,
    accent: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    hover: 'hover:border-rose-500/40',
  },
];

export function NodePalette() {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-60 border-r border-white/[0.065] bg-[#0b101b]/80 backdrop-blur-xl p-4 flex flex-col h-full overflow-y-auto nexus-scrollbar shrink-0">
      <div className="mb-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Node Library
        </h3>
        <p className="text-[11px] text-slate-500 mt-1">
          Drag nodes onto the canvas to build a DAG pipeline.
        </p>
      </div>

      <div className="space-y-2.5">
        {PALETTE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.type}
              draggable
              onDragStart={(e) => onDragStart(e, item.type)}
              className={`group p-3 rounded-xl border border-white/[0.065] bg-white/[0.02] hover:bg-white/[0.045] cursor-grab active:cursor-grabbing transition-all select-none ${item.hover}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${item.accent}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-xs text-white truncate">{item.label}</span>
                </div>
                <GripVertical className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-4 border-t border-white/[0.06] text-[11px] text-slate-500 leading-relaxed">
        Connect node handles from left to right. Cycles and disconnected nodes are rejected on save.
      </div>
    </div>
  );
}
