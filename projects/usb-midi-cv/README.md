# USB-MIDI CV Interface

This project is a Eurorack-format MIDI-to-CV interface built around a Teensy 4.1 and an MCP4728 quad 12-bit DAC. The firmware currently reads MIDI from the Teensy USB host port, converts note and controller data into control voltages, and drives four analog CV channels plus gate and trigger outputs.

## Current Status

- Firmware builds with PlatformIO for `teensy41`.
- Active MIDI source: USB host MIDI on the Teensy 4.1 second USB port.
- DIN MIDI input hardware is present on the PCB through a 6N138 optocoupler, but the current firmware does not read that input.
- KiCad schematic, PCB, and generated Gerbers are in this folder.
- Electrical review is still needed before treating this as fabrication-ready.

## Signal Flow

```text
USB MIDI controller
        |
        v
Teensy 4.1 USB host
        |
        v
MIDI parser and CV mapping firmware
        |
        v
MCP4728 quad DAC over I2C
        |
        v
TL072 output buffers and panel headers
        |
        v
Pitch, Velocity, Modulation, Band, Gate, Trigger
```

## Output Mapping

| Output | Source | Nominal range | Notes |
| --- | --- | --- | --- |
| Pitch | MIDI note | 0 V to 5 V | C2 to C7 maps to 0 V to 5 V, giving 1 V/oct across five octaves. |
| Velocity | Note-on velocity | 0 V to 5 V | Last active note priority. Drops to 0 V when no notes are held. |
| Modulation | MIDI CC1 | 0 V to 5 V | Mod wheel. |
| Band | MIDI CC7 | 0 V to 5 V before analog output stage | Intended as an auxiliary CV output. The PCB includes extra analog circuitry around this channel, so verify its final scaling. |
| Gate | Active-note state | Teensy GPIO level before buffer | High while at least one note is held. |
| Trigger | Note-on pulse | Teensy GPIO level before buffer | 1 ms pulse on each note-on. |

## Firmware Behavior

- MIDI note-on with velocity greater than zero starts or updates the active note stack.
- Note-on with velocity zero is treated as note-off.
- The synth is monophonic with last-note priority.
- Releasing the current note falls back to the previously held note if one exists.
- DAC writes update all four CV channels after every handled MIDI event.
- I2C starts at 3.4 MHz high-speed mode and falls back to 1 MHz, then 400 kHz, if the MCP4728 does not respond.

## Important Electrical Notes

These should be resolved before the next board order.

- The PCB has I2C pullups R5/R6 to `+5V`. Teensy 4.1 GPIO is 3.3 V logic and is not 5 V tolerant. Use 3.3 V pullups or add proper level shifting if the DAC remains on 5 V.
- The pitch CV uses the MCP4728 VDD reference in firmware. If VDD is USB-derived, pitch tracking will depend on USB/5 V stability. A precision reference or calibration strategy is recommended.
- Gate and trigger are generated from Teensy GPIO. Confirm whether the buffered output level is high enough for the target Eurorack modules.
- The schematic uses audio-jack symbols while the PCB uses 2.54 mm pin headers for the panel connections. That is fine for a panel-wiring design, but the documentation and BOM should say so explicitly.
- The Eurorack power header provides `+12V`, `-12V`, and `GND`; verify the `+5V` generation or source before powering the board without USB.

## Pin Map

| Function | Teensy signal | Firmware pin |
| --- | --- | --- |
| I2C SCL to MCP4728 | Wire2 SCL | 24 |
| I2C SDA to MCP4728 | Wire2 SDA | 25 |
| Gate | GPIO | 19 |
| Trigger | GPIO | 18 |
| DIN MIDI optocoupler output | RX | Not used by current firmware |

## Build and Upload

Install PlatformIO, then run:

```sh
cd USB-MIDI/usb-midi-cv/USB-MIDI-CV-Code
pio run
```

Upload to a connected Teensy 4.1:

```sh
pio run -t upload
```

Open the serial monitor:

```sh
pio device monitor -b 115200
```

## Hardware Bring-Up Checklist

1. Inspect the PCB for solder bridges, especially around the MCP4728 MSOP package.
2. Power the board without a synth connected and confirm the `+12V`, `-12V`, `+5V`, and `3.3V` rails.
3. Confirm I2C pullup voltage before connecting a Teensy.
4. Confirm the MCP4728 responds at startup in the serial monitor.
5. Send MIDI note C2 and measure Pitch CV near 0 V.
6. Send MIDI note C3 and measure Pitch CV near 1 V.
7. Continue C4, C5, C6, C7 and verify 1 V/oct tracking.
8. Send velocity changes and confirm Velocity CV changes.
9. Send CC1 and confirm Modulation CV changes.
10. Send CC7 and confirm Band CV changes.
11. Confirm Gate stays high while notes are held.
12. Confirm Trigger pulses on each note-on.

## Folder Guide

| Path | Purpose |
| --- | --- |
| `USB-MIDI-CV-Code/` | PlatformIO firmware project. |
| `usb-midi-cv.kicad_sch` | KiCad schematic. |
| `usb-midi-cv.kicad_pcb` | KiCad PCB layout. |
| `plots/` | Generated Gerber/drill files. Regenerate before ordering. |
| `usb-midi-cv-backups/` | KiCad automatic backups. Good for recovery, noisy for long-term version control. |
| `poster.md` | Poster content draft for presentation. |

## Recommended Next Fixes

1. Resolve I2C voltage-level safety.
2. Decide whether DIN MIDI should be supported in firmware or documented as unpopulated/unused.
3. Add a calibration procedure for accurate 1 V/oct pitch tracking.
4. Pin library dependencies in `platformio.ini` to known-good commits or releases.
5. Clean generated KiCad caches and backup files out of source control.
6. Run KiCad ERC/DRC in a working KiCad install before fabricating.
