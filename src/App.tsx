import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IC_DATABASE } from './data/icDatabase';
import { createInitialIcState } from './engine/icEvaluator';
import { nodeKey, runSimulationStep, SOCKET_IDS } from './engine/simulator';
import {
  CircuitFile,
  ExperimentDef,
  IcInternalState,
  NodeRef,
  SocketId,
  TerminalId,
  TimingSample,
  Wire,
} from './types/trainer';
import { ComponentLibrary } from './components/ComponentLibrary';
import { TrainerPanel, WIRE_COLORS } from './components/TrainerPanel';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { TimingDiagram } from './components/TimingDiagram';
import { DatasheetView } from './components/DatasheetView';
import { ExperimentsView } from './components/ExperimentsView';
import { CircuitStorageModal } from './components/CircuitStorageModal';

type ActiveTab = 'trainer' | 'experiments' | 'datasheets' | 'timing';

interface CircuitDesignState {
  sockets: Record<SocketId, string | null>;
  wires: Wire[];
}

const STORAGE_KEY = 'mi222t_saved_circuits_v1';

const DEFAULT_SWITCHES: Record<string, '0' | '1'> = {
  SW0: '0',
  SW1: '0',
  SW2: '0',
  SW3: '0',
  SW4: '0',
  SW5: '0',
  SW6: '0',
  SW7: '0',
  SW8: '0',
  SW9: '0',
  SW10: '0',
  SW11: '0',
};

function makeEmptyIcStates(sockets: Record<SocketId, string | null>): Record<SocketId, IcInternalState> {
  return {
    U1: createInitialIcState(sockets.U1 ?? ''),
    U2: createInitialIcState(sockets.U2 ?? ''),
    U3: createInitialIcState(sockets.U3 ?? ''),
    U4: createInitialIcState(sockets.U4 ?? ''),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('trainer');
  const [powerOn, setPowerOn] = useState<boolean>(true);
  const [clockRunning, setClockRunning] = useState<boolean>(false);
  const [clockFreqHz, setClockFreqHz] = useState<number>(1.0);
  const [clockLevel, setClockLevel] = useState<'0' | '1'>('0');
  const [pulseLevel, setPulseLevel] = useState<'0' | '1'>('0');

  const [switches, setSwitches] = useState<Record<string, '0' | '1'>>(DEFAULT_SWITCHES);
  const [bcdA, setBcdA] = useState<number>(0);
  const [bcdB, setBcdB] = useState<number>(0);

  // Undoable circuit design state (sockets + wires)
  const [design, setDesign] = useState<CircuitDesignState>({
    sockets: {
      U1: '74LS153',
      U2: '74LS138',
      U3: null,
      U4: null,
    },
    wires: [],
  });
  const [undoStack, setUndoStack] = useState<CircuitDesignState[]>([]);
  const [redoStack, setRedoStack] = useState<CircuitDesignState[]>([]);

  const [selectedSocketForInsert, setSelectedSocketForInsert] = useState<SocketId>('U1');
  const [activeWireColor, setActiveWireColor] = useState<string>(WIRE_COLORS[1].hex);
  const [datasheetPart, setDatasheetPart] = useState<string>('74LS153');

  // Sequential internal IC memory states
  const icStatesRef = useRef<Record<SocketId, IcInternalState>>(
    makeEmptyIcStates(design.sockets)
  );

  // Timing Diagram samples
  const [timingSamples, setTimingSamples] = useState<TimingSample[]>([]);
  const [timingRecording, setTimingRecording] = useState<boolean>(true);
  const tickCounterRef = useRef<number>(0);

  // Saved Circuits Modal
  const [storageModalOpen, setStorageModalOpen] = useState<boolean>(false);
  const [currentCircuitName, setCurrentCircuitName] = useState<string>('Untitled Circuit');
  const [savedCircuits, setSavedCircuits] = useState<CircuitFile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CircuitFile[]) : [];
    } catch {
      return [];
    }
  });

  const commitDesign = useCallback((next: CircuitDesignState) => {
    setDesign((prev) => {
      setUndoStack((u) => [...u.slice(-39), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setDesign((cur) => {
        setRedoStack((r) => [...r, cur]);
        return previous;
      });
      return u.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setDesign((cur) => {
        setUndoStack((u) => [...u, cur]);
        return next;
      });
      return r.slice(0, -1);
    });
  }, []);

  // Run simulation deterministically whenever inputs, sockets, or wires change
  const simResult = useMemo(() => {
    const res = runSimulationStep({
      sockets: design.sockets,
      wires: design.wires,
      inputs: {
        powerOn,
        clockLevel,
        pulseLevel,
        switches,
        bcdA,
        bcdB,
      },
      icStates: icStatesRef.current,
    });
    return res;
  }, [design, powerOn, clockLevel, pulseLevel, switches, bcdA, bcdB]);

  // Persist sequential state transitions & record timing waveform sample
  useEffect(() => {
    icStatesRef.current = simResult.nextIcStates;

    if (!timingRecording) return;
    tickCounterRef.current += 1;
    const ns = simResult.snapshot.nodeStates;
    const sample: TimingSample = {
      tick: tickCounterRef.current,
      timeMs: Date.now(),
      label: `T${tickCounterRef.current}`,
      channels: {
        CLK_OUT: ns['T:CLK_OUT'] ?? 'Z',
        PULSE_OUT: ns['T:PULSE_OUT'] ?? 'Z',
        SW0: ns['T:SW0'] ?? 'Z',
        SW1: ns['T:SW1'] ?? 'Z',
        SW2: ns['T:SW2'] ?? 'Z',
        SW3: ns['T:SW3'] ?? 'Z',
        SW4: ns['T:SW4'] ?? 'Z',
        SW5: ns['T:SW5'] ?? 'Z',
        SW6: ns['T:SW6'] ?? 'Z',
        SW7: ns['T:SW7'] ?? 'Z',
        SW8: ns['T:SW8'] ?? 'Z',
        SW9: ns['T:SW9'] ?? 'Z',
        SW10: ns['T:SW10'] ?? 'Z',
        SW11: ns['T:SW11'] ?? 'Z',
        LED0: ns['T:LED0'] ?? 'Z',
        LED1: ns['T:LED1'] ?? 'Z',
        LED2: ns['T:LED2'] ?? 'Z',
        LED3: ns['T:LED3'] ?? 'Z',
        LED4: ns['T:LED4'] ?? 'Z',
        LED5: ns['T:LED5'] ?? 'Z',
        LED6: ns['T:LED6'] ?? 'Z',
        LED7: ns['T:LED7'] ?? 'Z',
        LED8: ns['T:LED8'] ?? 'Z',
        LED9: ns['T:LED9'] ?? 'Z',
        LED10: ns['T:LED10'] ?? 'Z',
        LED11: ns['T:LED11'] ?? 'Z',
      },
    };
    setTimingSamples((prev) => [...prev.slice(-119), sample]);
  }, [simResult, timingRecording]);

  // Clock oscillator timer
  useEffect(() => {
    if (!powerOn || !clockRunning) return;
    const halfPeriodMs = Math.max(45, Math.round(500 / clockFreqHz));
    const timer = window.setInterval(() => {
      setClockLevel((c) => (c === '0' ? '1' : '0'));
    }, halfPeriodMs);
    return () => window.clearInterval(timer);
  }, [powerOn, clockRunning, clockFreqHz]);

  // Single mono-pulse timer ref
  const pulseTimerRef = useRef<number | null>(null);
  const handleTriggerPulse = useCallback(() => {
    if (!powerOn) return;
    if (pulseTimerRef.current) {
      window.clearTimeout(pulseTimerRef.current);
    }
    setPulseLevel('1');
    pulseTimerRef.current = window.setTimeout(() => {
      setPulseLevel('0');
      pulseTimerRef.current = null;
    }, 150);
  }, [powerOn]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const handleInsertIc = useCallback(
    (socketId: SocketId, partNumber: string) => {
      icStatesRef.current = {
        ...icStatesRef.current,
        [socketId]: createInitialIcState(partNumber),
      };
      // Remove any wires attached to pins that exceed the new IC's pin count
      const maxPins = IC_DATABASE[partNumber]?.pinCount ?? 16;
      const filteredWires = design.wires.filter((w) => {
        const check = (n: NodeRef) =>
          !(n.kind === 'IC_PIN' && n.socketId === socketId && (n.pin ?? 0) > maxPins);
        return check(w.from) && check(w.to);
      });
      commitDesign({
        sockets: { ...design.sockets, [socketId]: partNumber },
        wires: filteredWires,
      });
    },
    [design, commitDesign]
  );

  const handleRemoveIc = useCallback(
    (socketId: SocketId) => {
      icStatesRef.current = {
        ...icStatesRef.current,
        [socketId]: createInitialIcState(''),
      };
      const filteredWires = design.wires.filter(
        (w) =>
          !(w.from.kind === 'IC_PIN' && w.from.socketId === socketId) &&
          !(w.to.kind === 'IC_PIN' && w.to.socketId === socketId)
      );
      commitDesign({
        sockets: { ...design.sockets, [socketId]: null },
        wires: filteredWires,
      });
    },
    [design, commitDesign]
  );

  const handleAddWire = useCallback(
    (from: NodeRef, to: NodeRef) => {
      const ka = nodeKey(from);
      const kb = nodeKey(to);
      const duplicate = design.wires.some(
        (w) =>
          (nodeKey(w.from) === ka && nodeKey(w.to) === kb) ||
          (nodeKey(w.from) === kb && nodeKey(w.to) === ka)
      );
      if (duplicate) return;
      const newWire: Wire = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from,
        to,
        color: activeWireColor,
      };
      commitDesign({
        ...design,
        wires: [...design.wires, newWire],
      });
    },
    [design, activeWireColor, commitDesign]
  );

  const handleDeleteWire = useCallback(
    (wireId: string) => {
      commitDesign({
        ...design,
        wires: design.wires.filter((w) => w.id !== wireId),
      });
    },
    [design, commitDesign]
  );

  const handleRecolorWire = useCallback(
    (wireId: string, hex: string) => {
      commitDesign({
        ...design,
        wires: design.wires.map((w) => (w.id === wireId ? { ...w, color: hex } : w)),
      });
    },
    [design, commitDesign]
  );

  const handleAutoWirePower = useCallback(() => {
    const newWires = [...design.wires];
    const vccTerminals: TerminalId[] = ['VCC_1', 'VCC_2', 'VCC_3', 'VCC_4'];
    const gndTerminals: TerminalId[] = ['GND_1', 'GND_2', 'GND_3', 'GND_4'];

    SOCKET_IDS.forEach((sid, idx) => {
      const part = design.sockets[sid];
      if (!part) return;
      const def = IC_DATABASE[part];
      if (!def) return;

      const vccNode: NodeRef = { kind: 'IC_PIN', socketId: sid, pin: def.vccPin };
      const gndNode: NodeRef = { kind: 'IC_PIN', socketId: sid, pin: def.gndPin };
      const vccTerm: NodeRef = { kind: 'TERMINAL', terminalId: vccTerminals[idx] };
      const gndTerm: NodeRef = { kind: 'TERMINAL', terminalId: gndTerminals[idx] };

      const hasVcc = newWires.some(
        (w) => nodeKey(w.from) === nodeKey(vccNode) || nodeKey(w.to) === nodeKey(vccNode)
      );
      if (!hasVcc) {
        newWires.push({
          id: `pwr-vcc-${sid}-${Date.now()}`,
          from: vccTerm,
          to: vccNode,
          color: '#dc2626',
        });
      }

      const hasGnd = newWires.some(
        (w) => nodeKey(w.from) === nodeKey(gndNode) || nodeKey(w.to) === nodeKey(gndNode)
      );
      if (!hasGnd) {
        newWires.push({
          id: `pwr-gnd-${sid}-${Date.now()}`,
          from: gndTerm,
          to: gndNode,
          color: '#1e293b',
        });
      }
    });

    if (newWires.length !== design.wires.length) {
      commitDesign({ ...design, wires: newWires });
    }
  }, [design, commitDesign]);

  const handleResetSequential = useCallback(() => {
    icStatesRef.current = makeEmptyIcStates(design.sockets);
    setClockLevel('0');
    setPulseLevel('0');
    // Force a state refresh
    setSwitches((s) => ({ ...s }));
  }, [design.sockets]);

  const handleInsertExperimentIcs = useCallback(
    (exp: ExperimentDef) => {
      const nextSockets: Record<SocketId, string | null> = {
        U1: null,
        U2: null,
        U3: null,
        U4: null,
      };
      for (const req of exp.requiredIcs) {
        nextSockets[req.socket] = req.partNumber;
      }
      icStatesRef.current = makeEmptyIcStates(nextSockets);
      commitDesign({ sockets: nextSockets, wires: [] });
      setCurrentCircuitName(`Exp ${exp.number}: ${exp.title}`);
    },
    [commitDesign]
  );

  const handleLoadExperimentComplete = useCallback(
    (exp: ExperimentDef) => {
      const nextSockets: Record<SocketId, string | null> = {
        U1: null,
        U2: null,
        U3: null,
        U4: null,
      };
      for (const req of exp.requiredIcs) {
        nextSockets[req.socket] = req.partNumber;
      }
      const nextWires: Wire[] = exp.connections.map((c, idx) => ({
        id: `exp-${exp.id}-${idx}`,
        from: c.from,
        to: c.to,
        color: c.color,
      }));
      icStatesRef.current = makeEmptyIcStates(nextSockets);
      setPowerOn(true);
      // For encoder exp-11 (active-LOW inputs), start switches at 1 so lines are idle HIGH
      if (exp.id === 'exp-11-encoder') {
        setSwitches({
          ...DEFAULT_SWITCHES,
          SW0: '1',
          SW1: '1',
          SW2: '1',
          SW3: '1',
          SW4: '1',
          SW5: '1',
          SW6: '1',
          SW7: '1',
        });
      } else if (exp.id === 'exp-10-decoder') {
        setSwitches({
          ...DEFAULT_SWITCHES,
          SW5: '1',
        });
      } else if (exp.id === 'exp-12-flipflops') {
        setSwitches({
          ...DEFAULT_SWITCHES,
          SW0: '1',
          SW1: '1',
          SW2: '1',
          SW3: '1',
          SW4: '1',
        });
      } else {
        setSwitches(DEFAULT_SWITCHES);
      }
      commitDesign({ sockets: nextSockets, wires: nextWires });
      setCurrentCircuitName(`Exp ${exp.number}: ${exp.title}`);
    },
    [commitDesign]
  );

  const handleSaveCircuit = useCallback(
    (name: string) => {
      const file: CircuitFile = {
        version: 1,
        name,
        savedAt: new Date().toISOString(),
        sockets: design.sockets,
        wires: design.wires,
        switches,
        bcdA,
        bcdB,
      };
      setSavedCircuits((prev) => {
        const next = [file, ...prev.filter((c) => c.name !== name)];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      setCurrentCircuitName(name);
    },
    [design, switches, bcdA, bcdB]
  );

  const handleLoadCircuit = useCallback(
    (file: CircuitFile) => {
      icStatesRef.current = makeEmptyIcStates(file.sockets);
      commitDesign({ sockets: file.sockets, wires: file.wires });
      setSwitches(file.switches ?? DEFAULT_SWITCHES);
      setBcdA(file.bcdA ?? 0);
      setBcdB(file.bcdB ?? 0);
      setCurrentCircuitName(file.name);
    },
    [commitDesign]
  );

  const handleDeleteSaved = useCallback((name: string) => {
    setSavedCircuits((prev) => {
      const next = prev.filter((c) => c.name !== name);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleNewCircuit = useCallback(() => {
    const emptySockets: Record<SocketId, string | null> = {
      U1: null,
      U2: null,
      U3: null,
      U4: null,
    };
    icStatesRef.current = makeEmptyIcStates(emptySockets);
    commitDesign({ sockets: emptySockets, wires: [] });
    setSwitches(DEFAULT_SWITCHES);
    setBcdA(0);
    setBcdB(0);
    setClockRunning(false);
    setCurrentCircuitName('Untitled Circuit');
  }, [commitDesign]);

  const handleExportJson = useCallback(() => {
    const file: CircuitFile = {
      version: 1,
      name: currentCircuitName,
      savedAt: new Date().toISOString(),
      sockets: design.sockets,
      wires: design.wires,
      switches,
      bcdA,
      bcdB,
    };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentCircuitName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [currentCircuitName, design, switches, bcdA, bcdB]);

  const openDatasheet = useCallback((partNumber: string) => {
    setDatasheetPart(partNumber);
    setActiveTab('datasheets');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* Top Bar (3-zone contract) */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-8 sticky top-0 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('trainer');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          MI-222T Digital IC Trainer
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto">
          {(
            [
              { id: 'trainer', label: 'Trainer Bench' },
              { id: 'experiments', label: 'Practical Lab' },
              { id: 'datasheets', label: 'IC Datasheets' },
              { id: 'timing', label: 'Timing Analyzer' },
            ] as { id: ActiveTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-sky-600 text-slate-950 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setStorageModalOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Save / Load
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4">
        {activeTab === 'trainer' && (
          <div className="grid grid-cols-12 gap-4 items-start">
            {/* Left Component Library Dock */}
            <aside className="col-span-12 xl:col-span-3 xl:sticky xl:top-16 xl:h-[calc(100vh-5rem)]">
              <ComponentLibrary
                selectedSocket={selectedSocketForInsert}
                sockets={design.sockets}
                onSelectSocket={setSelectedSocketForInsert}
                onInsertIc={handleInsertIc}
                onOpenDatasheet={openDatasheet}
              />
            </aside>

            {/* Right Main Instrument Bench + Diagnostics + Live Timing */}
            <section className="col-span-12 xl:col-span-9 flex flex-col gap-4">
              <TrainerPanel
                powerOn={powerOn}
                onTogglePower={() => setPowerOn((p) => !p)}
                clockRunning={clockRunning}
                clockFreqHz={clockFreqHz}
                clockLevel={clockLevel}
                pulseLevel={pulseLevel}
                onToggleClock={() => setClockRunning((c) => !c)}
                onChangeClockFreq={setClockFreqHz}
                onTriggerPulse={handleTriggerPulse}
                sockets={design.sockets}
                selectedSocketForInsert={selectedSocketForInsert}
                onSelectSocketForInsert={setSelectedSocketForInsert}
                onRemoveIc={handleRemoveIc}
                onOpenDatasheet={openDatasheet}
                switches={switches}
                onToggleSwitch={(sw) =>
                  setSwitches((prev) => ({
                    ...prev,
                    [sw]: prev[sw] === '1' ? '0' : '1',
                  }))
                }
                bcdA={bcdA}
                bcdB={bcdB}
                onChangeBcdA={setBcdA}
                onChangeBcdB={setBcdB}
                wires={design.wires}
                activeWireColor={activeWireColor}
                onChangeWireColor={setActiveWireColor}
                onAddWire={handleAddWire}
                onDeleteWire={handleDeleteWire}
                onRecolorWire={handleRecolorWire}
                onClearWires={() => commitDesign({ ...design, wires: [] })}
                onAutoWirePower={handleAutoWirePower}
                onResetSequential={handleResetSequential}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                snapshot={simResult.snapshot}
              />

              <DiagnosticsPanel snapshot={simResult.snapshot} />

              <TimingDiagram
                samples={timingSamples}
                recording={timingRecording}
                onToggleRecording={() => setTimingRecording((r) => !r)}
                onClearSamples={() => setTimingSamples([])}
              />
            </section>
          </div>
        )}

        {activeTab === 'experiments' && (
          <ExperimentsView
            sockets={design.sockets}
            snapshot={simResult.snapshot}
            onInsertExperimentIcs={handleInsertExperimentIcs}
            onLoadExperimentComplete={handleLoadExperimentComplete}
            onGoToTrainer={() => setActiveTab('trainer')}
          />
        )}

        {activeTab === 'datasheets' && (
          <DatasheetView
            selectedPart={datasheetPart}
            onSelectPart={setDatasheetPart}
          />
        )}

        {activeTab === 'timing' && (
          <div className="flex flex-col gap-4">
            <TimingDiagram
              samples={timingSamples}
              recording={timingRecording}
              onToggleRecording={() => setTimingRecording((r) => !r)}
              onClearSamples={() => setTimingSamples([])}
            />
            <DiagnosticsPanel snapshot={simResult.snapshot} />
          </div>
        )}
      </main>

      <CircuitStorageModal
        open={storageModalOpen}
        onClose={() => setStorageModalOpen(false)}
        savedCircuits={savedCircuits}
        currentName={currentCircuitName}
        onSaveCircuit={handleSaveCircuit}
        onLoadCircuit={handleLoadCircuit}
        onDeleteSaved={handleDeleteSaved}
        onNewCircuit={handleNewCircuit}
        onExportJson={handleExportJson}
        onImportJson={handleLoadCircuit}
      />
    </div>
  );
}
