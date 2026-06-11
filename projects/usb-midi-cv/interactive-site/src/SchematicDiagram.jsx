const CHANNEL_STYLES = {
  noteOn: "schematic-line is-note",
  cc1: "schematic-line is-mod",
  cc7: "schematic-line is-band",
  noteOff: "schematic-line is-muted",
};

export default function SchematicDiagram({ activeEventId }) {
  const channelClass = CHANNEL_STYLES[activeEventId] ?? CHANNEL_STYLES.noteOn;

  return (
    <div className="schematic-scroll">
      <svg
        className="schematic"
        viewBox="0 0 1260 520"
        role="img"
        aria-labelledby="schematic-title schematic-desc"
      >
        <title id="schematic-title">Simplified USB-MIDI to CV schematic</title>
        <desc id="schematic-desc">
          USB MIDI enters the Teensy, the Teensy writes I2C data to an MCP4728 DAC, and buffered
          outputs provide pitch, velocity, modulation, band, gate, and trigger signals.
        </desc>

        <defs>
          <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
            <path d="M0,0 L0,6 L9,3 z" fill="currentColor" />
          </marker>
          <marker id="arrow-warn" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
            <path d="M0,0 L0,6 L9,3 z" fill="#d86d1f" />
          </marker>
        </defs>

        <rect x="18" y="118" width="112" height="176" rx="8" className="schematic-box" />
        <text x="74" y="154" textAnchor="middle" className="schematic-heading">
          USB Host
        </text>
        <text x="74" y="176" textAnchor="middle" className="schematic-small">
          MIDI controller
        </text>
        <path d="M52 238 h44 m-22 -20 v40" className="schematic-icon" />
        <circle cx="74" cy="238" r="18" className="schematic-dot" />

        <rect x="188" y="136" width="130" height="140" rx="8" className="schematic-box" />
        <text x="253" y="172" textAnchor="middle" className="schematic-heading">
          USB Host
        </text>
        <text x="253" y="195" textAnchor="middle" className="schematic-small">
          MIDI stack
        </text>
        <text x="253" y="226" textAnchor="middle" className="schematic-small">
          Note + CC events
        </text>

        <rect x="388" y="82" width="176" height="268" rx="8" className="schematic-box is-teensy" />
        <text x="476" y="120" textAnchor="middle" className="schematic-heading">
          Teensy 4.1
        </text>
        <rect x="418" y="146" width="116" height="45" rx="6" className="schematic-inner" />
        <text x="476" y="174" textAnchor="middle" className="schematic-small">
          MIDI parser
        </text>
        <rect x="418" y="204" width="116" height="45" rx="6" className="schematic-inner" />
        <text x="476" y="232" textAnchor="middle" className="schematic-small">
          Note stack
        </text>
        <rect x="418" y="262" width="116" height="45" rx="6" className="schematic-inner" />
        <text x="476" y="290" textAnchor="middle" className="schematic-small">
          Wire2 I2C driver
        </text>
        <text x="476" y="330" textAnchor="middle" className="schematic-small">
          3.3 V logic
        </text>

        <rect x="708" y="90" width="154" height="260" rx="8" className="schematic-box is-dac" />
        <text x="785" y="130" textAnchor="middle" className="schematic-heading">
          MCP4728 DAC
        </text>
        <text x="785" y="153" textAnchor="middle" className="schematic-small">
          4 x 12-bit CV
        </text>
        <text x="785" y="326" textAnchor="middle" className="schematic-small">
          VDD referenced
        </text>

        <rect x="930" y="90" width="132" height="260" rx="8" className="schematic-box is-buffer" />
        <text x="996" y="130" textAnchor="middle" className="schematic-heading">
          TL072
        </text>
        <text x="996" y="153" textAnchor="middle" className="schematic-small">
          Output buffers
        </text>

        <rect x="158" y="344" width="150" height="112" rx="8" className="schematic-box is-disabled" />
        <text x="233" y="382" textAnchor="middle" className="schematic-heading">
          DIN MIDI In
        </text>
        <text x="233" y="407" textAnchor="middle" className="schematic-small">
          hardware present
        </text>
        <text x="233" y="430" textAnchor="middle" className="schematic-small">
          not active in firmware
        </text>

        <line x1="130" y1="206" x2="188" y2="206" className={channelClass} markerEnd="url(#arrow)" />
        <line x1="318" y1="206" x2="388" y2="206" className={channelClass} markerEnd="url(#arrow)" />
        <line x1="564" y1="252" x2="708" y2="252" className={channelClass} markerEnd="url(#arrow)" />
        <line x1="564" y1="292" x2="708" y2="292" className="schematic-line is-i2c" markerEnd="url(#arrow)" />
        <text x="638" y="238" textAnchor="middle" className="schematic-small">
          SCL
        </text>
        <text x="638" y="318" textAnchor="middle" className="schematic-small">
          SDA
        </text>

        <path d="M634 252 V104" className="schematic-wire" />
        <path d="M668 292 V104" className="schematic-wire" />
        <path d="M634 104 v-42 M668 104 v-42 M616 62 h70" className="schematic-wire" />
        <text x="651" y="42" textAnchor="middle" className="schematic-heading">
          +5 V
        </text>
        <path d="M624 97 l20 -12 m-20 -14 l20 -12 m34 38 l20 -12 m-20 -14 l20 -12" className="schematic-wire" />
        <text x="651" y="135" textAnchor="middle" className="schematic-warning">
          4.7k pullups: level risk
        </text>

        <line x1="862" y1="180" x2="930" y2="180" className={channelClass} markerEnd="url(#arrow)" />
        <line x1="862" y1="220" x2="930" y2="220" className="schematic-line is-output" markerEnd="url(#arrow)" />
        <line x1="862" y1="260" x2="930" y2="260" className="schematic-line is-output" markerEnd="url(#arrow)" />
        <line x1="862" y1="300" x2="930" y2="300" className="schematic-line is-output" markerEnd="url(#arrow)" />

        {[180, 220, 260, 300].map((y) => (
          <path
            key={y}
            d={`M954 ${y - 18} L954 ${y + 18} L1004 ${y} Z`}
            className="opamp"
          />
        ))}
        {[180, 220, 260, 300].map((y, index) => (
          <line
            key={`out-${y}`}
            x1="1004"
            y1={y}
            x2="1132"
            y2={y}
            className={index === 0 ? channelClass : "schematic-line is-output"}
            markerEnd="url(#arrow)"
          />
        ))}
        <line x1="564" y1="382" x2="1132" y2="382" className="schematic-line is-gate" markerEnd="url(#arrow)" />
        <line x1="564" y1="426" x2="1132" y2="426" className="schematic-line is-trigger" markerEnd="url(#arrow)" />

        <text x="1144" y="185" className="schematic-label">
          Pitch CV
        </text>
        <text x="1144" y="225" className="schematic-label">
          Velocity CV
        </text>
        <text x="1144" y="265" className="schematic-label">
          Mod CV
        </text>
        <text x="1144" y="305" className="schematic-label">
          Band CV
        </text>
        <text x="1144" y="387" className="schematic-label">
          Gate
        </text>
        <text x="1144" y="431" className="schematic-label">
          Trigger
        </text>

        <line x1="233" y1="344" x2="253" y2="276" className="schematic-dashed" markerEnd="url(#arrow)" />
        <text x="330" y="472" className="schematic-warning">
          DIN path present; firmware reads USB host
        </text>
        <text x="790" y="472" className="schematic-warning">
          VDD reference: calibrate pitch CV
        </text>
      </svg>
    </div>
  );
}
