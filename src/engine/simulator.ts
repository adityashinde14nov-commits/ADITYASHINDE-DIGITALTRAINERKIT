import { IC_DATABASE } from '../data/icDatabase';
import {
  DiagnosticMessage,
  ElectricalNet,
  IcInternalState,
  LogicLevel,
  NodeRef,
  SimulationSnapshot,
  SocketId,
  TerminalId,
  Wire,
} from '../types/trainer';
import { createInitialIcState, evaluateIc } from './icEvaluator';

export const SOCKET_IDS: SocketId[] = ['U1', 'U2', 'U3', 'U4'];

export function nodeKey(ref: NodeRef): string {
  if (ref.kind === 'TERMINAL' && ref.terminalId) {
    return `T:${ref.terminalId}`;
  }
  if (ref.kind === 'IC_PIN' && ref.socketId && ref.pin !== undefined) {
    return `IC:${ref.socketId}:${ref.pin}`;
  }
  return 'INVALID';
}

export function parseNodeKey(key: string): NodeRef | null {
  if (key.startsWith('T:')) {
    return { kind: 'TERMINAL', terminalId: key.slice(2) as TerminalId };
  }
  if (key.startsWith('IC:')) {
    const [, socketId, pinStr] = key.split(':');
    return {
      kind: 'IC_PIN',
      socketId: socketId as SocketId,
      pin: Number(pinStr),
    };
  }
  return null;
}

export function nodesEqual(a: NodeRef, b: NodeRef): boolean {
  return nodeKey(a) === nodeKey(b);
}

export interface TrainerInputsState {
  powerOn: boolean;
  clockLevel: '0' | '1';
  pulseLevel: '0' | '1';
  switches: Record<string, '0' | '1'>; // SW0..SW7
  bcdA: number; // 0..15
  bcdB: number; // 0..15
}

export function getTerminalDriverValue(
  terminalId: TerminalId,
  inputs: TrainerInputsState
): { level: LogicLevel; label: string } | null {
  if (!inputs.powerOn) {
    // When trainer mains power is OFF, all trainer output rails & switches are unpowered (Z)
    return null;
  }

  if (terminalId.startsWith('VCC_')) {
    return { level: '1', label: `+5V (${terminalId})` };
  }
  if (terminalId.startsWith('GND_')) {
    return { level: '0', label: `0V GND (${terminalId})` };
  }
  if (terminalId === 'CLK_OUT') {
    return { level: inputs.clockLevel, label: 'CLK_OUT' };
  }
  if (terminalId === 'CLK_INV') {
    return { level: inputs.clockLevel === '1' ? '0' : '1', label: '/CLK_OUT' };
  }
  if (terminalId === 'PULSE_OUT') {
    return { level: inputs.pulseLevel, label: 'PULSE_OUT' };
  }
  if (terminalId === 'PULSE_INV') {
    return { level: inputs.pulseLevel === '1' ? '0' : '1', label: '/PULSE_OUT' };
  }
  if (terminalId.startsWith('SW')) {
    const val = inputs.switches[terminalId] ?? '0';
    return { level: val, label: terminalId };
  }
  if (terminalId.startsWith('BCDA_')) {
    const bit = Number(terminalId.split('_')[1]);
    const val: '0' | '1' = ((inputs.bcdA >> bit) & 1) === 1 ? '1' : '0';
    return { level: val, label: `BCD-A Bit ${bit}` };
  }
  if (terminalId.startsWith('BCDB_')) {
    const bit = Number(terminalId.split('_')[1]);
    const val: '0' | '1' = ((inputs.bcdB >> bit) & 1) === 1 ? '1' : '0';
    return { level: val, label: `BCD-B Bit ${bit}` };
  }
  // LED0..LED7 and MON_A..MON_D are passive indicators (inputs only, no driver)
  return null;
}

export const ALL_TERMINAL_IDS: TerminalId[] = [
  'VCC_1', 'VCC_2', 'VCC_3', 'VCC_4',
  'GND_1', 'GND_2', 'GND_3', 'GND_4',
  'CLK_OUT', 'CLK_INV', 'PULSE_OUT', 'PULSE_INV',
  'SW0', 'SW1', 'SW2', 'SW3', 'SW4', 'SW5', 'SW6', 'SW7', 'SW8', 'SW9', 'SW10', 'SW11',
  'BCDA_0', 'BCDA_1', 'BCDA_2', 'BCDA_3',
  'BCDB_0', 'BCDB_1', 'BCDB_2', 'BCDB_3',
  'LED0', 'LED1', 'LED2', 'LED3', 'LED4', 'LED5', 'LED6', 'LED7', 'LED8', 'LED9', 'LED10', 'LED11',
  'MON_A', 'MON_B', 'MON_C', 'MON_D',
  'TENS_A', 'TENS_B', 'TENS_C', 'TENS_D',
];

function buildConnectedComponents(
  wires: Wire[],
  sockets: Record<SocketId, string | null>
): string[][] {
  const parent = new Map<string, string>();
  const allNodes = new Set<string>();

  for (const tid of ALL_TERMINAL_IDS) {
    const k = `T:${tid}`;
    allNodes.add(k);
    parent.set(k, k);
  }
  for (const sid of SOCKET_IDS) {
    const part = sockets[sid];
    const pinCount = part && IC_DATABASE[part] ? IC_DATABASE[part].pinCount : 16;
    for (let pin = 1; pin <= pinCount; pin++) {
      const k = `IC:${sid}:${pin}`;
      allNodes.add(k);
      parent.set(k, k);
    }
  }

  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x);
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    let cur = x;
    while (cur !== r) {
      const nxt = parent.get(cur)!;
      parent.set(cur, r);
      cur = nxt;
    }
    return r;
  };

  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const w of wires) {
    const ka = nodeKey(w.from);
    const kb = nodeKey(w.to);
    if (allNodes.has(ka) && allNodes.has(kb)) {
      union(ka, kb);
    }
  }

  const groups = new Map<string, string[]>();
  for (const n of allNodes) {
    const r = find(n);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r)!.push(n);
  }
  return Array.from(groups.values());
}

function resolveNetDrivers(
  drivers: { level: LogicLevel; label: string }[]
): LogicLevel {
  const active = drivers.filter((d) => d.level !== 'Z');
  if (active.length === 0) return 'Z';
  if (active.some((d) => d.level === 'CONFLICT')) return 'CONFLICT';
  const hasOne = active.some((d) => d.level === '1');
  const hasZero = active.some((d) => d.level === '0');
  if (hasOne && hasZero) return 'CONFLICT';
  if (active.some((d) => d.level === 'X')) return 'X';
  if (hasOne) return '1';
  if (hasZero) return '0';
  return 'Z';
}

export function runSimulationStep(params: {
  sockets: Record<SocketId, string | null>;
  wires: Wire[];
  inputs: TrainerInputsState;
  icStates: Record<SocketId, IcInternalState>;
}): { snapshot: SimulationSnapshot; nextIcStates: Record<SocketId, IcInternalState> } {
  const { sockets, wires, inputs } = params;
  const workingStates: Record<SocketId, IcInternalState> = {
    U1: params.icStates.U1 ?? createInitialIcState(sockets.U1 ?? ''),
    U2: params.icStates.U2 ?? createInitialIcState(sockets.U2 ?? ''),
    U3: params.icStates.U3 ?? createInitialIcState(sockets.U3 ?? ''),
    U4: params.icStates.U4 ?? createInitialIcState(sockets.U4 ?? ''),
  };

  const components = buildConnectedComponents(wires, sockets);
  const nodeToCompIdx = new Map<string, number>();
  components.forEach((comp, idx) => {
    for (const n of comp) nodeToCompIdx.set(n, idx);
  });

  // 1. Resolve initial combinational/power net states (without advancing edges yet)
  const icPinOutputs: Record<string, LogicLevel> = {};
  const nodeStates: Record<string, LogicLevel> = {};

  const solveCombinationalNets = (allowSequentialEdges: boolean): { warnings: string[]; unstable: boolean } => {
    const warnings: string[] = [];
    let unstable = false;

    for (let iter = 0; iter < 24; iter++) {
      let changed = false;

      // Compute each net's state from terminal drivers + current IC output drivers
      for (let cIdx = 0; cIdx < components.length; cIdx++) {
        const comp = components[cIdx];
        const drivers: { level: LogicLevel; label: string }[] = [];

        for (const n of comp) {
          if (n.startsWith('T:')) {
            const tid = n.slice(2) as TerminalId;
            const d = getTerminalDriverValue(tid, inputs);
            if (d) drivers.push(d);
          } else if (n.startsWith('IC:')) {
            const outLevel = icPinOutputs[n];
            if (outLevel !== undefined && outLevel !== 'Z') {
              drivers.push({ level: outLevel, label: n });
            }
          }
        }

        const resolved = resolveNetDrivers(drivers);
        for (const n of comp) {
          if (nodeStates[n] !== resolved) {
            nodeStates[n] = resolved;
            changed = true;
          }
        }
      }

      // Evaluate each socket's IC
      for (const sid of SOCKET_IDS) {
        const part = sockets[sid];
        if (!part) continue;
        const def = IC_DATABASE[part];
        if (!def || !def.verified) continue;

        const vccKey = `IC:${sid}:${def.vccPin}`;
        const gndKey = `IC:${sid}:${def.gndPin}`;
        const vccLevel = nodeStates[vccKey];
        const gndLevel = nodeStates[gndKey];
        const powered = inputs.powerOn && vccLevel === '1' && gndLevel === '0';

        if (!powered) {
          for (const pinDef of def.pins) {
            if (pinDef.direction === 'OUTPUT') {
              const k = `IC:${sid}:${pinDef.pin}`;
              const nextVal: LogicLevel = inputs.powerOn && (vccLevel === 'CONFLICT' || gndLevel === 'CONFLICT') ? 'X' : 'Z';
              if (icPinOutputs[k] !== nextVal) {
                icPinOutputs[k] = nextVal;
                changed = true;
              }
            }
          }
          continue;
        }

        const pinInputs: Record<number, LogicLevel> = {};
        for (const pinDef of def.pins) {
          if (pinDef.direction === 'INPUT') {
            pinInputs[pinDef.pin] = nodeStates[`IC:${sid}:${pinDef.pin}`] ?? 'Z';
          }
        }

        const res = evaluateIc(part, pinInputs, workingStates[sid], allowSequentialEdges && iter === 0);
        if (allowSequentialEdges && iter === 0) {
          workingStates[sid] = res.nextState;
        }
        if (iter === 0) warnings.push(...res.warnings.map((w) => `${sid} (${part}): ${w}`));

        for (const [pinNumStr, level] of Object.entries(res.outputs)) {
          const k = `IC:${sid}:${pinNumStr}`;
          if (icPinOutputs[k] !== level) {
            icPinOutputs[k] = level;
            changed = true;
          }
        }
      }

      if (!changed) break;
      if (iter === 23) unstable = true;
    }

    return { warnings, unstable };
  };

  // Run delta-cycles for sequential ripple propagation (e.g., 7490 QA -> CKB, cascaded FFs)
  let seqWarnings: string[] = [];
  let unstableLoop = false;

  // Initial combinational settle before edge detection
  solveCombinationalNets(false);

  for (let delta = 0; delta < 8; delta++) {
    // Check if any powered sequential IC has input changes vs its prevInputs
    let anyEdgeCheckNeeded = delta === 0;
    if (delta > 0) {
      for (const sid of SOCKET_IDS) {
        const part = sockets[sid];
        if (!part) continue;
        const def = IC_DATABASE[part];
        if (!def || !def.isSequential) continue;
        const vccLevel = nodeStates[`IC:${sid}:${def.vccPin}`];
        const gndLevel = nodeStates[`IC:${sid}:${def.gndPin}`];
        if (!(inputs.powerOn && vccLevel === '1' && gndLevel === '0')) continue;
        for (const pinDef of def.pins) {
          if (pinDef.direction === 'INPUT') {
            const cur = nodeStates[`IC:${sid}:${pinDef.pin}`] ?? 'Z';
            const prev = workingStates[sid].prevInputs[pinDef.pin];
            if (cur !== prev) {
              anyEdgeCheckNeeded = true;
              break;
            }
          }
        }
        if (anyEdgeCheckNeeded) break;
      }
    }

    if (!anyEdgeCheckNeeded) break;
    const prevOutputsSnapshot = { ...icPinOutputs };
    const res = solveCombinationalNets(true);
    seqWarnings = [...seqWarnings, ...res.warnings];
    unstableLoop = unstableLoop || res.unstable;

    // If no outputs changed during this delta cycle, ripple has settled
    const outputChanged = Object.keys(icPinOutputs).some(
      (k) => icPinOutputs[k] !== prevOutputsSnapshot[k]
    );
    if (!outputChanged && delta > 0) break;
  }

  // Build final nets & diagnostics
  const nets: ElectricalNet[] = [];
  const diagnostics: DiagnosticMessage[] = [];
  const poweredSockets: Record<SocketId, boolean> = {
    U1: false,
    U2: false,
    U3: false,
    U4: false,
  };
  let hasShortCircuit = false;

  if (!inputs.powerOn) {
    diagnostics.push({
      id: 'power-off',
      severity: 'info',
      source: 'Trainer Supply',
      message: 'Mains Power is OFF. Turn ON the power switch to energize +5V VCC, switches, clock, and ICs.',
    });
  }

  components.forEach((comp, idx) => {
    const drivers: string[] = [];
    for (const n of comp) {
      if (n.startsWith('T:')) {
        const d = getTerminalDriverValue(n.slice(2) as TerminalId, inputs);
        if (d) drivers.push(`${d.label}=${d.level}`);
      } else if (n.startsWith('IC:')) {
        const lv = icPinOutputs[n];
        if (lv !== undefined && lv !== 'Z') {
          drivers.push(`${n.replace('IC:', '')}=${lv}`);
        }
      }
    }
    const state = nodeStates[comp[0]] ?? 'Z';
    if (comp.length > 1 || drivers.length > 0) {
      nets.push({
        id: `net-${idx}`,
        nodes: comp,
        state,
        drivers,
      });
    }

    if (state === 'CONFLICT') {
      hasShortCircuit = true;
      diagnostics.push({
        id: `conflict-${idx}`,
        severity: 'error',
        source: 'Electrical Conflict',
        message: `Short circuit / bus contention detected between: ${drivers.join(', ')}`,
      });
    }
  });

  // Check each inserted IC for power, GND, and floating inputs
  for (const sid of SOCKET_IDS) {
    const part = sockets[sid];
    if (!part) continue;
    const def = IC_DATABASE[part];
    if (!def) continue;

    if (!def.verified) {
      diagnostics.push({
        id: `unverified-${sid}`,
        severity: 'error',
        source: `${sid} (${part})`,
        message: 'NOT VERIFIED: Pinout verification required before simulation.',
      });
      continue;
    }

    const vccState = nodeStates[`IC:${sid}:${def.vccPin}`];
    const gndState = nodeStates[`IC:${sid}:${def.gndPin}`];
    const isPowered = inputs.powerOn && vccState === '1' && gndState === '0';
    poweredSockets[sid] = isPowered;

    if (inputs.powerOn) {
      if (vccState !== '1') {
        diagnostics.push({
          id: `vcc-${sid}`,
          severity: 'warning',
          source: `${sid} (${part})`,
          message:
            vccState === 'CONFLICT'
              ? `VCC Pin ${def.vccPin} is shorted or conflicted!`
              : `Missing +5V VCC connection on Pin ${def.vccPin} (${def.pins[def.vccPin - 1]?.label}).`,
        });
      }
      if (gndState !== '0') {
        diagnostics.push({
          id: `gnd-${sid}`,
          severity: 'warning',
          source: `${sid} (${part})`,
          message:
            gndState === 'CONFLICT'
              ? `GND Pin ${def.gndPin} is shorted or conflicted!`
              : `Missing 0V GND connection on Pin ${def.gndPin} (${def.pins[def.gndPin - 1]?.label}).`,
        });
      }
    }

    // Detect floating inputs on ICs that have at least one wired signal pin or are powered
    const hasAnyOutputWired = def.pins.some((pinDef) => {
      if (pinDef.direction !== 'OUTPUT') return false;
      const compIdx = nodeToCompIdx.get(`IC:${sid}:${pinDef.pin}`);
      return compIdx !== undefined && components[compIdx].length > 1;
    });

    if (isPowered) {
      const floatingLabels: string[] = [];
      for (const pinDef of def.pins) {
        if (pinDef.direction === 'INPUT') {
          const k = `IC:${sid}:${pinDef.pin}`;
          if ((nodeStates[k] ?? 'Z') === 'Z') {
            floatingLabels.push(`Pin ${pinDef.pin} (${pinDef.label})`);
          }
        }
      }
      if (floatingLabels.length > 0 && (hasAnyOutputWired || floatingLabels.length < def.pins.filter((p) => p.direction === 'INPUT').length)) {
        const preview = floatingLabels.slice(0, 4).join(', ');
        const extra = floatingLabels.length > 4 ? ` +${floatingLabels.length - 4} more` : '';
        diagnostics.push({
          id: `float-${sid}`,
          severity: 'warning',
          source: `${sid} (${part})`,
          message: `Floating input(s) detected: ${preview}${extra}. Floating TTL pins are NOT treated as LOW.`,
        });
      }
    }
  }

  for (let i = 0; i < seqWarnings.length; i++) {
    diagnostics.push({
      id: `seq-warn-${i}`,
      severity: 'warning',
      source: 'Sequential Logic',
      message: seqWarnings[i],
    });
  }

  if (unstableLoop) {
    diagnostics.push({
      id: 'unstable-loop',
      severity: 'error',
      source: 'Simulation Engine',
      message: 'Unstable combinational feedback loop detected (oscillating circuit).',
    });
  }

  return {
    snapshot: {
      nodeStates,
      nets,
      diagnostics,
      poweredSockets,
      hasShortCircuit,
    },
    nextIcStates: workingStates,
  };
}
