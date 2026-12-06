import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import { IC_LIST } from '../data/icDatabase';
import { IcCategory, SocketId } from '../types/trainer';

interface ComponentLibraryProps {
  selectedSocket: SocketId;
  sockets: Record<SocketId, string | null>;
  onSelectSocket: (id: SocketId) => void;
  onInsertIc: (socketId: SocketId, partNumber: string) => void;
  onOpenDatasheet: (partNumber: string) => void;
}

const CATEGORIES: ('All' | IcCategory)[] = [
  'All',
  'Logic Gates',
  'Multiplexers & Decoders',
  'Counters',
  'Shift Registers',
  'Flip-Flops & Latches',
];

export const ComponentLibrary: React.FC<ComponentLibraryProps> = ({
  selectedSocket,
  sockets,
  onSelectSocket,
  onInsertIc,
  onOpenDatasheet,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | IcCategory>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IC_LIST.filter((ic) => {
      const catMatch = category === 'All' || ic.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ic.partNumber.toLowerCase().includes(q) ||
        ic.name.toLowerCase().includes(q) ||
        ic.description.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="p-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-slate-900">IC Component Library</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {filtered.length} / {IC_LIST.length} ICs
          </span>
        </div>

        {/* Target Socket Selector */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs text-slate-600">Insert into:</span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-md">
            {(['U1', 'U2', 'U3', 'U4'] as SocketId[]).map((sid) => {
              const occupied = Boolean(sockets[sid]);
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => onSelectSocket(sid)}
                  className={`px-2 py-1 text-xs font-mono font-semibold rounded transition-colors whitespace-nowrap ${
                    selectedSocket === sid
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title={occupied ? `${sid}: ${sockets[sid]}` : `${sid}: Empty`}
                >
                  {sid}
                  {occupied ? '*' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 74LS153, 7400, counter..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
          />
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1 mt-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {cat === 'Multiplexers & Decoders'
                ? 'Mux / Dec'
                : cat === 'Flip-Flops & Latches'
                ? 'Flip-Flops'
                : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable IC List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No matching ICs found for "{query}".
          </div>
        ) : (
          filtered.map((ic) => (
            <div
              key={ic.partNumber}
              className="p-2.5 hover:bg-slate-50 transition-colors flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {ic.partNumber}
                  </span>
                  <span className="text-slate-300 text-xs">·</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {ic.packageType}
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-800 truncate mt-0.5">
                  {ic.name}
                </div>
                <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                  {ic.description}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenDatasheet(ic.partNumber)}
                  title="View Pinout & Truth Table"
                  className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded border border-transparent hover:border-sky-200 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onInsertIc(selectedSocket, ic.partNumber)}
                  className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-sky-600 text-white rounded hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>{selectedSocket}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
