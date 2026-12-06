export type LogicLevel = '0' | '1' | 'Z' | 'X' | 'CONFLICT';

export type PinDirection = 'INPUT' | 'OUTPUT' | 'POWER' | 'GND' | 'NC';

export type IcCategory =
  | 'Logic Gates'
  | 'Multiplexers & Decoders'
  | 'Counters'
  | 'Shift Registers'
  | 'Flip-Flops & Latches';

export interface IcPinDef {
  pin: number; // Physical pin number (1-based)
  label: string; // Exact signal label (e.g. '/1G', 'S1', 'VCC', 'GND')
  direction: PinDirection;
  activeLow?: boolean;
  clockEdge?: 'RISING' | 'FALLING';
  description?: string;
}

export interface TruthTableData {
  headers: string[];
  rows: string[][];
  notes?: string[];
  isSequential?: boolean;
}

export interface IcDefinition {
  partNumber: string; // e.g. '74LS153', '7400'
  name: string; // e.g. 'Dual 4-to-1 Multiplexer'
  category: IcCategory;
  packageType: '14-pin DIP' | '16-pin DIP';
  pinCount: 14 | 16;
  vccPin: number;
  gndPin: number;
  isSequential: boolean;
  verified: boolean;
  datasheetRef: string;
  description: string;
  pins: IcPinDef[]; // Ordered 1..pinCount
  truthTable: TruthTableData;
}

export type SocketId = 'U1' | 'U2' | 'U3' | 'U4';

export interface SocketState {
  id: SocketId;
  icPartNumber: string | null;
}

export type TerminalId =
  // Power rails (4 tie-points each)
  | 'VCC_1' | 'VCC_2' | 'VCC_3' | 'VCC_4'
  | 'GND_1' | 'GND_2' | 'GND_3' | 'GND_4'
  // Clock & Pulse generator terminals
  | 'CLK_OUT' | 'CLK_INV' | 'PULSE_OUT' | 'PULSE_INV'
  // 12 Logic Input Switches
  | 'SW0' | 'SW1' | 'SW2' | 'SW3' | 'SW4' | 'SW5'
  | 'SW6' | 'SW7' | 'SW8' | 'SW9' | 'SW10' | 'SW11'
  // 2x 4-bit BCD Switches
  | 'BCDA_0' | 'BCDA_1' | 'BCDA_2' | 'BCDA_3'
  | 'BCDB_0' | 'BCDB_1' | 'BCDB_2' | 'BCDB_3'
  // 12 Logic Output LEDs
  | 'LED0' | 'LED1' | 'LED2' | 'LED3' | 'LED4' | 'LED5'
  | 'LED6' | 'LED7' | 'LED8' | 'LED9' | 'LED10' | 'LED11'
  // 2-Digit BCD / Hex Monitor Displays (Ones: MON_A..D, Tens: TENS_A..D)
  | 'MON_A' | 'MON_B' | 'MON_C' | 'MON_D'
  | 'TENS_A' | 'TENS_B' | 'TENS_C' | 'TENS_D';

export interface NodeRef {
  kind: 'TERMINAL' | 'IC_PIN';
  terminalId?: TerminalId;
  socketId?: SocketId;
  pin?: number;
}

export interface Wire {
  id: string;
  from: NodeRef;
  to: NodeRef;
  color: string;
}

export type WireColorOption = {
  name: string;
  hex: string;
};

export interface IcInternalState {
  // Per-socket internal flip-flop / counter / latch memory
  bits: Record<string, '0' | '1'>;
  // Last sampled input levels for edge detection
  prevInputs: Record<number, LogicLevel>;
}

export interface DiagnosticMessage {
  id: string;
  severity: 'error' | 'warning' | 'info';
  source: string;
  message: string;
}

export interface ElectricalNet {
  id: string;
  nodes: string[]; // serialized node keys
  state: LogicLevel;
  drivers: string[]; // human-readable driver labels
}

export interface SimulationSnapshot {
  nodeStates: Record<string, LogicLevel>;
  nets: ElectricalNet[];
  diagnostics: DiagnosticMessage[];
  poweredSockets: Record<SocketId, boolean>;
  hasShortCircuit: boolean;
}

export interface TimingSample {
  tick: number;
  timeMs: number;
  label: string;
  channels: Record<string, LogicLevel>;
}

export interface CircuitFile {
  version: 1;
  name: string;
  savedAt: string;
  sockets: Record<SocketId, string | null>;
  wires: Wire[];
  switches: Record<string, '0' | '1'>;
  bcdA: number;
  bcdB: number;
}

export interface ExperimentConnection {
  from: NodeRef;
  to: NodeRef;
  color: string;
  instruction: string;
}

export interface ExperimentDef {
  id: string;
  number: number;
  title: string;
  category: string;
  aim: string;
  apparatus: string[];
  requiredIcs: { socket: SocketId; partNumber: string }[];
  instructions: string[];
  connections: ExperimentConnection[];
  truthTable: TruthTableData;
  expectedResults: string;
  conclusion: string;
}
