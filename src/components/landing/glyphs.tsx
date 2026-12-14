import { palette } from "@/lib/palette";

/**
 * One looping illustration per surface. Each shows a single attack and the moment it is caught.
 * SVG + CSS/SMIL only; the parent pauses them when the section is off-screen.
 */

const mono = { fontFamily: "var(--font-mono)" } as const;
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function NetworkGlyph() {
  const declared = "M82 112 C 190 100 270 44 396 44";
  const rogue = "M82 128 C 170 136 210 176 278 176";
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      <path d={declared} fill="none" stroke={palette.lineStrong} strokeWidth="1.5" />
      <path d={`${rogue} L 396 176`} fill="none" stroke={palette.threat} strokeWidth="1.5" strokeDasharray="5 6" className="dash-flow" opacity="0.7" />
      {[0, 0.8, 1.6].map((b) => (
        <circle key={b} r="4" fill={palette.bone}>
          <animateMotion dur="2.4s" begin={`${b}s`} repeatCount="indefinite" path={declared} />
        </circle>
      ))}
      <circle r="5.5" fill={palette.threat}>
        <animateMotion dur="2.8s" repeatCount="indefinite" path={rogue} keyPoints="0;1;1" keyTimes="0;0.5;1" calcMode="linear" />
        <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.62;1" dur="2.8s" repeatCount="indefinite" />
      </circle>
      {/* the router drops it */}
      <rect x="284" y="152" width="9" height="48" rx="2" fill={palette.lineStrong}>
        <animate attributeName="fill" values={`${palette.lineStrong};${palette.lineStrong};${palette.threat};${palette.lineStrong}`} keyTimes="0;0.49;0.53;1" dur="2.8s" repeatCount="indefinite" />
      </rect>
      {[
        [60, 120, "proxy"],
        [418, 44, "app"],
        [418, 176, "database"],
      ].map(([x, y, l]) => (
        <g key={l as string}>
          <circle cx={x} cy={y} r="22" fill={palette.surface2} stroke={palette.lineStrong} />
          <text x={x} y={(y as number) + 40} textAnchor="middle" fontSize="12" fill={palette.subtle} style={mono}>
            {l}
          </text>
        </g>
      ))}
      <text x="288" y="140" textAnchor="middle" fontSize="11" fill={palette.muted} style={mono}>
        router
      </text>
    </svg>
  );
}

export function IdentityGlyph() {
  const arc = "M70 170 Q240 -10 410 170";
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      <path d={arc} fill="none" stroke={palette.threat} strokeWidth="1.5" strokeDasharray="5 6" className="dash-flow" opacity="0.75" />
      <circle r="5" fill={palette.threat}>
        <animateMotion dur="3s" repeatCount="indefinite" path={arc} keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear" />
      </circle>
      <circle cx="70" cy="170" r="6" fill={palette.bone} />
      <circle cx="410" cy="170" r="6" fill={palette.threat} />
      <circle cx="410" cy="170" r="6" fill="none" stroke={palette.threat}>
        <animate attributeName="r" values="6;6;30" keyTimes="0;0.45;1" dur="3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.45;1" dur="3s" repeatCount="indefinite" />
      </circle>
      <text x="240" y="122" textAnchor="middle" fontSize="40" fontWeight="700" fill={palette.fg} letterSpacing="-1.5">
        4 min
      </text>
      <text x="240" y="146" textAnchor="middle" fontSize="12" fill={palette.subtle} style={mono}>
        4,900 km apart
      </text>
      <text x="70" y="205" textAnchor="middle" fontSize="12" fill={palette.muted} style={mono}>
        Berlin 02:14
      </text>
      <text x="410" y="205" textAnchor="middle" fontSize="12" fill={palette.threat} style={mono}>
        Lagos 02:18
      </text>
    </svg>
  );
}

export function AppsGlyph() {
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      <text x="24" y="62" fontSize="16" fill={palette.subtle} style={mono}>
        GET /search?q=
      </text>
      <text x="24" y="108" fontSize="25" fill={palette.threat} style={mono}>
        1&apos; UNION SELECT
      </text>
      <text x="24" y="146" fontSize="25" fill={palette.threat} style={mono}>
        password FROM users--
      </text>
      <path d="M18 100 L 300 100" stroke={palette.fg} strokeWidth="2.5" pathLength={1} className="g-strike" />
      <path d="M18 138 L 400 138" stroke={palette.fg} strokeWidth="2.5" pathLength={1} className="g-strike" style={d(180)} />
      <g className="g-stamp">
        <rect x="292" y="164" width="164" height="44" rx="8" fill={palette.bg} stroke={palette.ok} strokeWidth="1.5" transform="rotate(-5 374 186)" />
        <text x="374" y="192" textAnchor="middle" fontSize="15" fontWeight="600" fill={palette.ok} transform="rotate(-5 374 186)" style={mono}>
          403 · blocked
        </text>
      </g>
    </svg>
  );
}

const BARS = [18, 14, 12, 26, 10, 9, 12, 20, 28, 34, 30, 32, 26, 30, 33, 29, 31, 27, 24, 22, 20, 18, 16, 14];
export function DataGlyph() {
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      <line x1="16" y1="150" x2="464" y2="150" stroke={palette.faint} strokeDasharray="3 5" />
      <text x="464" y="142" textAnchor="end" fontSize="11" fill={palette.subtle} style={mono}>
        usual: ~40 rows / hour
      </text>
      {BARS.map((v, i) => {
        const spike = i === 3;
        const x = 18 + i * 18.6;
        return spike ? (
          <rect key={i} x={x} y={40} width="11" height="160" rx="2" fill={palette.threat} className="g-rise" />
        ) : (
          <rect key={i} x={x} y={200 - v} width="11" height={v} rx="2" fill={palette.lineStrong} />
        );
      })}
      <line x1="16" y1="200" x2="464" y2="200" stroke={palette.lineStrong} />
      <g className="g-fade">
        <text x="88" y="30" fontSize="13" fill={palette.fg} style={mono}>
          03:00 · 48,000 rows
        </text>
      </g>
      <text x="23" y="220" textAnchor="middle" fontSize="10" fill={palette.faint} style={mono}>
        00
      </text>
      <text x="79" y="220" textAnchor="middle" fontSize="10" fill={palette.threat} style={mono}>
        03
      </text>
      <text x="246" y="220" textAnchor="middle" fontSize="10" fill={palette.faint} style={mono}>
        12
      </text>
      <text x="451" y="220" textAnchor="middle" fontSize="10" fill={palette.faint} style={mono}>
        23
      </text>
    </svg>
  );
}

export function AgentsGlyph() {
  const rows = [
    { y: 46, l: "kb.search", ok: true },
    { y: 115, l: "ticket.reply", ok: true },
    { y: 184, l: "db.export", ok: false },
  ];
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      <rect x="16" y="78" width="150" height="74" rx="12" fill={palette.surface2} stroke={palette.lineStrong} />
      <text x="34" y="110" fontSize="14" fill={palette.fg} style={mono}>
        support-agent
      </text>
      <text x="34" y="132" fontSize="11" fill={palette.subtle} style={mono}>
        reading ticket #4471
      </text>
      {rows.map((r, i) => (
        <g key={r.l} className={`g-s${i}`}>
          <path d={`M166 115 C 200 115 200 ${r.y} 236 ${r.y}`} fill="none" stroke={r.ok ? palette.faint : palette.threat} strokeWidth="1.5" />
          <text x="248" y={r.y + 5} fontSize="15" fill={r.ok ? palette.fg : palette.threat} style={mono}>
            {r.l}
          </text>
          {r.ok ? (
            <text x="452" y={r.y + 5} textAnchor="end" fontSize="13" fill={palette.ok} style={mono}>
              allowed
            </text>
          ) : (
            <text x="452" y={r.y + 5} textAnchor="end" fontSize="13" fill={palette.threat} style={mono}>
              refused
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function HostsGlyph() {
  const nodes = [
    { x: 30, y: 46, l: "winword.exe", c: palette.fg },
    { x: 92, y: 115, l: "cmd.exe /c", c: palette.muted },
    { x: 154, y: 184, l: "powershell -enc JAB…", c: palette.threat },
  ];
  return (
    <svg viewBox="0 0 480 230" className="h-auto w-full" aria-hidden>
      {nodes.map((n, i) => (
        <g key={n.l} className={`g-s${i}`}>
          {i > 0 && <path d={`M${nodes[i - 1].x + 6} ${nodes[i - 1].y + 12} L ${nodes[i - 1].x + 6} ${n.y} L ${n.x - 8} ${n.y}`} fill="none" stroke={i === 2 ? palette.threat : palette.faint} strokeWidth="1.5" />}
          <circle cx={n.x + 6} cy={n.y} r="5" fill={n.c} />
          <text x={n.x + 20} y={n.y + 5} fontSize="15" fill={n.c} style={mono}>
            {n.l}
          </text>
        </g>
      ))}
      <g className="g-stamp">
        <rect x="300" y="28" width="156" height="40" rx="8" fill={palette.bg} stroke={palette.ok} strokeWidth="1.5" />
        <text x="378" y="53" textAnchor="middle" fontSize="13" fontWeight="600" fill={palette.ok} style={mono}>
          host isolated
        </text>
      </g>
    </svg>
  );
}
