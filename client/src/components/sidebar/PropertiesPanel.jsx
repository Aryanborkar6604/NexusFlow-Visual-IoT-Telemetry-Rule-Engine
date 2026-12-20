import React from 'react';
import { Trash2, Settings2, X } from 'lucide-react';

export function PropertiesPanel({ selectedNode, updateNodeData, deleteNode, onClose, devices = [] }) {
  if (!selectedNode) {
    return (
      <div className="w-72 border-l border-white/[0.065] bg-[#0b101b]/80 backdrop-blur-xl p-5 h-full flex flex-col items-center justify-center text-center shrink-0">
        <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-center text-slate-500 mb-3">
          <Settings2 className="w-4 h-4" />
        </div>
        <h4 className="text-xs font-semibold text-slate-300">No Node Selected</h4>
        <p className="text-[11px] text-slate-500 mt-1 max-w-[180px] leading-relaxed">
          Click any node on the canvas to inspect and edit its parameters.
        </p>
      </div>
    );
  }

  const { type, data } = selectedNode;

  return (
    <div className="w-72 border-l border-white/[0.065] bg-[#0b101b]/90 backdrop-blur-xl p-4 h-full flex flex-col overflow-y-auto nexus-scrollbar shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06]">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-blue-400">
            Inspector
          </span>
          <h3 className="text-sm font-semibold text-white capitalize">{type} Node</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Dynamic Fields */}
      <div className="space-y-4 flex-1">
        {type === 'sensor' && (
          <>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Target Device</label>
              <select
                value={data.deviceId || 'TURBINE_001'}
                onChange={(e) => updateNodeData('deviceId', e.target.value)}
                className="nf-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              >
                {devices.length > 0 ? (
                  devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.deviceId} ({d.name})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="TURBINE_001">TURBINE_001 (Main Turbine)</option>
                    <option value="PUMP_002">PUMP_002 (Coolant Pump)</option>
                    <option value="BOILER_003">BOILER_003 (Industrial Boiler)</option>
                    <option value="CONVEYOR_004">CONVEYOR_004 (Assembly Conveyor)</option>
                    <option value="ROBOT_005">ROBOT_005 (6-Axis Robotic Arm)</option>
                    <option value="COMPRESSOR_006">COMPRESSOR_006 (Rotary Air Compressor)</option>
                    <option value="GENERATOR_007">GENERATOR_007 (Diesel Backup Generator)</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Telemetry Field</label>
              <select
                value={data.field || 'temperature'}
                onChange={(e) => updateNodeData('field', e.target.value)}
                className="nf-input w-full rounded-lg px-3 py-2 text-xs"
              >
                <option value="temperature">Temperature (°C)</option>
                <option value="pressure">Pressure (PSI)</option>
                <option value="humidity">Humidity (%)</option>
              </select>
            </div>
          </>
        )}

        {type === 'movingAverage' && (
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
              Window Size (Readings)
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={data.windowSize || 5}
              onChange={(e) => updateNodeData('windowSize', Math.max(1, Math.min(50, Number(e.target.value))))}
              className="nf-input w-full rounded-lg px-3 py-2 text-xs font-mono"
            />
            <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
              Smooths jitter across the last N continuous readings.
            </p>
          </div>
        )}

        {type === 'condition' && (
          <>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Operator</label>
              <select
                value={data.operator || '>'}
                onChange={(e) => updateNodeData('operator', e.target.value)}
                className="nf-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              >
                <option value=">">&gt; (Greater than)</option>
                <option value=">=">&gt;= (Greater or equal)</option>
                <option value="<">&lt; (Less than)</option>
                <option value="<=">&lt;= (Less or equal)</option>
                <option value="==">== (Equals)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Threshold Value</label>
              <input
                type="number"
                value={data.value !== undefined ? data.value : 80}
                onChange={(e) => updateNodeData('value', Number(e.target.value))}
                className="nf-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>
          </>
        )}

        {type === 'sms' && (
          <>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Recipient Phone</label>
              <input
                type="tel"
                value={data.recipient || '+15550199'}
                onChange={(e) => updateNodeData('recipient', e.target.value)}
                placeholder="+15550199"
                className="nf-input w-full rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Alert Message Template
              </label>
              <textarea
                rows={3}
                value={data.message || 'High temp spike on Turbine 001: {{value}}°C'}
                onChange={(e) => updateNodeData('message', e.target.value)}
                className="nf-input w-full rounded-lg px-3 py-2 text-xs resize-none leading-relaxed"
              />
              <p className="text-[10px] text-slate-500 mt-1.5">
                Use <code className="text-rose-400 font-mono">{'{{value}}'}</code> to inject the reading dynamically.
              </p>
            </div>
          </>
        )}
      </div>

      {/* Delete Node Action */}
      <div className="pt-4 mt-auto border-t border-white/[0.06]">
        <button
          type="button"
          onClick={() => deleteNode(selectedNode.id)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-lg transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Node
        </button>
      </div>
    </div>
  );
}
