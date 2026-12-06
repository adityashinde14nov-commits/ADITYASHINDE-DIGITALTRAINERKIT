import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Minus,
  Play,
  Plus,
  Power,
  Redo2,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react';
import {
  LogicLevel,
  NodeRef,
  SimulationSnapshot,
  SocketId,
  TerminalId,
  Wire,
  WireColorOption,
} from '../types/trainer';
import { IC_DATABASE } from '../data/icDatabase';
import { nodeKey } from '../engine/simulator';
import { IcSocketView } from './IcSocketView';

export const WIRE_COLORS: WireColorOption[] = [
  { name: 'Red', hex: '#dc2626' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Purple', hex: '#9333ea' },
  { name: 'Cyan', hex: '#0891b2' },
  { name: 'Black', hex: '#1e293b' },
];

interface TrainerPanelProps {
  powerOn: boolean;
  onTogglePower: () => void;
  clockRunning: boolean;
  clockFreqHz: number;
  clockLevel: '0' | '1';
  pulseLevel: '0' | '1';
  onToggleClock: () => void;
  onChangeClockFreq: (hz: number) => void;
  onTriggerPulse: () => void;
  sockets: Record<SocketId, string | null>;
  selectedSocketForInsert: SocketId;
  onSelectSocketForInsert: (id: SocketId) => void;
  onRemoveIc: (id: SocketId) => void;
  onOpenDatasheet: (partNumber: string) => void;
  switches: Record<string, '0' | '1'>;
  onToggleSwitch: (sw: string) => void;
  bcdA: number;
  bcdB: number;
  onChangeBcdA: (val: number) => void;
  onChangeBcdB: (val: number) => void;
  wires: Wire[];
  activeWireColor: string;
  onChangeWireColor: (hex: string) => void;
  onAddWire: (from: NodeRef, to: NodeRef) => void;
  onDeleteWire: (wireId: string) => void;
  onRecolorWire: (wireId: string, hex: string) => void;
  onClearWires: () => void;
  onAutoWirePower: () => void;
  onResetSequential: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  snapshot: SimulationSnapshot;
}

interface Point {
  x: number;
  y: number;
}

function getLedVisual(level: LogicLevel | undefined, powerOn: boolean) {
  if (!powerOn) {
    return {
      dome: 'bg-slate-700 border-slate-800',
      badge: 'OFF',
      badgeClass: 'text-slate-500',
    };
  }
  switch (level) {
    case '1':
      return {
        dome: 'bg-red-500 border-red-700 shadow-[0_0_10px_rgba(239,68,68,0.85)]',
        badge: 'H (1)',
        badgeClass: 'text-red-700 font-bold',
      };
    case '0':
      return {
        dome: 'bg-slate-800 border-slate-900',
        badge: 'L (0)',
        badgeClass: 'text-slate-600',
      };
    case 'CONFLICT':
      return {
        dome: 'bg-rose-600 border-rose-900 ring-2 ring-amber-400',
        badge: 'ERR (!)',
        badgeClass: 'text-rose-700 font-bold',
      };
    case 'X':
      return {
        dome: 'bg-amber-400 border-amber-600',
        badge: 'UNK (X)',
        badgeClass: 'text-amber-700 font-semibold',
      };
    default:
      return {
        dome: 'bg-slate-200 border-dashed border-slate-500',
        badge: 'FLT (Z)',
        badgeClass: 'text-slate-500',
      };
  }
}

export const TrainerPanel: React.FC<TrainerPanelProps> = ({
  powerOn,
  onTogglePower,
  clockRunning,
  clockFreqHz,
  clockLevel,
  pulseLevel,
  onToggleClock,
  onChangeClockFreq,
  onTriggerPulse,
  sockets,
  selectedSocketForInsert,
  onSelectSocketForInsert,
  onRemoveIc,
  onOpenDatasheet,
  switches,
  onToggleSwitch,
  bcdA,
  bcdB,
  onChangeBcdA,
  onChangeBcdB,
  wires,
  activeWireColor,
  onChangeWireColor,
  onAddWire,
  onDeleteWire,
  onRecolorWire,
  onClearWires,
  onAutoWirePower,
  onResetSequential,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  snapshot,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const topGutterRef = useRef<HTMLDivElement>(null);
  const midGutterRef = useRef<HTMLDivElement>(null);
  const [nodeCoords, setNodeCoords] = useState<Record<string, Point>>({});
  const [channelYs, setChannelYs] = useState<{ top: number; mid: number }>({ top: 120, mid: 420 });
  const [wireStart, setWireStart] = useState<NodeRef | null>(null);
  const [mousePos, setMousePos] = useState<Point | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<NodeRef | null>(null);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);
  const [routingMode, setRoutingMode] = useState<'channels' | 'curved'>('channels');
  const [powerWireMode, setPowerWireMode] = useState<'show' | 'dim' | 'hide'>('show');

  const measurePositions = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const boardRect = board.getBoundingClientRect();
    const els = board.querySelectorAll<HTMLElement>('[data-node-key]');
    const next: Record<string, Point> = {};
    els.forEach((el) => {
      const key = el.getAttribute('data-node-key');
      if (!key) return;
      const r = el.getBoundingClientRect();
      next[key] = {
        x: r.left - boardRect.left + r.width / 2,
        y: r.top - boardRect.top + r.height / 2,
      };
    });
    setNodeCoords(next);

    const topR = topGutterRef.current?.getBoundingClientRect();
    const midR = midGutterRef.current?.getBoundingClientRect();
    if (topR && midR) {
      setChannelYs({
        top: topR.top - boardRect.top + topR.height / 2,
        mid: midR.top - boardRect.top + midR.height / 2,
      });
    }
  }, []);

  useLayoutEffect(() => {
    measurePositions();
  }, [measurePositions, sockets, wires]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const ro = new ResizeObserver(() => measurePositions());
    ro.observe(board);
    window.addEventListener('resize', measurePositions);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measurePositions);
    };
  }, [measurePositions]);

  // Keyboard shortcuts: Escape cancels wire drawing, Delete/Backspace removes selected wire
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWireStart(null);
        setSelectedWireId(null);
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedWireId &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        onDeleteWire(selectedWireId);
        setSelectedWireId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWireId, onDeleteWire]);

  const handleNodeClick = useCallback(
    (ref: NodeRef) => {
      setSelectedWireId(null);
      if (!wireStart) {
        setWireStart(ref);
        return;
      }
      if (nodeKey(wireStart) === nodeKey(ref)) {
        setWireStart(null);
        return;
      }
      onAddWire(wireStart, ref);
      setWireStart(null);
    },
    [wireStart, onAddWire]
  );

  // Compute highlighted electrical net when hovering a pin or wire
  const highlightedNetNodes = useMemo(() => {
    const set = new Set<string>();
    let targetKey: string | null = null;
    if (hoveredNode) targetKey = nodeKey(hoveredNode);
    else if (hoveredWireId) {
      const w = wires.find((x) => x.id === hoveredWireId);
      if (w) targetKey = nodeKey(w.from);
    } else if (selectedWireId) {
      const w = wires.find((x) => x.id === selectedWireId);
      if (w) targetKey = nodeKey(w.from);
    }
    if (!targetKey) return set;
    const net = snapshot.nets.find((n) => n.nodes.includes(targetKey!));
    if (net) {
      net.nodes.forEach((n) => set.add(n));
    } else {
      set.add(targetKey);
    }
    return set;
  }, [hoveredNode, hoveredWireId, selectedWireId, wires, snapshot.nets]);

  const describeNode = (ref: NodeRef | null): string => {
    if (!ref) return '';
    const key = nodeKey(ref);
    const level = snapshot.nodeStates[key] ?? 'Z';
    if (ref.kind === 'TERMINAL' && ref.terminalId) {
      return `Terminal ${ref.terminalId} · State: ${level}`;
    }
    if (ref.kind === 'IC_PIN' && ref.socketId && ref.pin) {
      const part = sockets[ref.socketId];
      const def = part ? IC_DATABASE[part] : null;
      const pinDef = def?.pins[ref.pin - 1];
      return `${ref.socketId} (${part ?? 'Empty'}) Pin ${ref.pin} [${pinDef?.label ?? '?'} · ${pinDef?.direction ?? ''}] · State: ${level}`;
    }
    return '';
  };

  const renderTerminalJack = (
    terminalId: TerminalId,
    label: string,
    variant: 'vcc' | 'gnd' | 'clk' | 'sw' | 'led' | 'bcd'
  ) => {
    const ref: NodeRef = { kind: 'TERMINAL', terminalId };
    const key = nodeKey(ref);
    const level = snapshot.nodeStates[key] ?? 'Z';
    const isSource = wireStart && nodeKey(wireStart) === key;
    const isHighlighted = highlightedNetNodes.has(key);

    const ringClass =
      variant === 'vcc'
        ? 'border-red-600 bg-red-100 text-red-700'
        : variant === 'gnd'
        ? 'border-slate-900 bg-slate-300 text-slate-900'
        : level === 'CONFLICT'
        ? 'border-rose-600 bg-rose-600 text-white'
        : level === '1'
        ? 'border-red-500 bg-red-50 text-red-600'
        : level === '0'
        ? 'border-slate-700 bg-slate-200 text-slate-800'
        : 'border-slate-500 bg-white text-slate-500';

    return (
      <div key={terminalId} className="flex flex-col items-center gap-0.5">
        <button
          type="button"
          data-node-key={key}
          onClick={() => handleNodeClick(ref)}
          onMouseEnter={() => setHoveredNode(ref)}
          onMouseLeave={() => setHoveredNode(null)}
          title={`${label} (${terminalId}) — Logic: ${level}`}
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center cursor-crosshair transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${ringClass} ${
            isSource ? 'ring-2 ring-sky-500 scale-125' : ''
          } ${isHighlighted ? 'ring-2 ring-amber-400 scale-110' : ''} hover:scale-125`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
        </button>
        <span className="text-[10px] font-mono font-semibold text-slate-700 leading-none">
          {label}
        </span>
      </div>
    );
  };

  // Compute 4-bit Ones & Tens digit monitor readouts
  const readNibble = (ids: [TerminalId, TerminalId, TerminalId, TerminalId]): number | null => {
    const bits = ids.map((id) => snapshot.nodeStates[`T:${id}`]);
    if (!powerOn || !bits.every((b) => b === '0' || b === '1')) return null;
    return (
      (bits[3] === '1' ? 8 : 0) +
      (bits[2] === '1' ? 4 : 0) +
      (bits[1] === '1' ? 2 : 0) +
      (bits[0] === '1' ? 1 : 0)
    );
  };
  const onesVal = readNibble(['MON_A', 'MON_B', 'MON_C', 'MON_D']);
  const tensVal = readNibble(['TENS_A', 'TENS_B', 'TENS_C', 'TENS_D']);

  const isPowerWire = useCallback(
    (w: Wire): boolean => {
      const checkNode = (ref: NodeRef) => {
        if (ref.kind === 'TERMINAL' && ref.terminalId) {
          return ref.terminalId.startsWith('VCC_') || ref.terminalId.startsWith('GND_');
        }
        if (ref.kind === 'IC_PIN' && ref.socketId && ref.pin) {
          const part = sockets[ref.socketId];
          const def = part ? IC_DATABASE[part] : null;
          if (!def) return false;
          return ref.pin === def.vccPin || ref.pin === def.gndPin;
        }
        return false;
      };
      return checkNode(w.from) || checkNode(w.to);
    },
    [sockets]
  );

  const getExitMeta = useCallback(
    (ref: NodeRef): { isTopTerminal: boolean; icSide?: 'left' | 'right'; sideKey?: string; pinOrder: number } => {
      if (ref.kind === 'TERMINAL' && ref.terminalId) {
        const isTop =
          ref.terminalId.startsWith('VCC_') ||
          ref.terminalId.startsWith('GND_') ||
          ref.terminalId.startsWith('CLK_') ||
          ref.terminalId.startsWith('PULSE_');
        return { isTopTerminal: isTop, pinOrder: 0 };
      }
      if (ref.kind === 'IC_PIN' && ref.socketId && ref.pin) {
        const part = sockets[ref.socketId];
        const pinCount = part && IC_DATABASE[part] ? IC_DATABASE[part].pinCount : 16;
        const half = pinCount / 2;
        const side: 'left' | 'right' = ref.pin <= half ? 'left' : 'right';
        return {
          isTopTerminal: false,
          icSide: side,
          sideKey: `${ref.socketId}:${side}`,
          pinOrder: side === 'left' ? ref.pin : pinCount - ref.pin + 1,
        };
      }
      return { isTopTerminal: false, pinOrder: 0 };
    },
    [sockets]
  );

  const buildRoundedOrthoPath = (rawPoints: Point[], radius = 5): string => {
    // Deduplicate consecutive identical points and collinear midpoints
    const pts: Point[] = [];
    for (const p of rawPoints) {
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5) {
        pts.push(p);
      }
    }
    const clean: Point[] = [];
    for (let i = 0; i < pts.length; i++) {
      if (i > 0 && i < pts.length - 1) {
        const a = clean[clean.length - 1];
        const b = pts[i];
        const c = pts[i + 1];
        const collinearX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
        const collinearY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
        if (collinearX || collinearY) continue;
      }
      clean.push(pts[i]);
    }
    if (clean.length < 2) return '';
    if (clean.length === 2) {
      return `M ${clean[0].x} ${clean[0].y} L ${clean[1].x} ${clean[1].y}`;
    }

    let d = `M ${clean[0].x} ${clean[0].y}`;
    for (let i = 1; i < clean.length - 1; i++) {
      const a = clean[i - 1];
      const b = clean[i];
      const c = clean[i + 1];
      const lenAB = Math.hypot(b.x - a.x, b.y - a.y);
      const lenBC = Math.hypot(c.x - b.x, c.y - b.y);
      const r = Math.min(radius, lenAB / 2, lenBC / 2);
      if (r < 0.5) {
        d += ` L ${b.x} ${b.y}`;
        continue;
      }
      const pStart = {
        x: b.x - ((b.x - a.x) / lenAB) * r,
        y: b.y - ((b.y - a.y) / lenAB) * r,
      };
      const pEnd = {
        x: b.x + ((c.x - b.x) / lenBC) * r,
        y: b.y + ((c.y - b.y) / lenBC) * r,
      };
      d += ` L ${pStart.x} ${pStart.y} Q ${b.x} ${b.y} ${pEnd.x} ${pEnd.y}`;
    }
    const last = clean[clean.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  };

  // Pre-compute collision-minimized paths for all wires
  const wirePathMap = useMemo(() => {
    const map: Record<string, string> = {};
    const visibleWires = wires.filter(
      (w) => !(powerWireMode === 'hide' && isPowerWire(w))
    );

    // Group IC pin exits by socket side so adjacent pins get nested stub offsets (no overlap!)
    const sideStubOffsets = new Map<string, number>();
    const sideGroups = new Map<string, { id: string; pinOrder: number; goUp: boolean }[]>();

    const topCorridor: Wire[] = [];
    const midCorridor: Wire[] = [];

    for (const w of visibleWires) {
      const p1 = nodeCoords[nodeKey(w.from)];
      const p2 = nodeCoords[nodeKey(w.to)];
      if (!p1 || !p2) continue;

      const m1 = getExitMeta(w.from);
      const m2 = getExitMeta(w.to);
      const usesTop = m1.isTopTerminal || m2.isTopTerminal;
      if (usesTop) topCorridor.push(w);
      else midCorridor.push(w);

      if (m1.sideKey) {
        if (!sideGroups.has(m1.sideKey)) sideGroups.set(m1.sideKey, []);
        sideGroups.get(m1.sideKey)!.push({ id: `${w.id}:from`, pinOrder: m1.pinOrder, goUp: usesTop });
      }
      if (m2.sideKey) {
        if (!sideGroups.has(m2.sideKey)) sideGroups.set(m2.sideKey, []);
        sideGroups.get(m2.sideKey)!.push({ id: `${w.id}:to`, pinOrder: m2.pinOrder, goUp: usesTop });
      }
    }

    // Assign nested horizontal stub offsets so lines turning up/down never cross each other
    sideGroups.forEach((items) => {
      items.sort((a, b) => (a.goUp ? a.pinOrder - b.pinOrder : b.pinOrder - a.pinOrder));
      items.forEach((it, idx) => {
        sideStubOffsets.set(it.id, 10 + (idx % 7) * 3.5);
      });
    });

    const laneYMap = new Map<string, number>();
    const assignLanes = (list: Wire[], baseY: number) => {
      const sorted = [...list].sort((a, b) => {
        const pa = nodeCoords[nodeKey(a.from)];
        const pb = nodeCoords[nodeKey(b.from)];
        return (pa?.x ?? 0) - (pb?.x ?? 0);
      });
      const maxSpan = 22;
      const step = sorted.length > 1 ? Math.min(4, maxSpan / (sorted.length - 1)) : 0;
      sorted.forEach((w, idx) => {
        const offset = (idx - (sorted.length - 1) / 2) * step;
        laneYMap.set(w.id, baseY + offset);
      });
    };
    assignLanes(topCorridor, channelYs.top);
    assignLanes(midCorridor, channelYs.mid);

    visibleWires.forEach((w, wIdx) => {
      const p1 = nodeCoords[nodeKey(w.from)];
      const p2 = nodeCoords[nodeKey(w.to)];
      if (!p1 || !p2) return;

      if (routingMode === 'curved') {
        const spread = ((wIdx % 9) - 4) * 7;
        const dx = Math.abs(p2.x - p1.x);
        const dy = Math.abs(p2.y - p1.y);
        const sag = Math.min(44, Math.max(16, (dx + dy) * 0.14)) + Math.abs(spread) * 0.4;
        const midX = (p1.x + p2.x) / 2 + spread;
        const ctrlY = (p1.y + p2.y) / 2 + (p1.y < channelYs.mid && p2.y < channelYs.mid ? -sag : sag);
        map[w.id] = `M ${p1.x} ${p1.y} Q ${midX} ${ctrlY} ${p2.x} ${p2.y}`;
        return;
      }

      const m1 = getExitMeta(w.from);
      const m2 = getExitMeta(w.to);
      const busY = laneYMap.get(w.id) ?? channelYs.mid;

      const stub1 = sideStubOffsets.get(`${w.id}:from`) ?? 14;
      const stub2 = sideStubOffsets.get(`${w.id}:to`) ?? 14;

      const pts: Point[] = [p1];
      if (m1.icSide) {
        const x1 = p1.x + (m1.icSide === 'left' ? -stub1 : stub1);
        pts.push({ x: x1, y: p1.y });
        pts.push({ x: x1, y: busY });
      } else {
        pts.push({ x: p1.x, y: busY });
      }

      if (m2.icSide) {
        const x2 = p2.x + (m2.icSide === 'left' ? -stub2 : stub2);
        pts.push({ x: x2, y: busY });
        pts.push({ x: x2, y: p2.y });
      } else {
        pts.push({ x: p2.x, y: busY });
      }
      pts.push(p2);

      map[w.id] = buildRoundedOrthoPath(pts, 5);
    });

    return map;
  }, [wires, nodeCoords, channelYs, routingMode, powerWireMode, isPowerWire, getExitMeta]);

  const makePreviewPath = (a: Point, b: Point) => {
    if (routingMode === 'curved') {
      const dx = Math.abs(b.x - a.x);
      const dy = Math.abs(b.y - a.y);
      const sag = Math.min(40, Math.max(14, (dx + dy) * 0.14));
      return `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + sag} ${b.x} ${b.y}`;
    }
    return buildRoundedOrthoPath([a, { x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 }, b], 5);
  };

  const selectedWire = wires.find((w) => w.id === selectedWireId) ?? null;

  return (
    <div className="flex flex-col gap-2">
      {/* Instrument Wiring & Editing Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo"
              className="p-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo"
              className="p-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200">
            <span className="text-xs text-slate-600 whitespace-nowrap">Wire Color:</span>
            {WIRE_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  onChangeWireColor(c.hex);
                  if (selectedWire) onRecolorWire(selectedWire.id, c.hex);
                }}
                title={`${c.name} Wire`}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  activeWireColor === c.hex
                    ? 'border-slate-900 scale-125 ring-2 ring-slate-300'
                    : 'border-white shadow-xs hover:scale-110'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onAutoWirePower}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
            title="Connect +5V VCC and 0V GND to all inserted ICs"
          >
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            <span>Wire VCC/GND</span>
          </button>

          <button
            type="button"
            onClick={onResetSequential}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
            title="Reset Flip-Flop & Counter states"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset States</span>
          </button>

          {/* Wire Routing Mode */}
          <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
            <span className="text-[11px] text-slate-500 whitespace-nowrap">Wires:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded border border-slate-200">
              <button
                type="button"
                onClick={() => setRoutingMode('channels')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  routingMode === 'channels'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Route wires through spaced horizontal & vertical bus channels"
              >
                Channels
              </button>
              <button
                type="button"
                onClick={() => setRoutingMode('curved')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  routingMode === 'curved'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Route wires as spread curved patch cords"
              >
                Curved
              </button>
            </div>
          </div>

          {/* Power Wire Visibility */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500 whitespace-nowrap">VCC/GND:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded border border-slate-200">
              {(['show', 'dim', 'hide'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPowerWireMode(mode)}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded capitalize transition-colors whitespace-nowrap ${
                    powerWireMode === mode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedWire && (
            <button
              type="button"
              onClick={() => {
                onDeleteWire(selectedWire.id);
                setSelectedWireId(null);
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded hover:bg-rose-100 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Wire</span>
            </button>
          )}
          {wireStart && (
            <button
              type="button"
              onClick={() => setWireStart(null)}
              className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded hover:bg-sky-100 whitespace-nowrap"
            >
              Cancel Wire (Esc)
            </button>
          )}
          <button
            type="button"
            onClick={onClearWires}
            disabled={wires.length === 0}
            className="px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            Clear Wires ({wires.length})
          </button>
        </div>
      </div>

      {/* Live Pin / Wire Inspection Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono">
        <div className="truncate">
          {wireStart
            ? `Wiring from ${describeNode(wireStart)} — Click destination pin or terminal (Esc to cancel)`
            : hoveredNode
            ? describeNode(hoveredNode)
            : selectedWire
            ? `Selected wire: ${selectedWire.id} — Press Delete or click Delete Wire to remove`
            : 'Click any IC pin or trainer terminal to start wiring a patch cord. Branching supported.'}
        </div>
        <div className="shrink-0 pl-3 text-slate-400 tabular-nums">
          Wires: {wires.length} · Nets: {snapshot.nets.filter((n) => n.nodes.length > 1).length}
        </div>
      </div>

      {/* Main MI-222T Instrument Chassis */}
      <div
        ref={boardRef}
        onMouseMove={(e) => {
          if (!wireStart || !boardRef.current) return;
          const r = boardRef.current.getBoundingClientRect();
          setMousePos({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onContextMenu={(e) => {
          if (wireStart) {
            e.preventDefault();
            setWireStart(null);
          }
        }}
        className="relative rounded-xl border-2 border-slate-400 lab-panel-surface p-4 shadow-sm select-none overflow-x-auto"
      >
        <div className="min-w-[880px] flex flex-col gap-4 relative z-10">
          {/* TOP DECK: Power Supply, +5V / GND Rails, Clock & Pulse Generator */}
          <div className="grid grid-cols-12 gap-3">
            {/* Mains Power & DC Rails */}
            <div className="col-span-5 instrument-bezel border border-slate-300 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePower}
                  className={`flex flex-col items-center justify-center w-16 h-16 rounded-lg border-2 font-mono text-xs font-bold transition-colors cursor-pointer ${
                    powerOn
                      ? 'bg-emerald-700 border-emerald-900 text-white shadow-inner'
                      : 'bg-slate-700 border-slate-900 text-slate-300'
                  }`}
                >
                  <Power className="w-5 h-5 mb-1" />
                  <span>{powerOn ? 'ON' : 'OFF'}</span>
                </button>
                <div>
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    DC Power Supply
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                    {powerOn ? '● +5.0V DC Active' : '○ Supply Off'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    MI-222T Regulated
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 bg-white/80 border border-slate-300 rounded-md px-2.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-red-700 w-7">+5V</span>
                  {(['VCC_1', 'VCC_2', 'VCC_3', 'VCC_4'] as TerminalId[]).map((tid, idx) =>
                    renderTerminalJack(tid, `V${idx + 1}`, 'vcc')
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-800 w-7">GND</span>
                  {(['GND_1', 'GND_2', 'GND_3', 'GND_4'] as TerminalId[]).map((tid, idx) =>
                    renderTerminalJack(tid, `G${idx + 1}`, 'gnd')
                  )}
                </div>
              </div>
            </div>

            {/* Clock & Pulse Generator */}
            <div className="col-span-7 instrument-bezel border border-slate-300 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1.5 min-w-[230px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Clock & Pulse Generator
                  </span>
                  <span className="text-xs font-mono font-semibold text-sky-700 tabular-nums">
                    {clockFreqHz.toFixed(1)} Hz
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0.2}
                    max={10}
                    step={0.2}
                    value={clockFreqHz}
                    onChange={(e) => onChangeClockFreq(Number(e.target.value))}
                    className="w-32 accent-sky-600 cursor-pointer"
                    aria-label="Clock Frequency Hz"
                  />
                  <div className="flex items-center gap-1">
                    {[0.5, 1, 2, 5].map((hz) => (
                      <button
                        key={hz}
                        type="button"
                        onClick={() => onChangeClockFreq(hz)}
                        className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                          Math.abs(clockFreqHz - hz) < 0.05
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {hz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-0.5">
                  <button
                    type="button"
                    onClick={onToggleClock}
                    disabled={!powerOn}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors disabled:opacity-40 ${
                      clockRunning
                        ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700'
                        : 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                    }`}
                  >
                    {clockRunning ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>Stop Clock</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>Start Clock</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onTriggerPulse}
                    disabled={!powerOn}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-900 text-white border border-slate-950 rounded hover:bg-slate-800 active:scale-95 transition-transform disabled:opacity-40"
                    title="Generates one debounced 0 → 1 → 0 pulse on PULSE_OUT"
                  >
                    <span>Single Pulse</span>
                  </button>
                </div>
              </div>

              {/* Mini Clock & Pulse Indicator + Terminals */}
              <div className="flex items-center gap-3 bg-white/80 border border-slate-300 rounded-md px-3 py-2">
                <div className="flex flex-col items-center gap-1 pr-2 border-r border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full border ${
                        powerOn && clockLevel === '1'
                          ? 'bg-sky-500 border-sky-700 shadow-[0_0_6px_rgba(14,165,233,0.9)]'
                          : 'bg-slate-700 border-slate-900'
                      }`}
                    />
                    <span className="text-[10px] font-mono text-slate-700">
                      CLK={powerOn ? clockLevel : '-'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full border ${
                        powerOn && pulseLevel === '1'
                          ? 'bg-amber-400 border-amber-600 shadow-[0_0_6px_rgba(245,158,11,0.9)]'
                          : 'bg-slate-700 border-slate-900'
                      }`}
                    />
                    <span className="text-[10px] font-mono text-slate-700">
                      PLS={powerOn ? pulseLevel : '-'}
                    </span>
                  </div>
                </div>

                {renderTerminalJack('CLK_OUT', 'CLK', 'clk')}
                {renderTerminalJack('CLK_INV', '/CLK', 'clk')}
                {renderTerminalJack('PULSE_OUT', 'PULSE', 'clk')}
                {renderTerminalJack('PULSE_INV', '/PLS', 'clk')}
              </div>
            </div>
          </div>

          {/* TOP HORIZONTAL WIRING CHANNEL */}
          <div ref={topGutterRef} className="h-5 w-full" aria-hidden="true" />

          {/* MIDDLE DECK: 4x 16-pin ZIF IC Sockets */}
          <div className="grid grid-cols-4 gap-6">
            {(['U1', 'U2', 'U3', 'U4'] as SocketId[]).map((sid) => (
              <IcSocketView
                key={sid}
                socketId={sid}
                icPartNumber={sockets[sid]}
                nodeStates={snapshot.nodeStates}
                isPowered={snapshot.poweredSockets[sid]}
                activeWireStart={wireStart}
                highlightedNetNodes={highlightedNetNodes}
                selectedSocketForInsert={selectedSocketForInsert}
                onSelectSocketForInsert={onSelectSocketForInsert}
                onRemoveIc={onRemoveIc}
                onOpenDatasheet={onOpenDatasheet}
                onPinClick={handleNodeClick}
                onNodeHover={setHoveredNode}
              />
            ))}
          </div>

          {/* MID HORIZONTAL WIRING CHANNEL */}
          <div ref={midGutterRef} className="h-6 w-full" aria-hidden="true" />

          {/* BOTTOM DECK: Logic Output LEDs, BCD Monitor, BCD Switches, Logic Input Switches */}
          <div className="grid grid-cols-12 gap-3">
            {/* 12 Logic Output LEDs */}
            <div className="col-span-12 instrument-bezel border border-slate-300 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Logic Output Indicators (L0 – L11)
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  H=ON · L=OFF · Z=Float · X=Unk
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1.5 bg-white/85 border border-slate-300 rounded-md p-2">
                {[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((idx) => {
                  const tid = `LED${idx}` as TerminalId;
                  const level = snapshot.nodeStates[`T:${tid}`];
                  const vis = getLedVisual(level, powerOn);
                  return (
                    <div key={tid} className="flex flex-col items-center gap-1.5">
                      <div className={`w-5 h-5 rounded-full border-2 transition-colors ${vis.dome}`} />
                      <span className={`text-[10px] font-mono leading-none ${vis.badgeClass}`}>
                        {vis.badge}
                      </span>
                      {renderTerminalJack(tid, `L${idx}`, 'led')}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2-Digit Mod Counter Display (Tens & Ones) */}
            <div className="col-span-5 instrument-bezel border border-slate-300 rounded-lg p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Counter Displays (Tens / Ones)
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  8-4-2-1 BCD/Hex
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    title: 'TENS',
                    val: tensVal,
                    pins: ['TENS_D', 'TENS_C', 'TENS_B', 'TENS_A'] as TerminalId[],
                  },
                  {
                    title: 'ONES',
                    val: onesVal,
                    pins: ['MON_D', 'MON_C', 'MON_B', 'MON_A'] as TerminalId[],
                  },
                ].map((disp) => (
                  <div
                    key={disp.title}
                    className="bg-white/85 border border-slate-300 rounded-md p-2 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-slate-700">
                        {disp.title}
                      </span>
                      <div className="w-12 h-9 bg-slate-950 rounded border border-slate-800 flex items-center justify-center shrink-0">
                        <span
                          className={`font-mono text-lg font-bold leading-none ${
                            disp.val !== null ? 'text-red-500' : 'text-slate-600'
                          }`}
                        >
                          {disp.val !== null ? disp.val.toString(16).toUpperCase() : '-'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      {renderTerminalJack(disp.pins[0], 'D', 'led')}
                      {renderTerminalJack(disp.pins[1], 'C', 'led')}
                      {renderTerminalJack(disp.pins[2], 'B', 'led')}
                      {renderTerminalJack(disp.pins[3], 'A', 'led')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2x BCD Input Switches */}
            <div className="col-span-7 instrument-bezel border border-slate-300 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  BCD Thumbwheel Inputs
                </span>
                <span className="text-[10px] font-mono text-slate-500">8-4-2-1 Code</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'BCD A', val: bcdA, onChange: onChangeBcdA, prefix: 'BCDA' },
                  { label: 'BCD B', val: bcdB, onChange: onChangeBcdB, prefix: 'BCDB' },
                ].map((bank) => (
                  <div
                    key={bank.label}
                    className="bg-white/85 border border-slate-300 rounded-md p-2.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-slate-800">
                        {bank.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => bank.onChange((bank.val + 15) % 16)}
                          className="p-0.5 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200"
                          aria-label={`Decrement ${bank.label}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {bank.val.toString(16).toUpperCase()}
                        </span>
                        <button
                          type="button"
                          onClick={() => bank.onChange((bank.val + 1) % 16)}
                          className="p-0.5 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200"
                          aria-label={`Increment ${bank.label}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-around">
                      {[3, 2, 1, 0].map((bit) =>
                        renderTerminalJack(
                          `${bank.prefix}_${bit}` as TerminalId,
                          `${bank.prefix.slice(-1)}${bit}`,
                          'bcd'
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 12 Logic Input Switches */}
            <div className="col-span-12 instrument-bezel border border-slate-300 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Logic Input Switches (SW0 – SW11)
                </span>
                <span className="text-[11px] font-mono text-slate-600">
                  Click any switch to toggle between Logic 0 (LOW) and Logic 1 (HIGH)
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2 bg-white/85 border border-slate-300 rounded-md p-2.5">
                {[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((idx) => {
                  const sw = `SW${idx}` as TerminalId;
                  const val = switches[sw] ?? '0';
                  const active = powerOn && val === '1';
                  return (
                    <div
                      key={sw}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSwitch(sw)}
                        className="flex flex-col items-center gap-1 cursor-pointer group"
                      >
                        <div
                          className={`w-7 h-10 rounded border-2 p-0.5 flex flex-col justify-between transition-colors ${
                            val === '1'
                              ? 'bg-sky-50 border-sky-600'
                              : 'bg-slate-200 border-slate-500'
                          }`}
                        >
                          <div
                            className={`w-full h-4 rounded-xs transition-transform ${
                              val === '1'
                                ? 'bg-sky-600 translate-y-0'
                                : 'bg-slate-600 translate-y-4'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-mono font-bold ${
                            active ? 'text-sky-700' : 'text-slate-700'
                          }`}
                        >
                          {sw}={val}
                        </span>
                      </button>
                      {renderTerminalJack(sw, 'OUT', 'sw')}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SVG WIRE OVERLAY LAYER */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          style={{ minWidth: '880px' }}
        >
          {wires.map((w) => {
            if (powerWireMode === 'hide' && isPowerWire(w)) return null;
            const p1 = nodeCoords[nodeKey(w.from)];
            const p2 = nodeCoords[nodeKey(w.to)];
            const d = wirePathMap[w.id];
            if (!p1 || !p2 || !d) return null;

            const isSelected = selectedWireId === w.id;
            const isHovered = hoveredWireId === w.id;
            const isNetFocused =
              highlightedNetNodes.size > 0 &&
              (highlightedNetNodes.has(nodeKey(w.from)) ||
                highlightedNetNodes.has(nodeKey(w.to)));
            const isDimmedByFocus = highlightedNetNodes.size > 0 && !isNetFocused;
            const isDimmedPower = powerWireMode === 'dim' && isPowerWire(w) && !isNetFocused;
            const netState = snapshot.nodeStates[nodeKey(w.from)] ?? 'Z';

            const wireOpacity = isDimmedByFocus ? 0.16 : isDimmedPower ? 0.28 : 0.92;
            const strokeW = isSelected || isHovered || isNetFocused ? 3.2 : 2.1;

            return (
              <g key={w.id} style={{ opacity: wireOpacity }}>
                {/* Wide invisible hit target for easy click & hover */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={12}
                  className="pointer-events-auto cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedWireId(isSelected ? null : w.id);
                  }}
                  onMouseEnter={() => setHoveredWireId(w.id)}
                  onMouseLeave={() => setHoveredWireId(null)}
                />
                {/* Crisp white under-stroke separation halo */}
                <path
                  d={d}
                  fill="none"
                  stroke={
                    netState === 'CONFLICT'
                      ? '#f43f5e'
                      : isSelected || isHovered || isNetFocused
                      ? '#0ea5e9'
                      : '#f8fafc'
                  }
                  strokeWidth={
                    isSelected || isHovered || isNetFocused || netState === 'CONFLICT'
                      ? 6
                      : 3.6
                  }
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={
                    isSelected || isHovered || isNetFocused || netState === 'CONFLICT'
                      ? 0.55
                      : 0.75
                  }
                />
                {/* Actual colored wire */}
                <path
                  d={d}
                  fill="none"
                  stroke={w.color}
                  strokeWidth={strokeW}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Terminal connector dots */}
                <circle cx={p1.x} cy={p1.y} r={3} fill={w.color} stroke="#ffffff" strokeWidth={1} />
                <circle cx={p2.x} cy={p2.y} r={3} fill={w.color} stroke="#ffffff" strokeWidth={1} />
              </g>
            );
          })}

          {/* Active Rubber-Band Wire Preview */}
          {wireStart && mousePos && nodeCoords[nodeKey(wireStart)] && (
            <path
              d={makePreviewPath(nodeCoords[nodeKey(wireStart)], mousePos)}
              fill="none"
              stroke={activeWireColor}
              strokeWidth={2.5}
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
