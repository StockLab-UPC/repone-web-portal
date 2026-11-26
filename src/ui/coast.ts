/**
 * The coast of the guide map: every screen owns one lobe of land. All lobes share the same
 * structure (eight points joined by cubic curves), so the browser can redraw one into another.
 */
export type Tone = 'land' | 'pond' | 'sun' | 'coral' | 'lilac';

interface LobeSpec {
  cx: number;
  cy: number;
  radii: [number, number, number, number, number, number, number, number];
  turn?: number;
}

export interface Coast {
  main: string;
  accent: string;
  tone: Tone;
  accentTone: Tone;
}

/** Closed smooth curve through eight points around a centre (Catmull-Rom as cubic Béziers). */
export function lobe({ cx, cy, radii, turn = 0 }: LobeSpec): string {
  const points = radii.map((r, i) => {
    const angle = turn + (i * Math.PI * 2) / radii.length;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  });
  const at = (i: number) => points[(i + points.length) % points.length];
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = at(i - 1);
    const [x1, y1] = at(i);
    const [x2, y2] = at(i + 1);
    const [x3, y3] = at(i + 2);
    const c1 = [x1 + (x2 - x0) / 6, y1 + (y2 - y0) / 6];
    const c2 = [x2 - (x3 - x1) / 6, y2 - (y3 - y1) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
}

// Lobes live in a 1000 x 640 field anchored to the top right of the window; their coast leaves the
// frame on the top and right edges.
const MAIN: Record<string, LobeSpec> = {
  home: { cx: 480, cy: 230, radii: [612, 300, 330, 300, 360, 330, 420, 700], turn: 0.2 },
  inventory: { cx: 480, cy: 230, radii: [400, 344, 280, 330, 300, 360, 700, 625], turn: 0.5 },
  replenishment: { cx: 480, cy: 230, radii: [603, 320, 300, 380, 300, 280, 400, 700], turn: 0.1 },
  orders: { cx: 480, cy: 230, radii: [380, 330, 320, 280, 340, 311, 700, 602], turn: 0.7 },
  suppliers: { cx: 480, cy: 230, radii: [360, 300, 300, 260, 300, 330, 700, 700], turn: 0.4 },
  rotation: { cx: 480, cy: 230, radii: [460, 340, 310, 360, 330, 300, 420, 678], turn: 0.3 },
  requests: { cx: 480, cy: 230, radii: [400, 320, 340, 300, 300, 320, 700, 610], turn: 0.6 },
  welcome: { cx: 480, cy: 230, radii: [607, 380, 334, 400, 350, 330, 430, 700], turn: 0.15 },
};

const ACCENT: Record<string, LobeSpec> = {
  home: { cx: 1010, cy: 560, radii: [120, 90, 110, 95, 120, 100, 110, 95] },
  inventory: { cx: 990, cy: 540, radii: [110, 95, 90, 110, 100, 120, 95, 105] },
  replenishment: { cx: 1000, cy: 590, radii: [130, 100, 95, 115, 100, 90, 120, 110] },
  orders: { cx: 1010, cy: 520, radii: [100, 110, 100, 95, 115, 100, 105, 90] },
  suppliers: { cx: 985, cy: 560, radii: [115, 95, 105, 100, 95, 110, 100, 115] },
  rotation: { cx: 1005, cy: 580, radii: [125, 95, 110, 100, 120, 95, 115, 100] },
  requests: { cx: 995, cy: 545, radii: [110, 100, 115, 95, 105, 100, 120, 95] },
  welcome: { cx: 1010, cy: 600, radii: [140, 110, 120, 105, 130, 115, 125, 110] },
};

const TONES: Record<string, [Tone, Tone]> = {
  // Accents frame the corner only; the semantic colours (coral, sun, lilac) stay for states.
  home: ['land', 'pond'],
  inventory: ['land', 'pond'],
  replenishment: ['land', 'pond'],
  orders: ['land', 'pond'],
  suppliers: ['land', 'pond'],
  rotation: ['pond', 'land'],
  requests: ['pond', 'land'],
  welcome: ['land', 'pond'],
};

export function coastFor(area: string): Coast {
  const key = area in MAIN ? area : 'home';
  const [tone, accentTone] = TONES[key];
  return { main: lobe(MAIN[key]), accent: lobe(ACCENT[key]), tone, accentTone };
}

export function areaOf(path: string): string {
  if (path.startsWith('/distributor/requests')) return 'requests';
  if (path.startsWith('/distributor')) return 'rotation';
  const first = path.split('/')[1] || 'home';
  return first in MAIN ? first : 'home';
}

export interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FIT_TURN: Record<string, number> = {
  home: 0.2,
  inventory: 0.5,
  replenishment: 0.1,
  orders: 0.7,
  suppliers: 0.4,
  rotation: 0.3,
  requests: 0.6,
};
const FIT_JITTER: Record<string, number[]> = {
  home: [1, 0.9, 1.06, 0.94, 1.1, 0.92, 1.04, 0.98],
  inventory: [0.96, 1.08, 0.9, 1.04, 0.95, 1.1, 0.92, 1.02],
  replenishment: [1.04, 0.92, 1.1, 0.9, 1.02, 0.96, 1.08, 0.94],
  orders: [0.92, 1.04, 0.98, 1.1, 0.9, 1.02, 0.96, 1.08],
  suppliers: [1.08, 0.95, 0.92, 1.04, 1.06, 0.9, 1.02, 0.97],
  rotation: [1, 0.94, 1.08, 0.92, 1.04, 0.98, 1.1, 0.9],
  requests: [0.94, 1.06, 1.02, 0.9, 1.08, 0.96, 0.92, 1.04],
};

/**
 * Coast fitted to the screen in CSS pixels: the lobe holds the key figure (anchor) with a margin,
 * leaves the window on the top and right edges, and never reaches below the hero or over its text.
 */
export function fitCoast(
  area: string,
  anchor: Anchor,
  width: number,
  bottom: number,
  left = 0,
): Coast & { showAccent: boolean } {
  const key = area in FIT_TURN ? area : 'home';
  const turn = FIT_TURN[key];
  const jitter = FIT_JITTER[key];
  const cx = anchor.x + anchor.w * 0.5;
  const cy = anchor.y + anchor.h * 0.5;
  const rx = anchor.w / 2 + 120;
  const ry = anchor.h / 2 + 110;
  const radii = jitter.map((j, i) => {
    const angle = turn + (i * Math.PI) / 4;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let r = j / Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
    // Points facing right or up reach past the window edge; nothing reaches below the hero.
    if (dx > 0.3 && dy <= 0.05) r = Math.max(r, (width + 140 - cx) / dx);
    if (dy < -0.3 && dx > -0.5) r = Math.max(r, (cy + 140) / -dy);
    if (dy > 0.05) r = Math.min(r, Math.max((bottom - cy) / dy, ry * 0.8));
    // Never across the column of the title and its text.
    if (dx < -0.2 && left > 0) r = Math.min(r, Math.max((cx - left) / -dx, rx * 0.6));
    return r;
  }) as LobeSpec['radii'];
  const [tone, accentTone] = TONES[key];
  const accent = lobe({ cx: width + 30, cy: bottom + 110, radii: [120, 95, 110, 100, 120, 100, 115, 95] });
  return { main: lobe({ cx, cy, radii, turn }), accent, tone, accentTone, showAccent: true };
}
