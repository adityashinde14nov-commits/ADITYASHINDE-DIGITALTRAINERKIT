import React from 'react';
import { BookOpen, Cpu, Plus, X } from 'lucide-react';
import { IC_DATABASE } from '../data/icDatabase';
import { LogicLevel, NodeRef, SocketId } from '../types/trainer';
import { nodeKey } from '../engine/simulator';
import { SignalLabel } from './SignalLabel';

interface IcSocketViewProps {
  socketId: SocketId;
  icPartNumber: string | null;
  nodeStates: Record<string, LogicLevel>;
  isPowered: boolean;
  activeWireStart: NodeRef | null;
  highlightedNetNodes: Set<string>;
  selectedSocketForInsert: SocketId;
  onSelectSocketForInsert: (id: SocketId) => void;
  onRemoveIc: (id: SocketId) => void;
  onOpenDatasheet: (partNumber: string) => void;
  onPinClick: (ref: NodeRef) => void;
  onNodeHover: (ref: NodeRef | null) => void;
}

function pinStateRing(level: LogicLevel | undefined, direction: string): string {
  if (direction === 'NC') return 'border-slate-600 bg-slate-800/60 text-slate-500';
  switch (level) {
    case '1':
      return 'border-red-500 bg-red-500/20 text-red-700';
    case '0':
      return 'border-slate-700 bg-slate-200 text-slate-800';
    case 'CONFLICT':
      return 'border-rose-600 bg-rose-600 text-white';
    case 'X':
      return 'border-amber-500 bg-amber-100 text-amber-800';
    default:
      return 'border-slate-500 bg-white text-slate-600';
  }
}

export const IcSocketView: React.FC<IcSocketViewProps> = ({
  socketId,
  icPartNumber,
  nodeStates,
  isPowered,
  activeWireStart,
  highlightedNetNodes,
  selectedSocketForInsert,
  onSelectSocketForInsert,
  onRemoveIc,
  onOpenDatasheet,
  onPinClick,
  onNodeHover,
}) => {
  const ic = icPartNumber ? IC_DATABASE[icPartNumber] : null;
  const rows = 8; // 16-pin ZIF/DIP socket always has 8 rows per side
  const isTargetSocket = selectedSocketForInsert === socketId;

  const renderTiePoint = (pinNum: number | null, side: 'left' | 'right') => {
    if (!ic || pinNum === null) {
      return (
        <div className="flex items-center gap-1.5 h-7 opacity-40">
          {side === 'left' ? (
            <>
              <span className="w-12 text-right text-[10px] font-mono text-slate-400">—</span>
              <span className="w-4 text-center text-[10px] font-mono text-slate-400">·</span>
              <div className="w-5 h-5 rounded-full border border-dashed border-slate-400 bg-slate-200/70" />
            </>
          ) : (
            <>
              <div className="w-5 h-5 rounded-full border border-dashed border-slate-400 bg-slate-200/70" />
              <span className="w-4 text-center text-[10px] font-mono text-slate-400">·</span>
              <span className="w-12 text-left text-[10px] font-mono text-slate-400">—</span>
            </>
          )}
        </div>
      );
    }

    const pinDef = ic.pins[pinNum - 1];
    const ref: NodeRef = { kind: 'IC_PIN', socketId, pin: pinNum };
    const key = nodeKey(ref);
    const level = nodeStates[key] ?? 'Z';
    const isWireSource = activeWireStart && nodeKey(activeWireStart) === key;
    const isHighlighted = highlightedNetNodes.has(key);

    const isPower = pinDef.direction === 'POWER';
    const isGnd = pinDef.direction === 'GND';
    const isOut = pinDef.direction === 'OUTPUT';

    const labelColor = isPower
      ? 'text-red-700 font-semibold'
      : isGnd
      ? 'text-slate-900 font-semibold'
      : isOut
      ? 'text-sky-700 font-medium'
      : 'text-slate-700';

    const buttonEl = (
      <button
        type="button"
        data-node-key={key}
        onClick={() => onPinClick(ref)}
        onMouseEnter={() => onNodeHover(ref)}
        onMouseLeave={() => onNodeHover(null)}
        title={`${socketId} Pin ${pinNum}: ${pinDef.label} (${pinDef.direction}) — State: ${level}`}
        className={`relative w-5 h-5 rounded-full border-2 flex items-center justify-center transition-transform cursor-crosshair shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${pinStateRing(
          level,
          pinDef.direction
        )} ${isWireSource ? 'ring-2 ring-sky-500 scale-125' : ''} ${
          isHighlighted ? 'ring-2 ring-amber-400 scale-110' : ''
        } hover:scale-125`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      </button>
    );

    const pinNumEl = (
      <span className="w-4 text-center text-[11px] font-mono font-semibold text-slate-600 tabular-nums shrink-0">
        {pinNum}
      </span>
    );

    const labelEl = (
      <span
        className={`w-12 text-[11px] leading-none truncate ${
          side === 'left' ? 'text-right' : 'text-left'
        } ${labelColor}`}
      >
        <SignalLabel label={pinDef.label} />
      </span>
    );

    return (
      <div className="flex items-center gap-1 h-7">
        {side === 'left' ? (
          <>
            {labelEl}
            {pinNumEl}
            {buttonEl}
          </>
        ) : (
          <>
            {buttonEl}
            {pinNumEl}
            {labelEl}
          </>
        )}
      </div>
    );
  };

  const halfIc = ic ? ic.pinCount / 2 : 8;

  return (
    <div
      className={`rounded-lg border p-2.5 transition-colors bg-slate-50/95 ${
        isTargetSocket ? 'border-sky-500 ring-1 ring-sky-400/50' : 'border-slate-300'
      }`}
    >
      {/* Socket Header */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono text-xs font-bold text-slate-900">{socketId}</span>
          <span className="text-slate-400 text-xs">·</span>
          {ic ? (
            <span className="font-mono text-xs font-semibold text-slate-800 truncate">
              {ic.partNumber}
            </span>
          ) : (
            <span className="text-xs text-slate-500 truncate">16-Pin ZIF</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {ic ? (
            <>
              <span
                className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                  isPowered
                    ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                    : 'text-amber-700 bg-amber-50 border border-amber-200'
                }`}
              >
                {isPowered ? 'PWR OK' : 'NO PWR'}
              </span>
              <button
                type="button"
                onClick={() => onOpenDatasheet(ic.partNumber)}
                title={`View ${ic.partNumber} Datasheet & Truth Table`}
                className="p-1 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRemoveIc(socketId)}
                title={`Remove ${ic.partNumber} from ${socketId}`}
                className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onSelectSocketForInsert(socketId)}
              className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border transition-colors ${
                isTargetSocket
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
              }`}
            >
              <Plus className="w-3 h-3" />
              <span>{isTargetSocket ? 'Selected' : 'Insert IC'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Physical DIP Socket & IC Body */}
      <div className="flex items-stretch justify-center gap-1.5">
        {/* Left Pin Column (1..7 or 1..8) */}
        <div className="flex flex-col justify-between">
          {Array.from({ length: rows }).map((_, rowIdx) => {
            const pinNum = ic && rowIdx < halfIc ? rowIdx + 1 : null;
            return <div key={rowIdx}>{renderTiePoint(pinNum, 'left')}</div>;
          })}
        </div>

        {/* Center IC Package / Empty Socket Bed */}
        <div className="w-16 rounded bg-slate-800 border border-slate-900 flex flex-col items-center justify-between py-1.5 px-1 relative shadow-inner">
          {/* DIP Orientation Notch */}
          <div className="w-4 h-2 rounded-b-full bg-slate-950 border-b border-x border-slate-600 -mt-1.5" />

          {ic ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              {/* Pin 1 Dot Indicator */}
              <div className="absolute top-2.5 left-1.5 w-1.5 h-1.5 rounded-full bg-slate-300" title="Pin 1 Marker" />
              <span className="font-mono text-[11px] font-bold text-slate-100 tracking-tight leading-tight">
                {ic.partNumber}
              </span>
              <span className="font-mono text-[9px] text-slate-400 mt-1">
                {ic.pinCount}-DIP
              </span>
              {!ic.verified && (
                <span className="text-[8px] font-mono text-rose-400 mt-1 font-bold">
                  UNVERIFIED
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelectSocketForInsert(socketId)}
              className="flex-1 w-full flex flex-col items-center justify-center text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
              title={`Select ${socketId} to insert an IC from the library`}
            >
              <Cpu className="w-4 h-4 mb-1 opacity-60" />
              <span className="text-[9px] font-mono uppercase tracking-wider">Empty</span>
            </button>
          )}

          <div className="text-[8px] font-mono text-slate-500">ZIF-16</div>
        </div>

        {/* Right Pin Column (16..9 or 14..8) */}
        <div className="flex flex-col justify-between">
          {Array.from({ length: rows }).map((_, rowIdx) => {
            const pinNum = ic && rowIdx < halfIc ? ic.pinCount - rowIdx : null;
            return <div key={rowIdx}>{renderTiePoint(pinNum, 'right')}</div>;
          })}
        </div>
      </div>
    </div>
  );
};
