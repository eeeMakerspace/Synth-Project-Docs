# USB-MIDI to CV Eurorack Interface

## Poster Goal

Explain how the module turns MIDI performance data into analog control voltages that can drive a modular synthesizer.

The poster should feel like an engineering project poster: clear block diagram, concise technical explanation, and enough implementation detail to show what was actually built.

## Suggested Title

**USB-MIDI to CV Interface for Modular Synthesizers**

## Subtitle

**Converting digital MIDI notes and controller data into analog pitch, velocity, modulation, gate, and trigger signals.**

## Short Abstract

This project implements a MIDI-to-CV Eurorack interface using a Teensy 4.1 microcontroller and an MCP4728 quad DAC. A USB MIDI controller sends note and control-change messages to the Teensy, which maps them into four analog control voltages and two digital timing outputs. The resulting signals can control a modular synthesizer voice using pitch CV, velocity CV, modulation CV, auxiliary CV, gate, and trigger.

## Problem Statement

MIDI controllers are digital, but modular synthesizers are usually controlled with analog voltages. To connect the two worlds, MIDI messages need to be decoded, mapped, converted through a DAC, and buffered into stable control-voltage outputs.

## Main System Diagram

Place this diagram in the center of the poster as the main visual.

```text
USB MIDI Controller
        |
        | MIDI note and CC messages
        v
Teensy 4.1
        |
        | note stack, pitch mapping, CC mapping
        v
Firmware
        |
        | I2C
        v
MCP4728 Quad DAC
        |
        | four analog CV channels
        v
TL072 Output Stages
        |
        v
Pitch | Velocity | Modulation | Band | Gate | Trigger
```

## What The Module Outputs

Use this as a compact table or icon row.

| Output | Controlled by | Purpose |
| --- | --- | --- |
| Pitch CV | MIDI note C2 to C7 | Controls oscillator pitch using 1 V/oct scaling. |
| Velocity CV | Note-on velocity | Adds expression based on how hard the note is played. |
| Modulation CV | MIDI CC1 | Converts mod-wheel movement to analog CV. |
| Band CV | MIDI CC7 | Auxiliary control output for filter, level, or another parameter. |
| Gate | Held notes | Stays high while at least one note is held. |
| Trigger | Note-on events | Sends a short pulse every time a note starts. |

## Firmware Explanation

The firmware receives USB MIDI events from the Teensy 4.1 USB host port. Note-on messages are added to a small active-note stack, giving the module monophonic last-note priority. The selected note is mapped to pitch voltage, note velocity is mapped to velocity voltage, CC1 controls modulation CV, and CC7 controls the auxiliary Band CV. After each MIDI event, all four DAC channels are updated.

## Pitch Mapping

Use this as a small graph or callout.

```text
C2 -> 0 V
C3 -> 1 V
C4 -> 2 V
C5 -> 3 V
C6 -> 4 V
C7 -> 5 V
```

This gives a five-octave 1 V/oct pitch range.

## Hardware Blocks

| Block | Function |
| --- | --- |
| Teensy 4.1 | Reads USB MIDI, runs the mapping firmware, controls gate and trigger. |
| MCP4728 | Four-channel 12-bit DAC that creates analog CV levels. |
| TL072 op-amps | Buffer and condition the DAC signals for synth outputs. |
| Eurorack power header | Provides analog power rails for the output circuitry. |
| 6N138 MIDI input | DIN MIDI input hardware exists on the PCB, but is not active in the current firmware. |

## Key Design Choices

- A Teensy 4.1 was used because it has enough speed and USB host support for direct MIDI controller input.
- A quad DAC was used so pitch, velocity, modulation, and auxiliary CV can be generated independently.
- Last-note priority makes the interface behave like a monophonic synth controller.
- Gate and trigger are separate outputs so envelopes can respond both to held notes and note starts.

## Current Prototype Status

- Firmware builds in PlatformIO.
- USB MIDI to CV conversion is implemented.
- Pitch, velocity, modulation, Band, gate, and trigger outputs are defined.
- PCB, schematic, and Gerbers exist.
- Hardware needs final electrical review before another board order.

## Remaining Engineering Work

Keep this section small but honest.

- Fix or verify I2C voltage levels, because the Teensy 4.1 uses 3.3 V logic.
- Add or document calibration for accurate pitch tracking.
- Decide whether DIN MIDI input should be supported in firmware.
- Verify final gate and trigger output voltage levels.
- Run KiCad ERC/DRC before manufacturing.

## Suggested Poster Layout

### Left Column: Why This Exists

Place:

- Title and subtitle.
- Short abstract.
- Problem statement.
- Small photo or render of a MIDI controller connected to the module.

Visual idea:

```text
[Title]
[Subtitle]

[Short abstract]

[Problem statement]

[Photo: MIDI controller or modular synth patch]
```

### Center Column: How It Works

Place:

- Large system block diagram.
- Pitch mapping callout.
- Firmware flow mini-diagram.

Visual idea:

```text
[Big signal-flow diagram]

[Pitch mapping: C2=0V, C3=1V, ... C7=5V]

[Mini firmware flow]
MIDI In -> Parse -> Map -> DAC write -> CV out
```

### Right Column: What Was Built

Place:

- Output map table.
- Hardware blocks table.
- Current status.
- Remaining engineering work.

Visual idea:

```text
[Output map]
[Hardware blocks]
[Prototype status]
[Next steps]
```

## Images To Include

Best image set:

1. PCB front render or screenshot from KiCad.
2. Schematic crop showing Teensy 4.1 connected to the MCP4728.
3. Photo of the module or prototype wiring.
4. Oscilloscope or multimeter photo showing CV changing by note.
5. Optional modular synth patch photo showing the interface in context.

If there is only space for two images, use:

1. PCB render.
2. Main signal-flow diagram.

## Final Poster Copy

This is the shortened version to paste directly onto the poster.

### Overview

This module connects a USB MIDI controller to a modular synthesizer by converting digital MIDI messages into analog control voltages. A Teensy 4.1 reads MIDI notes and controller messages, maps them into voltage values, and sends them to an MCP4728 quad DAC. The analog outputs are then buffered for use as Eurorack control signals.

### How It Works

MIDI note messages control pitch, velocity, gate, and trigger. MIDI control-change messages control modulation and auxiliary CV outputs. The firmware uses monophonic last-note priority, so the most recently played note controls the pitch output while older held notes remain available if the newest note is released.

### Outputs

Pitch CV follows a 1 V/oct mapping from C2 to C7. Velocity CV follows note-on velocity. Modulation CV follows CC1. Band CV follows CC7. Gate stays high while notes are held, and Trigger produces a short pulse for each new note.

### Result

The prototype demonstrates the core MIDI-to-CV workflow: USB MIDI input, firmware parsing, digital-to-analog conversion, and modular synth control outputs. The next step is final electrical validation, especially I2C logic levels, pitch calibration, and gate/trigger output levels.
