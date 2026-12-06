import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Cpu, PlayCircle } from 'lucide-react';
import { EXPERIMENTS } from '../data/experiments';
import { nodeKey } from '../engine/simulator';
import { ExperimentDef, SimulationSnapshot, SocketId } from '../types/trainer';

interface ExperimentsViewProps {
  sockets: Record<SocketId, string | null>;
  snapshot: SimulationSnapshot;
  onInsertExperimentIcs: (exp: ExperimentDef) => void;
  onLoadExperimentComplete: (exp: ExperimentDef) => void;
  onGoToTrainer: () => void;
}

export const ExperimentsView: React.FC<ExperimentsViewProps> = ({
  sockets,
  snapshot,
  onInsertExperimentIcs,
  onLoadExperimentComplete,
  onGoToTrainer,
}) => {
  const [selectedId, setSelectedId] = useState(EXPERIMENTS[0].id);
  const exp = EXPERIMENTS.find((e) => e.id === selectedId) ?? EXPERIMENTS[0];

  const connectionChecks = useMemo(() => {
    return exp.connections.map((conn) => {
      const ka = nodeKey(conn.from);
      const kb = nodeKey(conn.to);
      // Verify if ka and kb belong to the same connected electrical net
      const connected = snapshot.nets.some(
        (net) => net.nodes.includes(ka) && net.nodes.includes(kb)
      );
      return { ...conn, connected };
    });
  }, [exp, snapshot.nets]);

  const completedCount = connectionChecks.filter((c) => c.connected).length;
  const icsReady = exp.requiredIcs.every(
    (req) => sockets[req.socket] === req.partNumber
  );

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Left Experiment Index */}
      <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[760px]">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-semibold text-slate-900">
            Digital Electronics Practicals
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            13 guided laboratory experiments with live netlist verification
          </p>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {EXPERIMENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`w-full text-left px-3 py-2.5 transition-colors ${
                item.id === exp.id
                  ? 'bg-sky-50 text-sky-950'
                  : 'hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                <span>Experiment {String(item.number).padStart(2, '0')}</span>
                <span>{item.category}</span>
              </div>
              <div className="text-xs font-semibold mt-0.5">{item.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Experiment Sheet */}
      <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-mono text-slate-500">
              Experiment {exp.number} · {exp.category}
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{exp.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onInsertExperimentIcs(exp);
                onGoToTrainer();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5 text-sky-600" />
              <span>Insert ICs (Build Yourself)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onLoadExperimentComplete(exp);
                onGoToTrainer();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-600 text-white rounded-md hover:bg-sky-700 whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Auto-Wire & Run on Trainer</span>
            </button>
          </div>
        </div>

        {/* Aim & Apparatus */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-1">
              Aim
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">{exp.aim}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-1">
              Apparatus Required
            </h3>
            <ul className="text-xs text-slate-700 space-y-0.5 list-disc list-inside">
              {exp.apparatus.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Required IC Placement Check */}
        <div className="border border-slate-200 rounded-md p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
              1. IC Socket Placement
            </h3>
            <span
              className={`text-xs font-mono font-semibold ${
                icsReady ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {icsReady ? '● Required ICs Seated' : '▲ Insert Required ICs'}
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {exp.requiredIcs.map((req) => {
              const seated = sockets[req.socket] === req.partNumber;
              return (
                <div
                  key={req.socket}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded border text-xs font-mono ${
                    seated
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {seated ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>
                    {req.socket}: <strong>{req.partNumber}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pin Connection Instructions + Live Verification */}
        <div className="border border-slate-200 rounded-md p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
              2. Pin Connection Checklist
            </h3>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              {completedCount} / {connectionChecks.length} Wired
            </span>
          </div>
          <ol className="text-xs text-slate-700 space-y-1 mb-3 list-decimal list-inside">
            {exp.instructions.map((inst, i) => (
              <li key={i}>{inst}</li>
            ))}
          </ol>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pt-2 border-t border-slate-100">
            {connectionChecks.map((c, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-2 px-2 py-1 rounded text-[11px] font-mono border ${
                  c.connected
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {c.connected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span className="truncate">{c.instruction}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Truth Table */}
        <div>
          <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2">
            3. Verification Truth Table
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-slate-200 font-mono tabular-nums">
              <thead className="bg-slate-100 border-b border-slate-200">
                <tr>
                  {exp.truthTable.headers.map((h, i) => (
                    <th key={i} className="px-3 py-1.5 text-left font-semibold text-slate-800">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exp.truthTable.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-1.5 text-slate-700">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Expected Results & Conclusion */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-1">
              Expected Results
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">{exp.expectedResults}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-1">
              Conclusion
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">{exp.conclusion}</p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onGoToTrainer}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 hover:text-sky-900"
          >
            <span>Return to Trainer Bench</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
