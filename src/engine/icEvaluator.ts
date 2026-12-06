import { IcInternalState, LogicLevel } from '../types/trainer';

export function createInitialIcState(partNumber: string): IcInternalState {
  const bits: Record<string, '0' | '1'> = {};
  switch (partNumber) {
    case '7474':
    case '7473':
    case '7476':
    case '74107':
      bits.q1 = '0';
      bits.q1n = '1';
      bits.q2 = '0';
      bits.q2n = '1';
      break;
    case '7475':
      bits.q1 = '0';
      bits.q2 = '0';
      bits.q3 = '0';
      bits.q4 = '0';
      break;
    case '7490':
    case '7492':
    case '7493':
      bits.qa = '0';
      bits.qb = '0';
      bits.qc = '0';
      bits.qd = '0';
      break;
    case '74160':
    case '74161':
    case '74163':
    case '74191':
    case '74193':
    case '74194':
      bits.qa = '0';
      bits.qb = '0';
      bits.qc = '0';
      bits.qd = '0';
      break;
  }
  return { bits, prevInputs: {} };
}

function isKnown(v: LogicLevel | undefined): v is '0' | '1' {
  return v === '0' || v === '1';
}

function bit(v: LogicLevel | undefined): '0' | '1' | 'X' {
  if (v === '0' || v === '1') return v;
  return 'X';
}

function inv(v: LogicLevel | undefined): LogicLevel {
  if (v === '0') return '1';
  if (v === '1') return '0';
  return 'X';
}

function andGate(inputs: (LogicLevel | undefined)[]): LogicLevel {
  if (inputs.some((v) => v === '0')) return '0';
  if (inputs.every((v) => v === '1')) return '1';
  return 'X';
}

function nandGate(inputs: (LogicLevel | undefined)[]): LogicLevel {
  if (inputs.some((v) => v === '0')) return '1';
  if (inputs.every((v) => v === '1')) return '0';
  return 'X';
}

function orGate(inputs: (LogicLevel | undefined)[]): LogicLevel {
  if (inputs.some((v) => v === '1')) return '1';
  if (inputs.every((v) => v === '0')) return '0';
  return 'X';
}

function norGate(inputs: (LogicLevel | undefined)[]): LogicLevel {
  if (inputs.some((v) => v === '1')) return '0';
  if (inputs.every((v) => v === '0')) return '1';
  return 'X';
}

function xor2(a: LogicLevel | undefined, b: LogicLevel | undefined): LogicLevel {
  if (!isKnown(a) || !isKnown(b)) return 'X';
  return a !== b ? '1' : '0';
}

function isRising(prev: LogicLevel | undefined, curr: LogicLevel | undefined): boolean {
  return prev === '0' && curr === '1';
}

function isFalling(prev: LogicLevel | undefined, curr: LogicLevel | undefined): boolean {
  return prev === '1' && curr === '0';
}

function get4BitVal(bits: Record<string, '0' | '1'>): number {
  return (
    (bits.qd === '1' ? 8 : 0) +
    (bits.qc === '1' ? 4 : 0) +
    (bits.qb === '1' ? 2 : 0) +
    (bits.qa === '1' ? 1 : 0)
  );
}

function set4BitVal(bits: Record<string, '0' | '1'>, val: number): void {
  const v = ((val % 16) + 16) % 16;
  bits.qa = (v & 1) !== 0 ? '1' : '0';
  bits.qb = (v & 2) !== 0 ? '1' : '0';
  bits.qc = (v & 4) !== 0 ? '1' : '0';
  bits.qd = (v & 8) !== 0 ? '1' : '0';
}

export interface IcEvalResult {
  outputs: Record<number, LogicLevel>;
  nextState: IcInternalState;
  warnings: string[];
}

export function evaluateIc(
  partNumber: string,
  inputs: Record<number, LogicLevel>,
  state: IcInternalState,
  allowSequentialEdges: boolean
): IcEvalResult {
  const out: Record<number, LogicLevel> = {};
  const bits: Record<string, '0' | '1'> = { ...state.bits };
  const prev = state.prevInputs;
  const warnings: string[] = [];

  const pin = (n: number): LogicLevel => inputs[n] ?? 'Z';

  switch (partNumber) {
    // ==================== BASIC GATES ====================
    case '7400': {
      out[3] = nandGate([pin(1), pin(2)]);
      out[6] = nandGate([pin(4), pin(5)]);
      out[8] = nandGate([pin(10), pin(9)]);
      out[11] = nandGate([pin(13), pin(12)]);
      break;
    }
    case '7408': {
      out[3] = andGate([pin(1), pin(2)]);
      out[6] = andGate([pin(4), pin(5)]);
      out[8] = andGate([pin(10), pin(9)]);
      out[11] = andGate([pin(13), pin(12)]);
      break;
    }
    case '7432': {
      out[3] = orGate([pin(1), pin(2)]);
      out[6] = orGate([pin(4), pin(5)]);
      out[8] = orGate([pin(10), pin(9)]);
      out[11] = orGate([pin(13), pin(12)]);
      break;
    }
    case '7486': {
      out[3] = xor2(pin(1), pin(2));
      out[6] = xor2(pin(4), pin(5));
      out[8] = xor2(pin(10), pin(9));
      out[11] = xor2(pin(13), pin(12));
      break;
    }
    case '7402': {
      out[1] = norGate([pin(2), pin(3)]);
      out[4] = norGate([pin(5), pin(6)]);
      out[10] = norGate([pin(8), pin(9)]);
      out[13] = norGate([pin(11), pin(12)]);
      break;
    }
    case '7404': {
      out[2] = inv(pin(1));
      out[4] = inv(pin(3));
      out[6] = inv(pin(5));
      out[8] = inv(pin(9));
      out[10] = inv(pin(11));
      out[12] = inv(pin(13));
      break;
    }
    case '7410': {
      out[12] = nandGate([pin(1), pin(2), pin(13)]);
      out[6] = nandGate([pin(3), pin(4), pin(5)]);
      out[8] = nandGate([pin(9), pin(10), pin(11)]);
      break;
    }
    case '7420': {
      out[6] = nandGate([pin(1), pin(2), pin(4), pin(5)]);
      out[8] = nandGate([pin(9), pin(10), pin(12), pin(13)]);
      break;
    }
    case '7421': {
      out[6] = andGate([pin(1), pin(2), pin(4), pin(5)]);
      out[8] = andGate([pin(9), pin(10), pin(12), pin(13)]);
      break;
    }
    case '7427': {
      out[12] = norGate([pin(1), pin(2), pin(13)]);
      out[6] = norGate([pin(3), pin(4), pin(5)]);
      out[8] = norGate([pin(9), pin(10), pin(11)]);
      break;
    }
    case '7430': {
      out[8] = nandGate([pin(1), pin(2), pin(3), pin(4), pin(5), pin(6), pin(11), pin(12)]);
      break;
    }

    // ==================== MUX & DECODERS ====================
    case '74LS153': {
      const s1 = pin(2);
      const s0 = pin(14);
      const evalMux = (gPin: number, dPins: [number, number, number, number]): LogicLevel => {
        const g = pin(gPin);
        if (g === '1') return '0'; // Disabled -> LOW
        if (g !== '0') return 'X';
        if (!isKnown(s1) || !isKnown(s0)) return 'X';
        const idx = (s1 === '1' ? 2 : 0) + (s0 === '1' ? 1 : 0);
        return bit(pin(dPins[idx]));
      };
      // 1Y = Pin 7, inputs 1D0..1D3 = pins 6,5,4,3
      out[7] = evalMux(1, [6, 5, 4, 3]);
      // 2Y = Pin 9, inputs 2D0..2D3 = pins 10,11,12,13
      out[9] = evalMux(15, [10, 11, 12, 13]);
      break;
    }

    case '74LS138': {
      const e1 = pin(4);
      const e2 = pin(5);
      const e3 = pin(6);
      const yPins = [15, 14, 13, 12, 11, 10, 9, 7]; // /Y0 .. /Y7
      if (e1 === '1' || e2 === '1' || e3 === '0') {
        for (const yp of yPins) out[yp] = '1';
      } else if (e1 === '0' && e2 === '0' && e3 === '1') {
        const a0 = pin(1);
        const a1 = pin(2);
        const a2 = pin(3);
        if (isKnown(a0) && isKnown(a1) && isKnown(a2)) {
          const idx = (a2 === '1' ? 4 : 0) + (a1 === '1' ? 2 : 0) + (a0 === '1' ? 1 : 0);
          yPins.forEach((yp, i) => {
            out[yp] = i === idx ? '0' : '1';
          });
        } else {
          for (const yp of yPins) out[yp] = 'X';
        }
      } else {
        for (const yp of yPins) out[yp] = 'X';
      }
      break;
    }

    case '74139': {
      const evalDec = (gPin: number, aPin: number, bPin: number, yPins: [number, number, number, number]) => {
        const g = pin(gPin);
        if (g === '1') {
          yPins.forEach((yp) => (out[yp] = '1'));
          return;
        }
        if (g !== '0') {
          yPins.forEach((yp) => (out[yp] = 'X'));
          return;
        }
        const a = pin(aPin);
        const b = pin(bPin);
        if (!isKnown(a) || !isKnown(b)) {
          yPins.forEach((yp) => (out[yp] = 'X'));
          return;
        }
        const idx = (b === '1' ? 2 : 0) + (a === '1' ? 1 : 0);
        yPins.forEach((yp, i) => (out[yp] = i === idx ? '0' : '1'));
      };
      evalDec(1, 2, 3, [4, 5, 6, 7]);
      evalDec(15, 14, 13, [12, 11, 10, 9]);
      break;
    }

    case '74147': {
      // Priority 9 down to 1: pins 10(/9), 5(/8), 4(/7), 3(/6), 2(/5), 1(/4), 13(/3), 12(/2), 11(/1)
      const priorityList: { pin: number; code: number }[] = [
        { pin: 10, code: 9 },
        { pin: 5, code: 8 },
        { pin: 4, code: 7 },
        { pin: 3, code: 6 },
        { pin: 2, code: 5 },
        { pin: 1, code: 4 },
        { pin: 13, code: 3 },
        { pin: 12, code: 2 },
        { pin: 11, code: 1 },
      ];
      let matched: number | null = null;
      let unknownBeforeMatch = false;
      for (const item of priorityList) {
        const v = pin(item.pin);
        if (v === '0') {
          matched = item.code;
          break;
        }
        if (v !== '1') {
          unknownBeforeMatch = true;
        }
      }
      if (unknownBeforeMatch && matched === null) {
        out[9] = 'X';
        out[7] = 'X';
        out[6] = 'X';
        out[14] = 'X';
      } else {
        const val = matched ?? 0;
        out[9] = (val & 1) !== 0 ? '0' : '1'; // /A
        out[7] = (val & 2) !== 0 ? '0' : '1'; // /B
        out[6] = (val & 4) !== 0 ? '0' : '1'; // /C
        out[14] = (val & 8) !== 0 ? '0' : '1'; // /D
      }
      break;
    }

    case '74148': {
      const ei = pin(5);
      if (ei === '1') {
        out[6] = '1';
        out[7] = '1';
        out[9] = '1';
        out[14] = '1';
        out[15] = '1';
      } else if (ei !== '0') {
        out[6] = 'X';
        out[7] = 'X';
        out[9] = 'X';
        out[14] = 'X';
        out[15] = 'X';
      } else {
        const priorityList: { pin: number; code: number }[] = [
          { pin: 4, code: 7 },
          { pin: 3, code: 6 },
          { pin: 2, code: 5 },
          { pin: 1, code: 4 },
          { pin: 13, code: 3 },
          { pin: 12, code: 2 },
          { pin: 11, code: 1 },
          { pin: 10, code: 0 },
        ];
        let matched: number | null = null;
        let hasUnknown = false;
        for (const item of priorityList) {
          const v = pin(item.pin);
          if (v === '0') {
            matched = item.code;
            break;
          }
          if (v !== '1') hasUnknown = true;
        }
        if (matched !== null) {
          out[9] = (matched & 1) !== 0 ? '0' : '1'; // /A0
          out[7] = (matched & 2) !== 0 ? '0' : '1'; // /A1
          out[6] = (matched & 4) !== 0 ? '0' : '1'; // /A2
          out[14] = '0'; // /GS
          out[15] = '1'; // /EO
        } else if (hasUnknown) {
          out[6] = 'X';
          out[7] = 'X';
          out[9] = 'X';
          out[14] = 'X';
          out[15] = 'X';
        } else {
          out[6] = '1';
          out[7] = '1';
          out[9] = '1';
          out[14] = '1';
          out[15] = '0'; // /EO = 0 when enabled & all inputs HIGH
        }
      }
      break;
    }

    case '74151': {
      const g = pin(7);
      if (g === '1') {
        out[5] = '0';
        out[6] = '1';
      } else if (g !== '0') {
        out[5] = 'X';
        out[6] = 'X';
      } else {
        const c = pin(9);
        const b = pin(10);
        const a = pin(11);
        if (!isKnown(c) || !isKnown(b) || !isKnown(a)) {
          out[5] = 'X';
          out[6] = 'X';
        } else {
          const idx = (c === '1' ? 4 : 0) + (b === '1' ? 2 : 0) + (a === '1' ? 1 : 0);
          const dPins = [4, 3, 2, 1, 15, 14, 13, 12];
          const y = bit(pin(dPins[idx]));
          out[5] = y;
          out[6] = inv(y);
        }
      }
      break;
    }

    case '74157': {
      const g = pin(15);
      const sel = pin(1); // /A/B
      const pairs: [number, number, number][] = [
        [2, 3, 4],
        [5, 6, 7],
        [11, 10, 9],
        [14, 13, 12],
      ];
      for (const [aPin, bPin, yPin] of pairs) {
        if (g === '1') {
          out[yPin] = '0';
        } else if (g !== '0' || !isKnown(sel)) {
          out[yPin] = 'X';
        } else {
          out[yPin] = bit(sel === '0' ? pin(aPin) : pin(bPin));
        }
      }
      break;
    }

    // ==================== FLIP-FLOPS & LATCHES ====================
    case '7474': {
      const evalDff = (
        clrPin: number,
        dPin: number,
        clkPin: number,
        prePin: number,
        qKey: string,
        qnKey: string,
        qPin: number,
        qnPin: number
      ) => {
        const clr = pin(clrPin);
        const pre = pin(prePin);
        const clk = pin(clkPin);
        const d = pin(dPin);

        if (pre === '0' && clr === '1') {
          bits[qKey] = '1';
          bits[qnKey] = '0';
        } else if (pre === '1' && clr === '0') {
          bits[qKey] = '0';
          bits[qnKey] = '1';
        } else if (pre === '0' && clr === '0') {
          bits[qKey] = '1';
          bits[qnKey] = '1';
          warnings.push('7474: Both /PRE and /CLR are LOW (invalid/unstable condition: Q and /Q both HIGH).');
        } else if (pre === '1' && clr === '1') {
          if (allowSequentialEdges && isRising(prev[clkPin], clk)) {
            if (isKnown(d)) {
              bits[qKey] = d;
              bits[qnKey] = d === '1' ? '0' : '1';
            } else {
              warnings.push(`7474: Clock rising edge detected on pin ${clkPin}, but D input (pin ${dPin}) is not valid logic.`);
            }
          }
        }
        out[qPin] = bits[qKey] ?? '0';
        out[qnPin] = bits[qnKey] ?? '1';
      };

      evalDff(1, 2, 3, 4, 'q1', 'q1n', 5, 6);
      evalDff(13, 12, 11, 10, 'q2', 'q2n', 9, 8);
      break;
    }

    case '7473': {
      const evalJk = (
        clkPin: number,
        clrPin: number,
        jPin: number,
        kPin: number,
        qKey: string,
        qnKey: string,
        qPin: number,
        qnPin: number
      ) => {
        const clr = pin(clrPin);
        const clk = pin(clkPin);
        const j = pin(jPin);
        const k = pin(kPin);

        if (clr === '0') {
          bits[qKey] = '0';
          bits[qnKey] = '1';
        } else if (clr === '1') {
          if (allowSequentialEdges && isFalling(prev[clkPin], clk)) {
            if (isKnown(j) && isKnown(k)) {
              if (j === '0' && k === '1') {
                bits[qKey] = '0';
                bits[qnKey] = '1';
              } else if (j === '1' && k === '0') {
                bits[qKey] = '1';
                bits[qnKey] = '0';
              } else if (j === '1' && k === '1') {
                const nextQ = bits[qKey] === '1' ? '0' : '1';
                bits[qKey] = nextQ;
                bits[qnKey] = nextQ === '1' ? '0' : '1';
              }
            }
          }
        }
        out[qPin] = bits[qKey] ?? '0';
        out[qnPin] = bits[qnKey] ?? '1';
      };

      evalJk(1, 2, 14, 3, 'q1', 'q1n', 12, 13);
      evalJk(5, 6, 7, 10, 'q2', 'q2n', 9, 8);
      break;
    }

    case '74107': {
      const evalJk = (
        clkPin: number,
        clrPin: number,
        jPin: number,
        kPin: number,
        qKey: string,
        qnKey: string,
        qPin: number,
        qnPin: number
      ) => {
        const clr = pin(clrPin);
        const clk = pin(clkPin);
        const j = pin(jPin);
        const k = pin(kPin);

        if (clr === '0') {
          bits[qKey] = '0';
          bits[qnKey] = '1';
        } else if (clr === '1') {
          if (allowSequentialEdges && isFalling(prev[clkPin], clk)) {
            if (isKnown(j) && isKnown(k)) {
              if (j === '0' && k === '1') {
                bits[qKey] = '0';
                bits[qnKey] = '1';
              } else if (j === '1' && k === '0') {
                bits[qKey] = '1';
                bits[qnKey] = '0';
              } else if (j === '1' && k === '1') {
                const nextQ = bits[qKey] === '1' ? '0' : '1';
                bits[qKey] = nextQ;
                bits[qnKey] = nextQ === '1' ? '0' : '1';
              }
            }
          }
        }
        out[qPin] = bits[qKey] ?? '0';
        out[qnPin] = bits[qnKey] ?? '1';
      };

      evalJk(12, 13, 1, 4, 'q1', 'q1n', 3, 2);
      evalJk(9, 10, 8, 11, 'q2', 'q2n', 5, 6);
      break;
    }

    case '7476': {
      const evalJkPre = (
        clkPin: number,
        prePin: number,
        clrPin: number,
        jPin: number,
        kPin: number,
        qKey: string,
        qnKey: string,
        qPin: number,
        qnPin: number
      ) => {
        const pre = pin(prePin);
        const clr = pin(clrPin);
        const clk = pin(clkPin);
        const j = pin(jPin);
        const k = pin(kPin);

        if (pre === '0' && clr === '1') {
          bits[qKey] = '1';
          bits[qnKey] = '0';
        } else if (pre === '1' && clr === '0') {
          bits[qKey] = '0';
          bits[qnKey] = '1';
        } else if (pre === '0' && clr === '0') {
          bits[qKey] = '1';
          bits[qnKey] = '1';
          warnings.push('7476: Both /PRE and /CLR are LOW (Q and /Q forced HIGH).');
        } else if (pre === '1' && clr === '1') {
          if (allowSequentialEdges && isFalling(prev[clkPin], clk)) {
            if (isKnown(j) && isKnown(k)) {
              if (j === '0' && k === '1') {
                bits[qKey] = '0';
                bits[qnKey] = '1';
              } else if (j === '1' && k === '0') {
                bits[qKey] = '1';
                bits[qnKey] = '0';
              } else if (j === '1' && k === '1') {
                const nextQ = bits[qKey] === '1' ? '0' : '1';
                bits[qKey] = nextQ;
                bits[qnKey] = nextQ === '1' ? '0' : '1';
              }
            }
          }
        }
        out[qPin] = bits[qKey] ?? '0';
        out[qnPin] = bits[qnKey] ?? '1';
      };

      evalJkPre(1, 2, 3, 4, 16, 'q1', 'q1n', 15, 14);
      evalJkPre(6, 7, 8, 9, 12, 'q2', 'q2n', 11, 10);
      break;
    }

    case '7475': {
      // Level-sensitive transparent latches
      const e12 = pin(13);
      const e34 = pin(4);
      if (e12 === '1') {
        if (isKnown(pin(2))) bits.q1 = pin(2) as '0' | '1';
        if (isKnown(pin(3))) bits.q2 = pin(3) as '0' | '1';
      }
      if (e34 === '1') {
        if (isKnown(pin(6))) bits.q3 = pin(6) as '0' | '1';
        if (isKnown(pin(7))) bits.q4 = pin(7) as '0' | '1';
      }
      out[16] = bits.q1 ?? '0';
      out[1] = out[16] === '1' ? '0' : '1';
      out[15] = bits.q2 ?? '0';
      out[14] = out[15] === '1' ? '0' : '1';
      out[10] = bits.q3 ?? '0';
      out[11] = out[10] === '1' ? '0' : '1';
      out[9] = bits.q4 ?? '0';
      out[8] = out[9] === '1' ? '0' : '1';
      break;
    }

    // ==================== COUNTERS ====================
    case '7490': {
      const r01 = pin(2);
      const r02 = pin(3);
      const r91 = pin(6);
      const r92 = pin(7);
      const cka = pin(14);
      const ckb = pin(1);

      if (r91 === '1' && r92 === '1') {
        set4BitVal(bits, 9);
      } else if (r01 === '1' && r02 === '1') {
        set4BitVal(bits, 0);
      } else if (allowSequentialEdges) {
        if (isFalling(prev[14], cka)) {
          bits.qa = bits.qa === '1' ? '0' : '1';
        }
        if (isFalling(prev[1], ckb)) {
          const mod5 = (bits.qd === '1' ? 4 : 0) + (bits.qc === '1' ? 2 : 0) + (bits.qb === '1' ? 1 : 0);
          const nextMod5 = (mod5 + 1) % 5;
          bits.qb = (nextMod5 & 1) !== 0 ? '1' : '0';
          bits.qc = (nextMod5 & 2) !== 0 ? '1' : '0';
          bits.qd = (nextMod5 & 4) !== 0 ? '1' : '0';
        }
      }
      out[12] = bits.qa ?? '0';
      out[9] = bits.qb ?? '0';
      out[8] = bits.qc ?? '0';
      out[11] = bits.qd ?? '0';
      break;
    }

    case '7492': {
      const r01 = pin(6);
      const r02 = pin(7);
      const cka = pin(14);
      const ckb = pin(1);

      if (r01 === '1' && r02 === '1') {
        set4BitVal(bits, 0);
      } else if (allowSequentialEdges) {
        if (isFalling(prev[14], cka)) {
          bits.qa = bits.qa === '1' ? '0' : '1';
        }
        if (isFalling(prev[1], ckb)) {
          // Mod-6 sequence on (QD, QC, QB): 0,1,2,4,5,6 -> 0
          const cur = (bits.qd === '1' ? 4 : 0) + (bits.qc === '1' ? 2 : 0) + (bits.qb === '1' ? 1 : 0);
          const seq = [0, 1, 2, 4, 5, 6];
          const idx = seq.indexOf(cur);
          const next = seq[(idx === -1 ? 0 : idx + 1) % seq.length];
          bits.qb = (next & 1) !== 0 ? '1' : '0';
          bits.qc = (next & 2) !== 0 ? '1' : '0';
          bits.qd = (next & 4) !== 0 ? '1' : '0';
        }
      }
      out[12] = bits.qa ?? '0';
      out[11] = bits.qb ?? '0';
      out[9] = bits.qc ?? '0';
      out[8] = bits.qd ?? '0';
      break;
    }

    case '7493': {
      const r01 = pin(2);
      const r02 = pin(3);
      const cka = pin(14);
      const ckb = pin(1);

      if (r01 === '1' && r02 === '1') {
        set4BitVal(bits, 0);
      } else if (allowSequentialEdges) {
        if (isFalling(prev[14], cka)) {
          bits.qa = bits.qa === '1' ? '0' : '1';
        }
        if (isFalling(prev[1], ckb)) {
          const mod8 = (bits.qd === '1' ? 4 : 0) + (bits.qc === '1' ? 2 : 0) + (bits.qb === '1' ? 1 : 0);
          const next = (mod8 + 1) % 8;
          bits.qb = (next & 1) !== 0 ? '1' : '0';
          bits.qc = (next & 2) !== 0 ? '1' : '0';
          bits.qd = (next & 4) !== 0 ? '1' : '0';
        }
      }
      out[12] = bits.qa ?? '0';
      out[9] = bits.qb ?? '0';
      out[8] = bits.qc ?? '0';
      out[11] = bits.qd ?? '0';
      break;
    }

    case '74160':
    case '74161':
    case '74163': {
      const clr = pin(1);
      const clk = pin(2);
      const load = pin(9);
      const enp = pin(7);
      const ent = pin(10);
      const isSyncClr = partNumber === '74163';
      const isDecade = partNumber === '74160';

      if (!isSyncClr && clr === '0') {
        set4BitVal(bits, 0);
      } else if (allowSequentialEdges && isRising(prev[2], clk)) {
        if (isSyncClr && clr === '0') {
          set4BitVal(bits, 0);
        } else if (load === '0') {
          const a = pin(3), b = pin(4), c = pin(5), d = pin(6);
          if (isKnown(a)) bits.qa = a;
          if (isKnown(b)) bits.qb = b;
          if (isKnown(c)) bits.qc = c;
          if (isKnown(d)) bits.qd = d;
        } else if (enp === '1' && ent === '1') {
          const cur = get4BitVal(bits);
          const next = isDecade ? (cur >= 9 ? 0 : cur + 1) : (cur + 1) % 16;
          set4BitVal(bits, next);
        }
      }
      const val = get4BitVal(bits);
      out[14] = bits.qa ?? '0';
      out[13] = bits.qb ?? '0';
      out[12] = bits.qc ?? '0';
      out[11] = bits.qd ?? '0';
      const terminalCount = isDecade ? val === 9 : val === 15;
      out[15] = terminalCount && ent === '1' ? '1' : '0';
      break;
    }

    case '74191': {
      const pl = pin(11); // /PL Async Parallel Load
      const ce = pin(4);  // /CE Count Enable
      const ud = pin(5);  // /U/D: 0 = Up, 1 = Down
      const cp = pin(14); // CP Clock Pulse

      if (pl === '0') {
        const p0 = pin(15), p1 = pin(1), p2 = pin(10), p3 = pin(9);
        if (isKnown(p0)) bits.qa = p0;
        if (isKnown(p1)) bits.qb = p1;
        if (isKnown(p2)) bits.qc = p2;
        if (isKnown(p3)) bits.qd = p3;
      } else if (pl === '1' && ce === '0' && allowSequentialEdges && isRising(prev[14], cp)) {
        const cur = get4BitVal(bits);
        if (ud === '0') {
          set4BitVal(bits, (cur + 1) % 16);
        } else if (ud === '1') {
          set4BitVal(bits, (cur + 15) % 16);
        }
      }
      const val = get4BitVal(bits);
      out[3] = bits.qa ?? '0'; // O0
      out[2] = bits.qb ?? '0'; // O1
      out[6] = bits.qc ?? '0'; // O2
      out[7] = bits.qd ?? '0'; // O3
      const tc: LogicLevel =
        ud === '0'
          ? val === 15
            ? '1'
            : '0'
          : ud === '1'
          ? val === 0
            ? '1'
            : '0'
          : val === 0 || val === 15
          ? 'X'
          : '0';
      out[12] = tc; // TC
      out[13] = nandGate([tc, inv(ce), inv(cp)]); // /RC: LOW when TC=1, /CE=0, CP=0
      break;
    }

    case '74193': {
      const clr = pin(14); // Active HIGH
      const load = pin(11); // Active LOW
      const up = pin(5);
      const down = pin(4);

      if (clr === '1') {
        set4BitVal(bits, 0);
      } else if (load === '0') {
        const a = pin(15), b = pin(1), c = pin(10), d = pin(9);
        if (isKnown(a)) bits.qa = a;
        if (isKnown(b)) bits.qb = b;
        if (isKnown(c)) bits.qc = c;
        if (isKnown(d)) bits.qd = d;
      } else if (allowSequentialEdges) {
        const cur = get4BitVal(bits);
        if (isRising(prev[5], up) && down === '1') {
          set4BitVal(bits, (cur + 1) % 16);
        } else if (isRising(prev[4], down) && up === '1') {
          set4BitVal(bits, (cur + 15) % 16);
        }
      }
      const val = get4BitVal(bits);
      out[3] = bits.qa ?? '0';
      out[2] = bits.qb ?? '0';
      out[6] = bits.qc ?? '0';
      out[7] = bits.qd ?? '0';
      out[12] = val === 15 && up === '0' ? '0' : '1'; // /CO
      out[13] = val === 0 && down === '0' ? '0' : '1'; // /BO
      break;
    }

    case '74194': {
      const clr = pin(1); // Active LOW
      const r = pin(2);   // Shift Right Serial Input
      const l = pin(7);   // Shift Left Serial Input
      const s0 = pin(9);
      const s1 = pin(10);
      const clk = pin(11);

      if (clr === '0') {
        set4BitVal(bits, 0);
      } else if (clr === '1' && allowSequentialEdges && isRising(prev[11], clk)) {
        const oldA = bits.qa ?? '0';
        const oldB = bits.qb ?? '0';
        const oldC = bits.qc ?? '0';
        const oldD = bits.qd ?? '0';

        if (s1 === '0' && s0 === '1') {
          // Shift Right: R -> QA -> QB -> QC -> QD
          if (isKnown(r)) bits.qa = r;
          bits.qb = oldA;
          bits.qc = oldB;
          bits.qd = oldC;
        } else if (s1 === '1' && s0 === '0') {
          // Shift Left: L -> QD -> QC -> QB -> QA
          if (isKnown(l)) bits.qd = l;
          bits.qc = oldD;
          bits.qb = oldC;
          bits.qa = oldB;
        } else if (s1 === '1' && s0 === '1') {
          // Parallel Load: A,B,C,D -> QA,QB,QC,QD
          const a = pin(3), b = pin(4), c = pin(5), d = pin(6);
          if (isKnown(a)) bits.qa = a;
          if (isKnown(b)) bits.qb = b;
          if (isKnown(c)) bits.qc = c;
          if (isKnown(d)) bits.qd = d;
        }
        // s1 === '0' && s0 === '0' -> Hold
      }

      out[15] = bits.qa ?? '0';
      out[14] = bits.qb ?? '0';
      out[13] = bits.qc ?? '0';
      out[12] = bits.qd ?? '0';
      break;
    }
  }

  return {
    outputs: out,
    nextState: {
      bits,
      prevInputs: allowSequentialEdges ? { ...inputs } : state.prevInputs,
    },
    warnings,
  };
}
