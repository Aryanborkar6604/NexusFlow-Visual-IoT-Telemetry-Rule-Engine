import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Thermometer } from 'lucide-react';

const FIELD_UNITS = {
  temperature: '°C',
  pressure: ' PSI',
  humidity: '%',
};

export const SensorNode = memo(({ data, selected }) => {
  const deviceId = data.deviceId || 'TURBINE_001';
  const field = data.field || 'temperature';
  const unit = FIELD_UNITS[field] ?? '';
  const liveValue = data.liveValue;
  const isPulsing = data.isPulsing;

  return (
    <div
      className={`relative min-w-[200px] rounded-xl border border-t-2 border-t-sky-500 bg-[#0d1320]/95 backdrop-blur-xl p-3.5 shadow-2xl shadow-black/60 transition-all ${
        selected
          ? 'border-sky-400/70 ring-2 ring-sky-500/25'
          : 'border-white/[0.08] hover:border-sky-500/40'
      } ${isPulsing ? 'node-active-pulse' : ''}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/[0.06]">
        <div className="w-6 h-6 rounded-md bg-sky-500/15 border border-sky-500/25 text-sky-400 flex items-center justify-center">
          <Thermometer className="w-3.5 h-3.5" />
        </div>
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
          Sensor Source
        </h4>
      </div>

      {/* Config */}
      <div className="text-xs space-y-1.5">
        <div className="flex justify-between items-center gap-3">
          <span className="text-slate-500 text-[11px]">Device</span>
          <span className="font-mono font-semibold text-white text-[11px]">{deviceId}</span>
        </div>
        <div className="flex justify-between items-center gap-3">
          <span className="text-slate-500 text-[11px]">Metric</span>
          <span className="font-mono text-sky-300 text-[11px] capitalize">{field}</span>
        </div>
      </div>

      {/* Live Value */}
      {liveValue !== undefined && (
        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Live</span>
          <span className="font-mono font-semibold text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20 tabular-nums">
            {liveValue}{unit}
          </span>
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-sky-400 !border-2 !border-[#070a10] hover:!scale-125 transition-transform"
      />
    </div>
  );
});
