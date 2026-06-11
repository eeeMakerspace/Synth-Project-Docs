# USB-MIDI CV Interactive Site

Interactive companion site for the USB-MIDI to CV poster. It explains the signal flow, lets viewers simulate MIDI events, and includes a Three.js PCB-style visualization plus a simplified schematic.

## Viewer Modes

The main viewer has three modes:

- `3D PCB View`: loads `public/kicad-assets/usb-midi-cv.glb` when exported from KiCad. Falls back to a stylized teaching model if the file is missing.
- `2D Schematic`: loads `public/kicad-assets/usb-midi-cv-schematic.svg` when exported from KiCad. Falls back to a simplified schematic if the file is missing.
- `Code Stages`: shows the firmware function flow from `setup()` and `loop()` through MIDI handlers, voltage mapping, DAC writes, gate, and trigger behavior.

## KiCad Exports

Place exported files here:

```text
public/kicad-assets/usb-midi-cv.glb
public/kicad-assets/usb-midi-cv-schematic.svg
```

## Run Locally

```sh
../run-interactive-site.sh
```

Override the default host or port if needed:

```sh
HOST=0.0.0.0 PORT=5175 ../run-interactive-site.sh
```

## Build

```sh
npm run build
```
