import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { IC_DATABASE, IC_LIST } from '../data/icDatabase';
import { SignalLabel } from './SignalLabel';

interface DatasheetViewProps {
  selectedPart: string;
  onSelectPart: (part: string) => void;
}

export const DatasheetView: React.FC<DatasheetViewProps> = ({
  selectedPart,
  onSelectPart,
}) => {
  const [search, setSearch] = useState('');
  const ic = IC_DATABASE[selectedPart] ?? IC_LIST[0];

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return IC_LIST.filter(
      (item) =>
        !q ||
        item.partNumber.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [search]);

  const half = ic.pinCount / 2;

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Left IC Index */}
      <div className="col-span-12 lg:col-span-3 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[720px]">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-semibold text-slate-900 mb-2">
            Verified IC Datasheets
          </h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter part number..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {list.map((item) => (
            <button
              key={item.partNumber}
              type="button"
              onClick={() => onSelectPart(item.partNumber)}
              className={`w-full text-left px-3 py-2 transition-colors flex items-center justify-between gap-2 ${
                item.partNumber === ic.partNumber
                  ? 'bg-sky-50 text-sky-900'
                  : 'hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="font-mono text-xs font-bold">{item.partNumber}</div>
                <div className="text-[11px] text-slate-500 truncate">{item.name}</div>
              </div>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                {item.pinCount}P
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Right Datasheet Detail */}
      <div className="col-span-12 lg:col-span-9 flex flex-col gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                <span>{ic.category}</span>
                <span>·</span>
                <span>{ic.packageType}</span>
                <span>·</span>
                <span>{ic.datasheetRef}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                {ic.partNumber} — {ic.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">{ic.description}</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Pinout & Logic Verified</span>
            </div>
          </div>

          {/* DIP Package Diagram & Pin Table */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-5">
            <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-mono font-semibold text-slate-600 mb-3">
                Top View ({ic.packageType})
              </div>
              <div className="flex items-stretch gap-2">
                <div className="flex flex-col justify-between gap-1.5">
                  {Array.from({ length: half }).map((_, idx) => {
                    const pDef = ic.pins[idx];
                    return (
                      <div key={pDef.pin} className="flex items-center gap-2 h-6">
                        <span className="w-14 text-right text-xs font-medium text-slate-700">
                          <SignalLabel label={pDef.label} />
                        </span>
                        <span className="w-5 text-center font-mono text-xs font-bold text-slate-900">
                          {pDef.pin}
                        </span>
                        <span className="w-3 h-2 bg-slate-400 border border-slate-600 rounded-l-xs" />
                      </div>
                    );
                  })}
                </div>

                <div className="w-24 bg-slate-900 border-2 border-slate-700 rounded flex flex-col items-center justify-center relative py-4">
                  <div className="w-6 h-3 rounded-b-full bg-slate-950 border-b border-x border-slate-600 absolute top-0" />
                  <div className="w-2 h-2 rounded-full bg-slate-300 absolute top-3 left-2" />
                  <span className="font-mono text-sm font-bold text-white">
                    {ic.partNumber}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 mt-1">
                    VCC: {ic.vccPin} · GND: {ic.gndPin}
                  </span>
                </div>

                <div className="flex flex-col justify-between gap-1.5">
                  {Array.from({ length: half }).map((_, idx) => {
                    const pDef = ic.pins[ic.pinCount - 1 - idx];
                    return (
                      <div key={pDef.pin} className="flex items-center gap-2 h-6">
                        <span className="w-3 h-2 bg-slate-400 border border-slate-600 rounded-r-xs" />
                        <span className="w-5 text-center font-mono text-xs font-bold text-slate-900">
                          {pDef.pin}
                        </span>
                        <span className="w-14 text-left text-xs font-medium text-slate-700">
                          <SignalLabel label={pDef.label} />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="md:col-span-7 overflow-x-auto">
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left font-semibold text-slate-700">Pin</th>
                    <th className="px-2.5 py-1.5 text-left font-semibold text-slate-700">Signal</th>
                    <th className="px-2.5 py-1.5 text-left font-semibold text-slate-700">Type</th>
                    <th className="px-2.5 py-1.5 text-left font-semibold text-slate-700">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ic.pins.map((pDef) => (
                    <tr key={pDef.pin} className="hover:bg-slate-50">
                      <td className="px-2.5 py-1 font-mono font-bold text-slate-900 tabular-nums">
                        {pDef.pin}
                      </td>
                      <td className="px-2.5 py-1 font-mono font-semibold text-slate-800">
                        <SignalLabel label={pDef.label} />
                      </td>
                      <td className="px-2.5 py-1 font-mono text-slate-600">{pDef.direction}</td>
                      <td className="px-2.5 py-1 text-slate-600">
                        {pDef.description ??
                          (pDef.activeLow
                            ? 'Active LOW'
                            : pDef.clockEdge
                            ? `${pDef.clockEdge} edge`
                            : '—')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Truth Table / State Transition Table */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              {ic.truthTable.isSequential ? 'Function & State-Transition Table' : 'Truth Table'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-200 font-mono tabular-nums">
                <thead className="bg-slate-100 border-b border-slate-200">
                  <tr>
                    {ic.truthTable.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 text-left font-semibold text-slate-800">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ic.truthTable.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50">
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
            {ic.truthTable.notes && (
              <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                {ic.truthTable.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
