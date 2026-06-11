import { Suspense, lazy, useMemo, useState } from "react";
import {
  Activity,
  Cable,
  CircuitBoard,
  Cpu,
  GitBranch,
  Info,
  Music,
  Power,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
  Usb,
  Zap,
} from "lucide-react";
import SchematicDiagram from "./SchematicDiagram.jsx";

const PcbViewer = lazy(() => import("./PcbViewer.jsx"));

const MIDI_NOTE_C4 = 60;
const C2 = 36;

const EVENTS = [
  {
    id: "noteOn",
    label: "Note On",
    detail: "C4 (60)",
    description: "Selects C4, raises gate, and emits a trigger pulse.",
    icon: Music,
  },
  {
    id: "cc1",
    label: "CC1",
    detail: "Mod Wheel",
    description: "Updates the modulation CV while the note can keep playing.",
    icon: SlidersHorizontal,
  },
  {
    id: "cc7",
    label: "CC7",
    detail: "Band",
    description: "Updates the auxiliary Band CV from channel volume data.",
    icon: Activity,
  },
  {
    id: "noteOff",
    label: "Note Off",
    detail: "C4 (60)",
    description: "Clears the active note stack and drops gate low.",
    icon: Power,
  },
];

const VIEW_MODES = [
  { id: "pcb", label: "3D PCB View" },
  { id: "schematic", label: "2D Schematic" },
  { id: "code", label: "Code Stages" },
];

const CODE_STAGES = [
  {
    fn: "setup()",
    role: "boot and hardware init",
    text: "Configures serial, gate/trigger pins, Wire2, MCP4728 probing, DAC Vref, DAC gain, and initial output state.",
  },
  {
    fn: "loop()",
    role: "poll USB MIDI",
    text: "Runs the USB host task, updates Control Surface, reads one MIDI event, and dispatches it by event type.",
  },
  {
    fn: "handleNoteOn()",
    role: "note starts",
    text: "Adds the note to the active-note stack, maps pitch and velocity to volts, raises gate, and starts trigger.",
    events: ["noteOn"],
  },
  {
    fn: "handleNoteOff()",
    role: "note releases",
    text: "Removes the note from the stack, restores the previous held note, or drops pitch/velocity/gate to idle.",
    events: ["noteOff"],
  },
  {
    fn: "handleControlChange()",
    role: "controller CV",
    text: "Maps CC1 to Mod CV and CC7 to Band CV while the note path can keep running.",
    events: ["cc1", "cc7"],
  },
  {
    fn: "updateDacOutputs()",
    role: "write CV channels",
    text: "Converts volts to 12-bit DAC codes and writes Pitch, Velocity, Modulation, and Band to MCP4728 over Wire2.",
  },
  {
    fn: "updateTriggerPulse()",
    role: "timing cleanup",
    text: "Turns the trigger pin back off after the short note-on pulse while gate remains level-sensitive.",
    events: ["noteOn"],
  },
];

const FLOW_STEPS = [
  {
    title: "MIDI event",
    subtitle: "USB host input",
    text: "A USB MIDI controller sends note and control-change messages to the Teensy host port.",
    icon: Usb,
  },
  {
    title: "Teensy 4.1",
    subtitle: "parser + note stack",
    text: "The firmware parses messages, keeps monophonic last-note priority, and computes target CV values.",
    icon: Cpu,
  },
  {
    title: "MCP4728 DAC",
    subtitle: "Wire2 I2C",
    text: "Four 12-bit DAC channels become Pitch, Velocity, Modulation, and Band control voltages.",
    icon: CircuitBoard,
  },
  {
    title: "TL072 buffers",
    subtitle: "output stage",
    text: "Op-amp stages buffer and condition the analog CVs before the panel outputs.",
    icon: Zap,
  },
  {
    title: "Eurorack outputs",
    subtitle: "CV + timing",
    text: "Pitch, Velocity, Mod, Band, Gate, and Trigger drive a modular synth voice.",
    icon: Cable,
  },
];

const OUTPUT_ROWS = [
  ["Pitch CV", "MIDI note", "C2 to C7", "0 V to 5 V", "1 V/oct mapping"],
  ["Velocity CV", "Note-on velocity", "1 to 127", "0 V to 5 V", "0 V when no note is held"],
  ["Mod CV", "CC1", "0 to 127", "0 V to 5 V", "continuous controller"],
  ["Band CV", "CC7", "0 to 127", "0 V to 5 V", "auxiliary CV output"],
  ["Gate", "held-note state", "digital", "GPIO/output stage", "high while notes are held"],
  ["Trigger", "note-on event", "digital pulse", "GPIO/output stage", "short pulse per note-on"],
];

const NOTES = [
  {
    title: "DIN MIDI input is not active in firmware",
    text: "The PCB includes a 6N138 DIN MIDI input path, but the current firmware reads USB host MIDI.",
  },
  {
    title: "5 V I2C pullup risk",
    text: "R5/R6 pull Wire2 I2C up to +5 V. Teensy 4.1 pins are 3.3 V logic and are not 5 V tolerant.",
  },
  {
    title: "VDD-referenced DAC calibration risk",
    text: "Pitch CV depends on the MCP4728 supply reference. A regulated reference or calibration step is recommended.",
  },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function cvFrom127(value) {
  return (clamp(value, 0, 127) * 5) / 127;
}

function pitchFromNote(note) {
  return clamp((note - C2) / 12, 0, 5);
}

function formatVoltage(value) {
  return `${value.toFixed(3)} V`;
}

function computeOutputs({ noteHeld, velocity, modWheel, band }) {
  return {
    pitch: noteHeld ? pitchFromNote(MIDI_NOTE_C4) : 0,
    velocity: noteHeld ? cvFrom127(velocity) : 0,
    mod: cvFrom127(modWheel),
    band: cvFrom127(band),
    gate: noteHeld,
  };
}

function OutputReading({ label, value, note, tone = "teal", pulseKey }) {
  return (
    <div className={`reading-card is-${tone}`} data-pulse={pulseKey}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function RangeControl({ label, value, onChange }) {
  return (
    <label className="range-control">
      <span>{label}</span>
      <input
        type="range"
        min="0"
        max="127"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>{value}</output>
    </label>
  );
}

function SimulatorPanel({
  activeEventId,
  selectEvent,
  values,
  setters,
  noteHeld,
  outputs,
  triggerPulse,
  resetOutputs,
}) {
  return (
    <aside className="simulator-shell" aria-label="MIDI event simulator">
      <div className="panel-heading">
        <h2>MIDI Event Simulator</h2>
        <span className={noteHeld ? "status-dot is-on" : "status-dot"}>{noteHeld ? "active" : "idle"}</span>
      </div>

      <div className="event-stack">
        {EVENTS.map((event) => {
          const Icon = event.icon;
          const selected = activeEventId === event.id;
          return (
            <button
              key={event.id}
              className={selected ? "event-button is-selected" : "event-button"}
              type="button"
              onClick={() => selectEvent(event.id)}
              aria-pressed={selected}
            >
              <Icon aria-hidden="true" />
              <span>{event.label}</span>
              <strong>{event.detail}</strong>
            </button>
          );
        })}
      </div>

      <div className="range-stack">
        <RangeControl label="Velocity" value={values.velocity} onChange={setters.setVelocity} />
        <RangeControl label="Mod Wheel" value={values.modWheel} onChange={setters.setModWheel} />
        <RangeControl label="Band" value={values.band} onChange={setters.setBand} />
      </div>

      <div className="midi-source">
        <span className="source-line is-active">USB Host MIDI</span>
        <span className="source-line">DIN MIDI hardware present, not active in firmware</span>
      </div>

      <div className="output-grid" aria-label="Live output readings">
        <OutputReading label="Pitch CV" value={formatVoltage(outputs.pitch)} note="1 V/oct from C2" pulseKey={triggerPulse} />
        <OutputReading
          label="Velocity CV"
          value={formatVoltage(outputs.velocity)}
          note="note-on velocity"
          tone="blue"
          pulseKey={triggerPulse}
        />
        <OutputReading label="Mod CV" value={formatVoltage(outputs.mod)} note="CC1" tone="orange" />
        <OutputReading label="Band CV" value={formatVoltage(outputs.band)} note="CC7" tone="gold" />
        <OutputReading
          label="Gate"
          value={noteHeld ? "HIGH" : "LOW"}
          note={noteHeld ? "held note" : "no active note"}
          tone={noteHeld ? "green" : "gray"}
        />
        <OutputReading
          label="Trigger"
          value={activeEventId === "noteOn" ? "PULSE" : "LOW"}
          note={activeEventId === "noteOn" ? "1 ms pulse" : "waiting"}
          tone={activeEventId === "noteOn" ? "green" : "gray"}
          pulseKey={triggerPulse}
        />
      </div>

      <button className="secondary-button" type="button" onClick={resetOutputs}>
        <RotateCcw aria-hidden="true" />
        Reset outputs
      </button>
    </aside>
  );
}

function FirmwareFlow({ activeEventId }) {
  const event = EVENTS.find((item) => item.id === activeEventId) ?? EVENTS[0];
  const sequence =
    activeEventId === "noteOff"
      ? ["loop()", "handleNoteOff()", "removeActiveNote()", "updateDacOutputs()", "updateTriggerPulse()"]
      : activeEventId === "cc1" || activeEventId === "cc7"
        ? ["loop()", "handleControlChange()", "mapControlToVoltage()", "updateDacOutputs()"]
        : ["loop()", "handleNoteOn()", "addActiveNote()", "mapPitchToVoltage()", "updateDacOutputs()", "startTriggerPulse()"];

  return (
    <div className="firmware-view">
      <div className="code-stage-header">
        <h3>Code stages</h3>
        <p>
          The active path is based on the selected MIDI event: <strong>{event.label}</strong>.
        </p>
      </div>
      <div className="code-stage-track" aria-label="Firmware function flow">
        {CODE_STAGES.map((stage, index) => {
          const active = !stage.events || stage.events.includes(activeEventId);
          return (
            <article className={active ? "code-stage-card is-active" : "code-stage-card"} key={stage.fn}>
              <div className="stage-index">
                <GitBranch aria-hidden="true" />
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h4>{stage.fn}</h4>
              <strong>{stage.role}</strong>
              <p>{stage.text}</p>
            </article>
          );
        })}
      </div>
      <div className="code-stage-detail">
        <h4>{event.label} path</h4>
        <ol>
          {sequence.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <pre aria-label="Firmware mapping pseudocode">{`if (event == NOTE_ON) {
  activeNotes.push(note);
  pitchCv = (note - C2) / 12.0;
  velocityCv = velocity * 5.0 / 127.0;
  gate = HIGH;
  triggerPulse();
}

dac.writeAll(pitchCv, velocityCv, modCv, bandCv);`}</pre>
    </div>
  );
}

function SchematicView({ activeEventId }) {
  const [assetFailed, setAssetFailed] = useState(false);

  if (assetFailed) {
    return <SchematicDiagram activeEventId={activeEventId} />;
  }

  return (
    <div className="schematic-asset-view">
      <div className="schematic-asset-copy">
        <h3>2D schematic view</h3>
        <p>
          Drop the KiCad schematic export at <code>public/kicad-assets/usb-midi-cv-schematic.svg</code>.
          Until that file exists, this view falls back to the simplified signal schematic.
        </p>
      </div>
      <figure className="schematic-asset-frame">
        <img
          src="/kicad-assets/usb-midi-cv-schematic.svg"
          alt="Exported KiCad schematic"
          onError={() => setAssetFailed(true)}
        />
        <figcaption>usb-midi-cv-schematic.svg</figcaption>
      </figure>
    </div>
  );
}

function ViewerPanel({ viewMode, setViewMode, activeEventId, autoRotate, setAutoRotate, showLabels, setShowLabels }) {
  return (
    <section className="viewer-shell" aria-label="Interactive project viewer">
      <div className="viewer-toolbar">
        <div className="segmented-control" aria-label="Viewer mode">
          {VIEW_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={viewMode === mode.id ? "is-selected" : ""}
              onClick={() => setViewMode(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <div className="toolbar-toggles">
          <label>
            Labels
            <input type="checkbox" checked={showLabels} onChange={(event) => setShowLabels(event.target.checked)} />
          </label>
          <label>
            Rotate
            <input type="checkbox" checked={autoRotate} onChange={(event) => setAutoRotate(event.target.checked)} />
          </label>
        </div>
      </div>

      <div className="viewer-body">
        {viewMode === "pcb" && (
          <Suspense fallback={<div className="viewer-loading">Preparing PCB view</div>}>
            <PcbViewer activeEventId={activeEventId} autoRotate={autoRotate} showLabels={showLabels} />
          </Suspense>
        )}
        {viewMode === "schematic" && <SchematicView activeEventId={activeEventId} />}
        {viewMode === "code" && <FirmwareFlow activeEventId={activeEventId} />}
      </div>
    </section>
  );
}

function SignalFlow() {
  return (
    <section className="site-section" id="flow" aria-labelledby="flow-title">
      <div className="section-intro">
        <h2 id="flow-title">How the Signal Moves</h2>
        <p>
          The project bridges two control languages: digital MIDI messages from a controller and
          analog voltages expected by Eurorack modules.
        </p>
      </div>
      <div className="flow-strip">
        {FLOW_STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <article className="flow-card" key={step.title}>
              <div className="flow-card-top">
                <Icon aria-hidden="true" />
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3>{step.title}</h3>
              <strong>{step.subtitle}</strong>
              <p>{step.text}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SchematicSection({ activeEventId }) {
  return (
    <section className="site-section schematic-section" id="schematic" aria-labelledby="schematic-section-title">
      <div className="section-intro is-wide">
        <h2 id="schematic-section-title">2D Schematic</h2>
        <p>
          Use this as the poster reference schematic. If an exported KiCad SVG is available, the
          page shows that file; otherwise it falls back to the simplified signal schematic.
        </p>
      </div>
      <SchematicView activeEventId={activeEventId} />
    </section>
  );
}

function OutputMap() {
  return (
    <section className="site-section" id="outputs" aria-labelledby="outputs-title">
      <div className="section-intro">
        <h2 id="outputs-title">Output Map</h2>
        <p>
          The four DAC channels carry continuous CV. Gate and trigger are digital timing outputs
          generated by the Teensy and output stage.
        </p>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Output</th>
              <th>Source</th>
              <th>MIDI range</th>
              <th>Voltage</th>
              <th>Behavior</th>
            </tr>
          </thead>
          <tbody>
            {OUTPUT_ROWS.map((row) => (
              <tr key={row[0]}>
                {row.map((cell) => (
                  <td key={cell}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EngineeringNotes() {
  return (
    <section className="site-section notes-section" id="notes" aria-labelledby="notes-title">
      <div className="section-intro">
        <h2 id="notes-title">Engineering Notes</h2>
        <p>
          These are the honest prototype notes to keep visible during a demo or design review.
        </p>
      </div>
      <div className="note-grid">
        {NOTES.map((note) => (
          <article className="note-card" key={note.title}>
            <TriangleAlert aria-hidden="true" />
            <div>
              <h3>{note.title}</h3>
              <p>{note.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [activeEventId, setActiveEventId] = useState("noteOn");
  const [viewMode, setViewMode] = useState("pcb");
  const [velocity, setVelocity] = useState(100);
  const [modWheel, setModWheel] = useState(64);
  const [band, setBand] = useState(32);
  const [noteHeld, setNoteHeld] = useState(true);
  const [triggerPulse, setTriggerPulse] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const outputs = useMemo(
    () => computeOutputs({ noteHeld, velocity, modWheel, band }),
    [band, modWheel, noteHeld, velocity],
  );

  const selectEvent = (eventId) => {
    setActiveEventId(eventId);
    if (eventId === "noteOn") {
      setNoteHeld(true);
      setTriggerPulse((value) => value + 1);
    }
    if (eventId === "noteOff") {
      setNoteHeld(false);
    }
    if (eventId === "cc1") {
      setModWheel(90);
    }
    if (eventId === "cc7") {
      setBand(96);
    }
  };

  const resetOutputs = () => {
    setActiveEventId("noteOff");
    setNoteHeld(false);
    setVelocity(100);
    setModWheel(0);
    setBand(0);
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <a href="#top" className="brand-mark" aria-label="USB-MIDI to CV Interface home">
          <CircuitBoard aria-hidden="true" />
          <span>USB-MIDI CV</span>
        </a>
        <nav aria-label="Page sections">
          <a href="#flow">Signal Flow</a>
          <a href="#schematic">Schematic</a>
          <a href="#outputs">Outputs</a>
          <a href="#notes">Notes</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero-layout" aria-labelledby="page-title">
          <div className="hero-left">
            <div className="title-block">
              <h1 id="page-title">USB-MIDI to CV Interface</h1>
              <p>
                A Teensy 4.1 reads USB MIDI, maps notes and controller data in firmware, writes
                four MCP4728 DAC channels, and drives Eurorack CV, gate, and trigger outputs.
              </p>
            </div>
            <SimulatorPanel
              activeEventId={activeEventId}
              selectEvent={selectEvent}
              values={{ velocity, modWheel, band }}
              setters={{ setVelocity, setModWheel, setBand }}
              noteHeld={noteHeld}
              outputs={outputs}
              triggerPulse={triggerPulse}
              resetOutputs={resetOutputs}
            />
          </div>

          <ViewerPanel
            viewMode={viewMode}
            setViewMode={setViewMode}
            activeEventId={activeEventId}
            autoRotate={autoRotate}
            setAutoRotate={setAutoRotate}
            showLabels={showLabels}
            setShowLabels={setShowLabels}
          />
        </section>

        <SignalFlow />
        <SchematicSection activeEventId={activeEventId} />
        <OutputMap />
        <EngineeringNotes />
      </main>

      <footer className="site-footer">
        <span>USB-MIDI to CV Interface</span>
        <span>Poster companion and demo aid</span>
        <span>
          <Info aria-hidden="true" />
          KiCad and firmware live in the parent project folder.
        </span>
      </footer>
    </div>
  );
}
