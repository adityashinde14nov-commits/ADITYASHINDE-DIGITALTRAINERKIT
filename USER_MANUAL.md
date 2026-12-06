# MI-222T Virtual Digital IC Trainer Kit — User Manual

Welcome to the **Virtual Digital IC Trainer Kit Simulator**. This manual explains how to operate the virtual instrument, wire digital circuits, verify IC behavior, run laboratory practicals, and troubleshoot common wiring errors.

---

## 1. Front Panel Overview

The **Trainer Bench** mimics a physical digital electronics trainer kit organized into three horizontal decks:

1. **Top Deck — Power, Supply Rails & Clock/Pulse Generator**
   - **DC Power Supply Switch (`ON` / `OFF`)**: Energizes the `+5V` rails, switches, clock generator, and inserted ICs. Turn `OFF` when inspecting unpowered behavior or before modifying power wiring if desired.
   - **`+5V` (`V1`–`V4`) & `GND` (`G1`–`G4`)**: Four red `+5V VCC` sockets and four black `0V GND` sockets.
   - **Clock & Pulse Generator**:
     - Frequency slider & presets (`0.2 Hz` to `10 Hz`)
     - `Start Clock` / `Stop Clock` button driving `CLK` and `/CLK`
     - `Single Pulse` button generating one debounced `0 → 1 → 0` pulse on `PULSE` (and `1 → 0 → 1` on `/PLS`)

2. **Middle Deck — Four 16-Pin ZIF IC Sockets (`U1`, `U2`, `U3`, `U4`)**
   - Each socket displays the **exact physical pin numbers** (`1`–`14` or `1`–`16`) and **signal labels** from the manufacturer datasheet.
   - Active-LOW signals (such as `/1G`, `/E1`, `/Y0`, `/CLR`, `/PRE`) are marked with an **overbar**.
   - The top U-notch and dot mark **Pin 1** orientation.
   - Each socket displays **`PWR OK`** when Mains Power is ON and both the IC's `VCC` and `GND` pins are properly connected, or **`NO PWR`** otherwise.

3. **Bottom Deck — Inputs & Output Indicators**
   - **12 Logic Output Indicators (`L0`–`L11`)**:
     - `H (1)` — Glowing red LED (Logic HIGH)
     - `L (0)` — Dark LED (Logic LOW)
     - `FLT (Z)` — Hollow dashed ring (Floating / unconnected)
     - `UNK (X)` — Amber LED (Unknown logic, e.g., powered IC with floating inputs)
     - `ERR (!)` — Highlighted fault ring (Electrical conflict / short circuit)
   - **BCD / Hex Display (`MON_D`, `MON_C`, `MON_B`, `MON_A`)**: 4-bit numeric readout (`0`–`F`) for testing counters and BCD circuits.
   - **BCD Thumbwheel Inputs (`BCD A`, `BCD B`)**: Increment/decrement `0`–`F` with 4 binary output terminals (`8-4-2-1`) per bank.
   - **12 Logic Input Switches (`SW0`–`SW11`)**: Click any toggle switch to flip its output terminal between `0` and `1`.

---

## 2. Inserting & Removing ICs

1. In the **IC Component Library** on the left, select your target socket (`U1`, `U2`, `U3`, or `U4`), or click **Insert IC** directly inside an empty socket.
2. Search by part number (e.g., `74LS153`, `74LS138`, `7400`, `7490`) or filter by category.
3. Click the **`+ U1`** button next to an IC to insert it into the selected socket.
4. To inspect an IC's datasheet before or after insertion, click the **book icon** next to the IC or in the socket header.
5. To remove an IC, click the **`×`** button in the socket header (this also removes wires connected to that socket).

---

## 3. Wiring Circuits (Patch Cords)

1. **Select Wire Color** (optional): Pick a wire color from the top toolbar (e.g., Red for `+5V`, Black for `GND`, Blue/Green for signals, Amber for outputs).
2. **Create a Wire**:
   - Click any IC pin tie-point or trainer terminal (`SW0`, `V1`, `G1`, `L0`, `CLK`, etc.).
   - Move your cursor to the destination pin or terminal and click again.
   - Press **`Esc`** or right-click at any time to cancel a wire in progress.
3. **Branching / Common Nets**:
   - Multiple wires can connect to the same pin or terminal (e.g., tying two inputs to `GND` or routing `SW0` to two gates). All connected points automatically share one electrical net.
4. **Select, Recolor & Delete Wires**:
   - Hover over any pin or wire to highlight the entire connected electrical net and inspect its live logic level in the status bar.
   - Click a wire to select it, then click **Delete Wire** (or press `Delete` / `Backspace`), or click a color swatch to recolor it.
5. **Quick Power Helper**:
   - Click **Wire VCC/GND** in the toolbar to automatically connect `+5V` and `0V GND` to the correct power pins of every inserted IC (including non-corner power ICs such as `7490`, `7473`, `7475`, and `7476`).

---

## 4. Operating Clock & Sequential ICs

- **Positive-Edge ICs** (e.g., `7474`, `74160`, `74161`, `74163`, `74191`, `74193`, `74194`) update on a `0 → 1` rising clock transition.
- **Negative-Edge ICs** (e.g., `7473`, `7476`, `74107`, `7490`, `7492`, `7493`) update on a `1 → 0` falling clock transition.
- **Single Pulse Button**: Clicking **Single Pulse** generates a `0 → 1 → 0` pulse (`150 ms` high), allowing you to step both rising-edge and falling-edge circuits reliably.
- **Ripple Counters (`7490`, `7492`, `7493`)**: For full 4-bit counting on a `7490`, connect Pin 12 (`QA`) to Pin 1 (`CKB`), feed `CLK` into Pin 14 (`CKA`), and tie unused reset pins (`R0(1)`, `R0(2)`, `R9(1)`, `R9(2)`) to `0V GND` (never leave them floating!).
- Use **Reset States** in the toolbar to clear internal flip-flop/counter states back to `0`.

---

## 5. Electrical Diagnostics Panel

Below the trainer panel, the **Electrical Diagnostics & Simulation Status** box continuously checks your circuit:

- **Missing VCC / GND**: Alerts you with the exact pin number (e.g., `Pin 16` or `Pin 5`) if an inserted IC is missing power or ground.
- **Floating Inputs**: Warns when a powered IC has unconnected input pins. Floating inputs are **never** assumed to be `0` (`LOW`) and will propagate `X` when they affect an output.
- **Short Circuits & Output Conflicts**: Flags `✖ Errors` immediately if `+5V` is wired to `0V GND`, if two switches/outputs drive opposite logic levels (`1` vs `0`) onto the same net, or if an IC output is shorted to a power rail.

---

## 6. Timing Analyzer & IC Datasheets

- **Timing Analyzer**: Records signal transitions for `CLK_OUT`, `PULSE_OUT`, `SW0`–`SW11`, and `LED0`–`LED11` in real time. Toggle channels on/off, hover samples to read exact states, or pause/clear capture.
- **IC Datasheets**: Switch to the **IC Datasheets** tab to inspect any of the 31 verified ICs—including its top-view DIP diagram, pin table, and truth/state-transition table.

---

## 7. Practical Lab Experiments

1. Open the **Practical Lab** tab in the top navigation bar.
2. Choose any of the **13 experiments** from the left list.
3. Review the **Aim**, **Apparatus**, **Pin Connection Checklist**, and **Truth Table**.
4. Choose either:
   - **Insert ICs (Build Yourself)**: Places the required ICs into the sockets so you can wire every pin manually while the checklist turns green automatically as each net is completed.
   - **Auto-Wire & Run on Trainer**: Places the ICs and wires the complete experiment onto the trainer bench so you can immediately toggle switches and observe outputs.

---

## 8. Saving, Loading & Exporting Circuits

Click **Save / Load** in the top-right header to:
- **Save Circuit**: Store the current IC placement, wires, and switch states in your browser (`localStorage`).
- **Load / Delete**: Restore or remove previously saved circuits.
- **New Blank Circuit**: Clear sockets and wires to start fresh.
- **Export JSON / Import JSON**: Download your circuit as a `.json` file to share or back up, and reload it later on any machine.
