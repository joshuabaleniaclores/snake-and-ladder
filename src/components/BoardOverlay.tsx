/**
 * BoardOverlay — SVG drawn absolutely over the board grid.
 *
 * ViewBox is 0 0 100 100. Each of the 10×10 cells occupies a 10×10 unit
 * square, so the center of the cell at grid position (row, col) is at
 * (col*10 + 5, row*10 + 5). The tiny CSS gap between cells (~1 px) is
 * negligible at this scale.
 */
import { getCellCoordinates, SNAKES, LADDERS } from '../utils/gameLogic';

function center(cell: number): [number, number] {
  const { row, col } = getCellCoordinates(cell);
  return [col * 10 + 5, row * 10 + 5];
}

/** S-shaped cubic bezier for snakes */
function snakePath(from: number, to: number): string {
  const [x1, y1] = center(from);
  const [x2, y2] = center(to);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular offset creates the S-curve
  const bulge = Math.min(len * 0.38, 15);
  const nx = (-dy / len) * bulge;
  const ny = (dx / len) * bulge;
  return `M ${x1} ${y1} C ${mx + nx} ${my + ny} ${mx - nx} ${my - ny} ${x2} ${y2}`;
}

/** Two parallel rails + cross-rungs for ladders */
function ladderPath(from: number, to: number): string {
  const [x1, y1] = center(from);
  const [x2, y2] = center(to);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const RAIL_W = 1.3; // half-width between rails
  const px = -uy * RAIL_W;
  const py = ux * RAIL_W;

  // Two rails
  let d = `M ${x1 + px} ${y1 + py} L ${x2 + px} ${y2 + py}`;
  d += ` M ${x1 - px} ${y1 - py} L ${x2 - px} ${y2 - py}`;

  // Rungs spaced every ~8 units along the ladder
  const numRungs = Math.max(2, Math.round(len / 8));
  for (let i = 1; i < numRungs; i++) {
    const t = i / numRungs;
    const rx = x1 + t * dx;
    const ry = y1 + t * dy;
    d += ` M ${rx + px} ${ry + py} L ${rx - px} ${ry - py}`;
  }

  return d;
}

export default function BoardOverlay() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 5 }}
    >
      <defs>
        {/* Snake gradient: bright red head → dark tail */}
        <linearGradient id="snakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.6" />
        </linearGradient>

        {/* Ladder gradient: gold foot → lighter top */}
        <linearGradient id="ladderGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#eab308" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0.7" />
        </linearGradient>

        {/* Drop shadow for paths */}
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* ── Snakes ──────────────────────────────────────── */}
      {Object.entries(SNAKES).map(([from, to]) => (
        <path
          key={`snake-${from}`}
          d={snakePath(Number(from), to)}
          fill="none"
          stroke="url(#snakeGrad)"
          strokeWidth="1.6"
          strokeLinecap="round"
          filter="url(#glow)"
          opacity="0.85"
        />
      ))}

      {/* Snake head circles */}
      {Object.keys(SNAKES).map((from) => {
        const [x, y] = center(Number(from));
        return (
          <g key={`shead-${from}`}>
            <circle cx={x} cy={y} r="1.8" fill="#ef4444" opacity="0.9" />
            {/* Eyes */}
            <circle cx={x - 0.6} cy={y - 0.5} r="0.35" fill="white" />
            <circle cx={x + 0.6} cy={y - 0.5} r="0.35" fill="white" />
          </g>
        );
      })}

      {/* Snake tail dots */}
      {Object.values(SNAKES).map((to, i) => {
        const [x, y] = center(to);
        return (
          <circle key={`stail-${i}`} cx={x} cy={y} r="1" fill="#7f1d1d" opacity="0.7" />
        );
      })}

      {/* ── Ladders ─────────────────────────────────────── */}
      {Object.entries(LADDERS).map(([from, to]) => (
        <path
          key={`ladder-${from}`}
          d={ladderPath(Number(from), to)}
          fill="none"
          stroke="url(#ladderGrad)"
          strokeWidth="1.0"
          strokeLinecap="round"
          filter="url(#glow)"
          opacity="0.9"
        />
      ))}

      {/* Ladder base caps */}
      {Object.keys(LADDERS).map((from) => {
        const [x, y] = center(Number(from));
        return (
          <circle key={`lfoot-${from}`} cx={x} cy={y} r="1.3" fill="#eab308" opacity="0.9" />
        );
      })}

      {/* Ladder top caps */}
      {Object.values(LADDERS).map((to, i) => {
        const [x, y] = center(to);
        return (
          <circle key={`ltop-${i}`} cx={x} cy={y} r="1.1" fill="#fde68a" opacity="0.85" />
        );
      })}
    </svg>
  );
}
