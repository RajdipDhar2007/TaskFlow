// Turns the single hex color the user picks in Settings into the full
// 50-900 shade ramp the UI needs, and writes each shade to the document as an
// "R G B" CSS variable so Tailwind's `rgb(var(--accent-500) / <alpha-value>)`
// classes (see tailwind.config.js) pick it up everywhere instantly — buttons,
// rings, progress bars, badges — without touching every component.

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mix(c1, c2, weight) {
  return {
    r: Math.round(c1.r * (1 - weight) + c2.r * weight),
    g: Math.round(c1.g * (1 - weight) + c2.g * weight),
    b: Math.round(c1.b * (1 - weight) + c2.b * weight),
  };
}

const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };

// Weight per shade relative to the base (500) color — tuned to roughly match
// the original static purple ramp's contrast steps.
const SHADE_WEIGHTS = {
  50: { toward: WHITE, weight: 0.92 },
  100: { toward: WHITE, weight: 0.82 },
  200: { toward: WHITE, weight: 0.62 },
  300: { toward: WHITE, weight: 0.42 },
  400: { toward: WHITE, weight: 0.18 },
  500: null,
  600: { toward: BLACK, weight: 0.14 },
  700: { toward: BLACK, weight: 0.28 },
  800: { toward: BLACK, weight: 0.42 },
  900: { toward: BLACK, weight: 0.56 },
};

export function applyAccentColor(hex) {
  if (!hex || typeof document === 'undefined') return;
  const base = hexToRgb(hex);
  const root = document.documentElement.style;
  Object.entries(SHADE_WEIGHTS).forEach(([shade, rule]) => {
    const c = rule ? mix(base, rule.toward, rule.weight) : base;
    root.setProperty(`--accent-${shade}`, `${c.r} ${c.g} ${c.b}`);
  });
  root.setProperty('--accent-rgb', `${base.r} ${base.g} ${base.b}`);
}
