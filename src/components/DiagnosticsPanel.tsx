import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { SimulationSnapshot } from '../types/trainer';

interface DiagnosticsPanelProps {
  snapshot: SimulationSnapshot;
}

export const DiagnosticsPanel: React.FC<DiagnosticsPanelProps> = ({ snapshot }) => {
  const errors = snapshot.diagnostics.filter((d) => d.severity === 'error');
  const warnings = snapshot.diagnostics.filter((d) => d.severity === 'warning');
  const infos = snapshot.diagnostics.filter((d) => d.severity === 'info');

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-900">
          Electrical Diagnostics & Simulation Status
        </h3>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span className={errors.length > 0 ? 'text-rose-700 font-semibold' : 'text-slate-500'}>
            ✖ {errors.length} Errors
          </span>
          <span className={warnings.length > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
            ▲ {warnings.length} Warnings
          </span>
          {errors.length === 0 && warnings.length === 0 && infos.length === 0 && (
            <span className="text-emerald-700 font-semibold">● Circuit Nominal</span>
          )}
        </div>
      </div>

      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
        {snapshot.diagnostics.length === 0 ? (
          <div className="p-3 flex items-center gap-2 text-xs text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>No electrical faults, missing power rails, or floating wired inputs detected.</span>
          </div>
        ) : (
          snapshot.diagnostics.map((d) => {
            const icon =
              d.severity === 'error' ? (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : d.severity === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              );

            const textTone =
              d.severity === 'error'
                ? 'text-rose-800 bg-rose-50/50'
                : d.severity === 'warning'
                ? 'text-amber-900 bg-amber-50/40'
                : 'text-slate-700 bg-sky-50/30';

            return (
              <div key={d.id} className={`px-3 py-2 flex items-start gap-2 text-xs ${textTone}`}>
                {icon}
                <div className="min-w-0">
                  <span className="font-mono font-semibold mr-1.5">[{d.source}]</span>
                  <span>{d.message}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
