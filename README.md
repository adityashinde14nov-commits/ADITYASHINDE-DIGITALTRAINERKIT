# Digital IC Simulator – MI-222T Virtual Digital IC Trainer Kit

A free, open-source **Digital IC Simulator** and **Virtual Digital IC Trainer Kit** inspired by the physical **Micro Logics MI-222T** laboratory instrument. Built with React, TypeScript, Vite, and Tailwind CSS, it runs a real pin-level digital logic simulation engine in the browser using 32 verified **74xx / 74LSxx** physical DIP pinouts—ideal for digital electronics students, engineering labs, and hobbyists.

![Full Adder circuit with 7486, 7408, and 7432 ICs wired on the MI-222T Digital IC Simulator](public/screenshots/01_full_adder_3ics.png)

![BCD Decade Counter 7490 running with live LEDs and 2-digit Tens/Ones display](public/screenshots/02_decade_counter_display.png)

---

## Key Features

- **Realistic Instrument Front Panel**
  - **4 × 16-Pin DIP ZIF Sockets (`U1`–`U4`)**: Supports both 14-pin and 16-pin DIP packages with upright physical pin numbers, active-LOW overbar labels, Pin-1 notch & dot markers, and live `PWR OK` / `NO PWR` status.
  - **12 Logic Input Switches (`SW0`–`SW11`)**: Interactive toggle switches switching between Logic `0` (LOW) and Logic `1` (HIGH).
  - **12 Logic Output LEDs (`L0`–`L11`)**: Displays `H (1)`, `L (0)`, `FLT (Z)` (floating), `UNK (X)` (unknown), and `ERR (!)` (electrical conflict).
  - **2 × 4-Bit BCD Thumbwheel Inputs (`BCD A`, `BCD B`)** and **2-Digit Counter Displays (`TENS`: `TENS_D`–`TENS_A`, `ONES`: `MON_D`–`MON_A`)**.
  - **DC Power Supply**: Mains `ON/OFF` switch with 4 `+5V VCC` and 4 `0V GND` tie-point terminals.
  - **Clock & Mono-Pulse Generator**: Adjustable frequency (`0.2 Hz – 10 Hz`), `Start`/`Stop` clock, debounced `Single Pulse` (`0 → 1 → 0`), and `CLK`, `/CLK`, `PULSE`, `/PLS` terminals.
- **Real Electrical Wiring & Netlist Engine**
  - Click-to-connect patch cords with **orthogonal channel bus routing** (`Channels` / `Curved` toggle), `VCC/GND` visibility modes (`Show` / `Dim` / `Hide`), branching / multi-point nets, 7 wire colors, net highlighting on hover, and Undo/Redo history.
  - 5-state logic solver (`0`, `1`, `Z`, `X`, `CONFLICT`) that detects missing `VCC`/`GND`, floating TTL inputs (never silently treated as LOW), bus contention, and short circuits.
  - Delta-cycle sequential edge propagation supporting rising-edge, falling-edge, asynchronous clear/preset, synchronous load/clear, bidirectional shift registers (`74194`), and ripple counters.
- **Laboratory Tools**
  - **Live Timing Analyzer**: Multi-channel SVG logic waveform viewer with rising (`↑`) and falling (`↓`) edge markers.
  - **Verified IC Datasheets**: Interactive DIP package diagram, pin table, and truth/state-transition table for every IC.
  - **13 Guided Practical Experiments**: Full lab sheets with Aim, Apparatus, live wiring verification checklist, Truth Table, and one-click loading.
  - **Circuit Storage**: Save/load circuits in `localStorage` and export/import `.json` circuit files.

| Timing Analyzer | IC Datasheet (`74194`) | Practical Lab Checklist |
|---|---|---|
| ![Live Timing Analyzer waveforms](public/screenshots/03_timing_analyzer.png) | ![74194 pinout and truth table](public/screenshots/04_ic_datasheet_74194.png) | ![Guided lab checklist](public/screenshots/05_practical_lab.png) |

---

## Supported ICs (32 Verified 74xx / 74LSxx ICs)

| Category | Supported Part Numbers |
|---|---|
| **Logic Gates** | `7400` (Quad NAND), `7402` (Quad NOR), `7404` (Hex Inverter), `7408` (Quad AND), `7410` (Triple 3-NAND), `7420` (Dual 4-NAND), `7421` (Dual 4-AND), `7427` (Triple 3-NOR), `7430` (8-NAND), `7432` (Quad OR), `7486` (Quad XOR) |
| **Multiplexers & Decoders** | `74LS138` (3-to-8 Decoder), `74139` (Dual 2-to-4 Decoder), `74147` (10-to-4 Priority Encoder), `74148` (8-to-3 Priority Encoder), `74151` (8-to-1 MUX), `74LS153` (Dual 4-to-1 MUX), `74157` (Quad 2-to-1 MUX) |
| **Counters** | `7490` (Decade BCD), `7492` (Divide-by-12), `7493` (4-Bit Binary), `74160` (Sync Decade), `74161` (Sync Binary Async CLR), `74163` (Sync Binary Sync CLR), `74191` (Sync Up/Down), `74193` (Dual-Clock Up/Down) |
| **Shift Registers** | `74194` (4-Bit Bidirectional Universal Shift Register) |
| **Flip-Flops & Latches** | `7473` (Dual J-K w/ Clear), `7474` (Dual D w/ Preset & Clear), `7475` (4-Bit D Latch), `7476` (Dual J-K w/ Preset & Clear), `74107` (Dual J-K w/ Clear) |

---

## Included Practical Experiments

1. Verification of AND, OR & NOT Gates (`7408`, `7432`, `7404`)
2. NAND Gate Verification (`7400`)
3. NOR Gate Verification (`7402`)
4. XOR Gate Verification (`7486`)
5. Universal Gate Implementation (`7400` as NOT & AND)
6. Half Adder Circuit (`7486` + `7408`)
7. Full Adder Circuit (`7486` + `7408` + `7432`)
8. 4-to-1 Multiplexer Verification (`74LS153`)
9. 1-to-8 Demultiplexer (`74LS138`)
10. 3-to-8 Line Decoder (`74LS138`)
11. 8-to-3 Priority Encoder (`74148`)
12. D & J-K Flip-Flop Experiments (`7474` & `7476`)
13. BCD Decade Counter Experiment (`7490`)

---

## Getting Started (Local Development)

### Prerequisites
- Node.js 18+ and npm

### Installation & Commands

```bash
# 1. Install dependencies
npm install

# 2. Run development server (http://localhost:3000)
npm run dev

# 3. Verify all 32 ICs, simulation engine & 13 experiments
npx tsx src/engine/verifyICs.ts

# 4. Type-check and build production bundle (outputs to dist/)
npm run lint
npm run build
```

---

## Project Structure

```text
├── index.html                  # HTML entry point & fonts
├── metadata.json               # App metadata
├── package.json                # Scripts & dependencies
├── USER_MANUAL.md              # Step-by-step laboratory user manual
└── src/
    ├── App.tsx                 # Main workspace, clock/pulse loop & state
    ├── index.css               # Tailwind CSS & instrument surface styles
    ├── types/trainer.ts        # Core TypeScript interfaces
    ├── data/
    │   ├── icDatabase.ts       # Verified physical pinouts & truth tables
    │   └── experiments.ts      # 13 structured laboratory experiments
    ├── engine/
    │   ├── icEvaluator.ts      # Combinational & sequential IC logic
    │   ├── simulator.ts        # Netlist Union-Find & 5-state solver
    │   └── verifyICs.ts        # Automated verification test suite
    └── components/
        ├── TrainerPanel.tsx    # Front panel, I/O & SVG patch-cord layer
        ├── IcSocketView.tsx    # 16-pin ZIF socket & DIP package view
        ├── ComponentLibrary.tsx# Searchable IC library sidebar
        ├── DiagnosticsPanel.tsx# Fault, conflict & floating input alerts
        ├── TimingDiagram.tsx   # Multi-channel SVG logic analyzer
        ├── DatasheetView.tsx   # Pinout diagrams & truth tables
        ├── ExperimentsView.tsx # Guided lab sheets & netlist checker
        └── CircuitStorageModal.tsx # LocalStorage save/load & JSON I/O
```

---

## Browser Compatibility

Tested for modern desktop browsers including **Google Chrome** and **Safari** on macOS.
