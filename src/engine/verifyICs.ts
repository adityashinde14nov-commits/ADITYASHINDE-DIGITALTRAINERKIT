import assert from 'node:assert/strict';
import { IC_DATABASE } from '../data/icDatabase';
import { EXPERIMENTS } from '../data/experiments';
import { createInitialIcState } from './icEvaluator';
import { runSimulationStep, TrainerInputsState } from './simulator';
import { IcInternalState, SocketId, Wire } from '../types/trainer';

function baseInputs(overrides?: Partial<TrainerInputsState>): TrainerInputsState {
  return {
    powerOn: true,
    clockLevel: '0',
    pulseLevel: '0',
    switches: {
      SW0: '0', SW1: '0', SW2: '0', SW3: '0',
      SW4: '0', SW5: '0', SW6: '0', SW7: '0',
      SW8: '0', SW9: '0', SW10: '0', SW11: '0',
    },
    bcdA: 0,
    bcdB: 0,
    ...overrides,
  };
}

function emptySockets(): Record<SocketId, string | null> {
  return { U1: null, U2: null, U3: null, U4: null };
}

function emptyStates(): Record<SocketId, IcInternalState> {
  return {
    U1: createInitialIcState(''),
    U2: createInitialIcState(''),
    U3: createInitialIcState(''),
    U4: createInitialIcState(''),
  };
}

function wirePower(socket: SocketId, vccPin: number, gndPin: number): Wire[] {
  return [
    {
      id: `${socket}-vcc`,
      from: { kind: 'TERMINAL', terminalId: 'VCC_1' },
      to: { kind: 'IC_PIN', socketId: socket, pin: vccPin },
      color: '#ef4444',
    },
    {
      id: `${socket}-gnd`,
      from: { kind: 'TERMINAL', terminalId: 'GND_1' },
      to: { kind: 'IC_PIN', socketId: socket, pin: gndPin },
      color: '#1e293b',
    },
  ];
}

// 1. Verify database integrity for all 32 ICs
const partNumbers = Object.keys(IC_DATABASE);
assert.equal(partNumbers.length, 32, 'Expected 32 ICs in database');
for (const part of partNumbers) {
  const def = IC_DATABASE[part];
  assert.equal(def.pins.length, def.pinCount, `${part} pin count mismatch`);
  def.pins.forEach((p, i) => assert.equal(p.pin, i + 1, `${part} pin ordering mismatch`));
  assert.equal(def.pins[def.vccPin - 1].direction, 'POWER', `${part} VCC pin mismatch`);
  assert.equal(def.pins[def.gndPin - 1].direction, 'GND', `${part} GND pin mismatch`);
}

// 2. Verify 74LS153 exact pinout and logic
{
  const def = IC_DATABASE['74LS153'];
  const expected = ['/1G', 'S1', '1D3', '1D2', '1D1', '1D0', '1Y', 'GND', '2Y', '2D0', '2D1', '2D2', '2D3', 'S0', '/2G', 'VCC'];
  expected.forEach((lbl, idx) => assert.equal(def.pins[idx].label, lbl, `74LS153 pin ${idx + 1} mismatch`));

  const sockets = { ...emptySockets(), U1: '74LS153' };
  const wires: Wire[] = [
    ...wirePower('U1', 16, 8),
    { id: 'w1', from: { kind: 'TERMINAL', terminalId: 'SW0' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    { id: 'w2', from: { kind: 'TERMINAL', terminalId: 'SW1' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 2 }, color: '#000' },
    { id: 'w3', from: { kind: 'TERMINAL', terminalId: 'SW2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 14 }, color: '#000' },
    { id: 'w4', from: { kind: 'TERMINAL', terminalId: 'SW3' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 6 }, color: '#000' },
    { id: 'w5', from: { kind: 'TERMINAL', terminalId: 'SW4' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 5 }, color: '#000' },
    { id: 'w6', from: { kind: 'TERMINAL', terminalId: 'SW5' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 4 }, color: '#000' },
    { id: 'w7', from: { kind: 'TERMINAL', terminalId: 'SW6' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 3 }, color: '#000' },
    { id: 'w8', from: { kind: 'IC_PIN', socketId: 'U1', pin: 7 }, to: { kind: 'TERMINAL', terminalId: 'LED0' }, color: '#000' },
  ];
  const res = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({ switches: { SW0: '0', SW1: '1', SW2: '0', SW3: '0', SW4: '0', SW5: '1', SW6: '0', SW7: '0' } }),
    icStates: emptyStates(),
  });
  assert.equal(res.snapshot.nodeStates['T:LED0'], '1');
}

// 3. Verify 74LS138 exact pinout and logic
{
  const def = IC_DATABASE['74LS138'];
  const expected = ['A0', 'A1', 'A2', '/E1', '/E2', 'E3', '/Y7', 'GND', '/Y6', '/Y5', '/Y4', '/Y3', '/Y2', '/Y1', '/Y0', 'VCC'];
  expected.forEach((lbl, idx) => assert.equal(def.pins[idx].label, lbl, `74LS138 pin ${idx + 1} mismatch`));
}

// 4. Verify 7474 D Flip-Flop rising edge + /PRE + /CLR
{
  const sockets = { ...emptySockets(), U1: '7474' };
  const wires: Wire[] = [
    ...wirePower('U1', 14, 7),
    { id: 'clr', from: { kind: 'TERMINAL', terminalId: 'SW0' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    { id: 'd', from: { kind: 'TERMINAL', terminalId: 'SW1' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 2 }, color: '#000' },
    { id: 'clk', from: { kind: 'TERMINAL', terminalId: 'PULSE_OUT' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 3 }, color: '#000' },
    { id: 'pre', from: { kind: 'TERMINAL', terminalId: 'SW2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 4 }, color: '#000' },
  ];
  let icStates = { ...emptyStates(), U1: createInitialIcState('7474') };
  // Initial pulse=0, /CLR=1, /PRE=1, D=1
  let step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({ pulseLevel: '0', switches: { SW0: '1', SW1: '1', SW2: '1', SW3: '0', SW4: '0', SW5: '0', SW6: '0', SW7: '0' } }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(step.snapshot.nodeStates['IC:U1:5'], '0', '7474 Q should remain 0 before rising edge');

  // Rising edge on pulse
  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({ pulseLevel: '1', switches: { SW0: '1', SW1: '1', SW2: '1', SW3: '0', SW4: '0', SW5: '0', SW6: '0', SW7: '0' } }),
    icStates,
  });
  assert.equal(step.snapshot.nodeStates['IC:U1:5'], '1', '7474 Q should latch D=1 on rising edge');
  assert.equal(step.snapshot.nodeStates['IC:U1:6'], '0', '7474 /Q should be 0');
}

// 5. Verify 7490 ripple decade counter
{
  const sockets = { ...emptySockets(), U1: '7490' };
  const wires: Wire[] = [
    ...wirePower('U1', 5, 10),
    { id: 'r1', from: { kind: 'TERMINAL', terminalId: 'GND_2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 2 }, color: '#000' },
    { id: 'r2', from: { kind: 'TERMINAL', terminalId: 'GND_2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 3 }, color: '#000' },
    { id: 'r3', from: { kind: 'TERMINAL', terminalId: 'GND_2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 6 }, color: '#000' },
    { id: 'r4', from: { kind: 'TERMINAL', terminalId: 'GND_2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 7 }, color: '#000' },
    { id: 'rip', from: { kind: 'IC_PIN', socketId: 'U1', pin: 12 }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    { id: 'clk', from: { kind: 'TERMINAL', terminalId: 'CLK_OUT' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 14 }, color: '#000' },
  ];
  let icStates = { ...emptyStates(), U1: createInitialIcState('7490') };
  const counts: number[] = [];
  for (let i = 0; i < 10; i++) {
    let step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1' }), icStates });
    icStates = step.nextIcStates;
    step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0' }), icStates });
    icStates = step.nextIcStates;
    const ns = step.snapshot.nodeStates;
    counts.push(
      (ns['IC:U1:11'] === '1' ? 8 : 0) +
        (ns['IC:U1:8'] === '1' ? 4 : 0) +
        (ns['IC:U1:9'] === '1' ? 2 : 0) +
        (ns['IC:U1:12'] === '1' ? 1 : 0)
    );
  }
  assert.deepEqual(counts, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
}

// 6. Verify all 13 experiments have valid ICs, valid pin ranges, and zero short circuits when loaded
assert.equal(EXPERIMENTS.length, 13, 'Expected 13 experiments');
for (const exp of EXPERIMENTS) {
  const sockets = emptySockets();
  for (const req of exp.requiredIcs) {
    assert.ok(IC_DATABASE[req.partNumber], `Experiment ${exp.number} unknown IC ${req.partNumber}`);
    sockets[req.socket] = req.partNumber;
  }
  const wires: Wire[] = exp.connections.map((c, idx) => ({
    id: `test-${exp.id}-${idx}`,
    from: c.from,
    to: c.to,
    color: c.color,
  }));
  const res = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      switches: { SW0: '1', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '1', SW6: '0', SW7: '0' },
    }),
    icStates: makeStatesFor(sockets),
  });
  assert.equal(res.snapshot.hasShortCircuit, false, `Experiment ${exp.number} had unexpected short circuit`);
}

// 7. Verify 12 inputs (SW0..SW11) and 12 outputs (LED0..LED11)
{
  const res = runSimulationStep({
    sockets: emptySockets(),
    wires: [
      { id: 'sw11-led11', from: { kind: 'TERMINAL', terminalId: 'SW11' }, to: { kind: 'TERMINAL', terminalId: 'LED11' }, color: '#000' },
      { id: 'sw8-led8', from: { kind: 'TERMINAL', terminalId: 'SW8' }, to: { kind: 'TERMINAL', terminalId: 'LED8' }, color: '#000' },
    ],
    inputs: baseInputs({
      switches: {
        SW0: '0', SW1: '0', SW2: '0', SW3: '0',
        SW4: '0', SW5: '0', SW6: '0', SW7: '0',
        SW8: '1', SW9: '0', SW10: '0', SW11: '1',
      },
    }),
    icStates: emptyStates(),
  });
  assert.equal(res.snapshot.nodeStates['T:LED11'], '1');
  assert.equal(res.snapshot.nodeStates['T:LED8'], '1');
}

// 8. Verify 2-digit cascaded 7490 Mod counter driving Ones (MON_A..D) and Tens (TENS_A..D)
{
  const sockets = { ...emptySockets(), U1: '7490', U2: '7490' };
  const wires: Wire[] = [
    ...wirePower('U1', 5, 10),
    ...wirePower('U2', 5, 10),
    // Tie resets low on U1 & U2
    ...[2, 3, 6, 7].map((p, i) => ({ id: `u1r${i}`, from: { kind: 'TERMINAL' as const, terminalId: 'GND_2' as const }, to: { kind: 'IC_PIN' as const, socketId: 'U1' as const, pin: p }, color: '#000' })),
    ...[2, 3, 6, 7].map((p, i) => ({ id: `u2r${i}`, from: { kind: 'TERMINAL' as const, terminalId: 'GND_2' as const }, to: { kind: 'IC_PIN' as const, socketId: 'U2' as const, pin: p }, color: '#000' })),
    // U1 (Ones): CLK -> CKA(14), QA(12) -> CKB(1)
    { id: 'clk', from: { kind: 'TERMINAL', terminalId: 'CLK_OUT' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 14 }, color: '#000' },
    { id: 'u1rip', from: { kind: 'IC_PIN', socketId: 'U1', pin: 12 }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    // Cascade U1 QD(11) -> U2 CKA(14), U2 QA(12) -> U2 CKB(1)
    { id: 'cas', from: { kind: 'IC_PIN', socketId: 'U1', pin: 11 }, to: { kind: 'IC_PIN', socketId: 'U2', pin: 14 }, color: '#000' },
    { id: 'u2rip', from: { kind: 'IC_PIN', socketId: 'U2', pin: 12 }, to: { kind: 'IC_PIN', socketId: 'U2', pin: 1 }, color: '#000' },
    // Wire U1 -> Ones (MON_A..D) and U2 -> Tens (TENS_A..D)
    { id: 'o0', from: { kind: 'IC_PIN', socketId: 'U1', pin: 12 }, to: { kind: 'TERMINAL', terminalId: 'MON_A' }, color: '#000' },
    { id: 'o1', from: { kind: 'IC_PIN', socketId: 'U1', pin: 9 }, to: { kind: 'TERMINAL', terminalId: 'MON_B' }, color: '#000' },
    { id: 'o2', from: { kind: 'IC_PIN', socketId: 'U1', pin: 8 }, to: { kind: 'TERMINAL', terminalId: 'MON_C' }, color: '#000' },
    { id: 'o3', from: { kind: 'IC_PIN', socketId: 'U1', pin: 11 }, to: { kind: 'TERMINAL', terminalId: 'MON_D' }, color: '#000' },
    { id: 't0', from: { kind: 'IC_PIN', socketId: 'U2', pin: 12 }, to: { kind: 'TERMINAL', terminalId: 'TENS_A' }, color: '#000' },
    { id: 't1', from: { kind: 'IC_PIN', socketId: 'U2', pin: 9 }, to: { kind: 'TERMINAL', terminalId: 'TENS_B' }, color: '#000' },
    { id: 't2', from: { kind: 'IC_PIN', socketId: 'U2', pin: 8 }, to: { kind: 'TERMINAL', terminalId: 'TENS_C' }, color: '#000' },
    { id: 't3', from: { kind: 'IC_PIN', socketId: 'U2', pin: 11 }, to: { kind: 'TERMINAL', terminalId: 'TENS_D' }, color: '#000' },
  ];
  let icStates = { ...emptyStates(), U1: createInitialIcState('7490'), U2: createInitialIcState('7490') };
  let lastSnap: Record<string, string> = {};
  for (let i = 0; i < 12; i++) {
    let step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1' }), icStates });
    icStates = step.nextIcStates;
    step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0' }), icStates });
    icStates = step.nextIcStates;
    lastSnap = step.snapshot.nodeStates;
  }
  const ones =
    (lastSnap['T:MON_D'] === '1' ? 8 : 0) +
    (lastSnap['T:MON_C'] === '1' ? 4 : 0) +
    (lastSnap['T:MON_B'] === '1' ? 2 : 0) +
    (lastSnap['T:MON_A'] === '1' ? 1 : 0);
  const tens =
    (lastSnap['T:TENS_D'] === '1' ? 8 : 0) +
    (lastSnap['T:TENS_C'] === '1' ? 4 : 0) +
    (lastSnap['T:TENS_B'] === '1' ? 2 : 0) +
    (lastSnap['T:TENS_A'] === '1' ? 1 : 0);
  assert.equal(tens, 1, 'Tens digit should be 1 after 12 pulses');
  assert.equal(ones, 2, 'Ones digit should be 2 after 12 pulses');
}

// 9. Verify 74191 Sync Up/Down Counter (Async /PL, /U/D, /CE, TC, /RC)
{
  const def = IC_DATABASE['74191'];
  const expected = ['P1', 'O1', 'O0', '/CE', '/U/D', 'O2', 'O3', 'GND', 'P3', 'P2', '/PL', 'TC', '/RC', 'CP', 'P0', 'VCC'];
  expected.forEach((lbl, idx) => assert.equal(def.pins[idx].label, lbl, `74191 pin ${idx + 1} mismatch`));

  const sockets = { ...emptySockets(), U1: '74191' };
  const wires: Wire[] = [
    ...wirePower('U1', 16, 8),
    { id: 'w-p0', from: { kind: 'TERMINAL', terminalId: 'SW0' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 15 }, color: '#000' },
    { id: 'w-p1', from: { kind: 'TERMINAL', terminalId: 'SW1' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    { id: 'w-p2', from: { kind: 'TERMINAL', terminalId: 'SW2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 10 }, color: '#000' },
    { id: 'w-p3', from: { kind: 'TERMINAL', terminalId: 'SW3' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 9 }, color: '#000' },
    { id: 'w-pl', from: { kind: 'TERMINAL', terminalId: 'SW4' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 11 }, color: '#000' },
    { id: 'w-ce', from: { kind: 'TERMINAL', terminalId: 'SW5' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 4 }, color: '#000' },
    { id: 'w-ud', from: { kind: 'TERMINAL', terminalId: 'SW6' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 5 }, color: '#000' },
    { id: 'w-cp', from: { kind: 'TERMINAL', terminalId: 'CLK_OUT' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 14 }, color: '#000' },
  ];
  const readVal = (ns: Record<string, string>) =>
    (ns['IC:U1:7'] === '1' ? 8 : 0) +
    (ns['IC:U1:6'] === '1' ? 4 : 0) +
    (ns['IC:U1:2'] === '1' ? 2 : 0) +
    (ns['IC:U1:3'] === '1' ? 1 : 0);

  let icStates = { ...emptyStates(), U1: createInitialIcState('74191') };
  // Async Load 14 (1110b: P3=1, P2=1, P1=1, P0=0), /U/D=0 (Up), /CE=0, /PL=0
  let step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '0',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '0', SW5: '0', SW6: '0' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(readVal(step.snapshot.nodeStates), 14, '74191 should async load 14');

  // Release /PL=1, clock up -> 15; TC=1, /RC=1 while CP=1, then /RC=0 when CP=0
  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '1',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '0', SW6: '0' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(readVal(step.snapshot.nodeStates), 15, '74191 should count up 14 -> 15');
  assert.equal(step.snapshot.nodeStates['IC:U1:12'], '1', '74191 TC should be 1 at 15 counting up');
  assert.equal(step.snapshot.nodeStates['IC:U1:13'], '1', '74191 /RC should remain HIGH while CP=1');

  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '0',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '0', SW6: '0' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(step.snapshot.nodeStates['IC:U1:13'], '0', '74191 /RC should go LOW at TC=1, /CE=0, CP=0');

  // Wrap up 15 -> 0, then switch to Count Down (/U/D=1) -> 15
  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '1',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '0', SW6: '0' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(readVal(step.snapshot.nodeStates), 0, '74191 should wrap 15 -> 0');

  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '0',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '0', SW6: '1' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(step.snapshot.nodeStates['IC:U1:12'], '1', '74191 TC should be 1 at 0 counting down');

  step = runSimulationStep({
    sockets,
    wires,
    inputs: baseInputs({
      clockLevel: '1',
      switches: { SW0: '0', SW1: '1', SW2: '1', SW3: '1', SW4: '1', SW5: '0', SW6: '1' },
    }),
    icStates,
  });
  icStates = step.nextIcStates;
  assert.equal(readVal(step.snapshot.nodeStates), 15, '74191 should count down 0 -> 15');
}

// 10. Verify 74194 4-Bit Bidirectional Universal Shift Register exact pinout and all 5 modes
{
  const def = IC_DATABASE['74194'];
  const expected = ['/CLR', 'R', 'A', 'B', 'C', 'D', 'L', 'GND', 'S0', 'S1', 'CLK', 'QD', 'QC', 'QB', 'QA', 'VCC'];
  expected.forEach((lbl, idx) => assert.equal(def.pins[idx].label, lbl, `74194 pin ${idx + 1} mismatch`));

  const sockets = { ...emptySockets(), U1: '74194' };
  const wires: Wire[] = [
    ...wirePower('U1', 16, 8),
    { id: 'w-clr', from: { kind: 'TERMINAL', terminalId: 'SW0' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 1 }, color: '#000' },
    { id: 'w-r', from: { kind: 'TERMINAL', terminalId: 'SW1' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 2 }, color: '#000' },
    { id: 'w-l', from: { kind: 'TERMINAL', terminalId: 'SW2' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 7 }, color: '#000' },
    { id: 'w-s0', from: { kind: 'TERMINAL', terminalId: 'SW3' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 9 }, color: '#000' },
    { id: 'w-s1', from: { kind: 'TERMINAL', terminalId: 'SW4' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 10 }, color: '#000' },
    { id: 'w-a', from: { kind: 'TERMINAL', terminalId: 'SW5' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 3 }, color: '#000' },
    { id: 'w-b', from: { kind: 'TERMINAL', terminalId: 'SW6' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 4 }, color: '#000' },
    { id: 'w-c', from: { kind: 'TERMINAL', terminalId: 'SW7' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 5 }, color: '#000' },
    { id: 'w-d', from: { kind: 'TERMINAL', terminalId: 'SW8' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 6 }, color: '#000' },
    { id: 'w-clk', from: { kind: 'TERMINAL', terminalId: 'CLK_OUT' }, to: { kind: 'IC_PIN', socketId: 'U1', pin: 11 }, color: '#000' },
  ];
  const readQ = (ns: Record<string, string>) =>
    `${ns['IC:U1:15']}${ns['IC:U1:14']}${ns['IC:U1:13']}${ns['IC:U1:12']}`; // QAQBQCQD

  let icStates = { ...emptyStates(), U1: createInitialIcState('74194') };
  // Mode 1: Parallel Load (S1=1, S0=1) A,B,C,D = 1,0,1,0
  let sw: Record<string, '0' | '1'> = { SW0: '1', SW1: '0', SW2: '0', SW3: '1', SW4: '1', SW5: '1', SW6: '0', SW7: '1', SW8: '0' };
  let step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0', switches: sw }), icStates });
  icStates = step.nextIcStates;
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1', switches: sw }), icStates });
  icStates = step.nextIcStates;
  assert.equal(readQ(step.snapshot.nodeStates), '1010', '74194 Parallel Load QA..QD should be 1010');

  // Mode 2: Hold (S1=0, S0=0)
  sw = { ...sw, SW3: '0', SW4: '0', SW5: '0', SW6: '0', SW7: '0', SW8: '0' };
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0', switches: sw }), icStates });
  icStates = step.nextIcStates;
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1', switches: sw }), icStates });
  icStates = step.nextIcStates;
  assert.equal(readQ(step.snapshot.nodeStates), '1010', '74194 Hold mode should preserve 1010');

  // Mode 3: Shift Right (S1=0, S0=1) with R=1 -> R,QA,QB,QC = 1,1,0,1
  sw = { ...sw, SW1: '1', SW3: '1', SW4: '0' };
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0', switches: sw }), icStates });
  icStates = step.nextIcStates;
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1', switches: sw }), icStates });
  icStates = step.nextIcStates;
  assert.equal(readQ(step.snapshot.nodeStates), '1101', '74194 Shift Right with R=1 should yield 1101');

  // Mode 4: Shift Left (S1=1, S0=0) with L=0 -> QB,QC,QD,L = 1,0,1,0
  sw = { ...sw, SW2: '0', SW3: '0', SW4: '1' };
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '0', switches: sw }), icStates });
  icStates = step.nextIcStates;
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1', switches: sw }), icStates });
  icStates = step.nextIcStates;
  assert.equal(readQ(step.snapshot.nodeStates), '1010', '74194 Shift Left with L=0 should yield 1010');

  // Mode 5: Async Clear (/CLR=0)
  sw = { ...sw, SW0: '0' };
  step = runSimulationStep({ sockets, wires, inputs: baseInputs({ clockLevel: '1', switches: sw }), icStates });
  assert.equal(readQ(step.snapshot.nodeStates), '0000', '74194 Async Clear should immediately zero QA..QD');
}

function makeStatesFor(sockets: Record<SocketId, string | null>): Record<SocketId, IcInternalState> {
  return {
    U1: createInitialIcState(sockets.U1 ?? ''),
    U2: createInitialIcState(sockets.U2 ?? ''),
    U3: createInitialIcState(sockets.U3 ?? ''),
    U4: createInitialIcState(sockets.U4 ?? ''),
  };
}

console.log('ALL 32 ICs, SIMULATION ENGINE, AND 13 EXPERIMENTS VERIFIED');
