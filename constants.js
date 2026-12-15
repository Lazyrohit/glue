// Shared physical dimensions of the simulated specimen (scene units).
export const DIM = {
  plaqueW: 4.6,
  plaqueD: 3.2,
  plaqueT: 0.36,
  bevel: 0.035,
  filmT: 0.05,
  trayW: 6.5,
  trayD: 4.9,
  trayTop: 0.17,
};

export const COLORS = {
  copper: 0xc87a43,
  copperLight: 0xf0b37a,
  copperDark: 0x7d4122,
  graphite: 0x232d39,
  teal: 0x69cfc0,
  amber: 0xe9a13b,
};

export const PRESETS = [
  { id: 'T-01', name: 'Ambient', index: 22, state: 0, note: 'AMBIENT · Interface visual unchanged. Bond remains locked.' },
  { id: 'T-02', name: 'Softening', index: 58, state: 1, note: 'SOFTENING · Adhesive film glows and micro-cells soften visually. Bond still locked.' },
  { id: 'T-03', name: 'Release', index: 94, state: 2, note: 'RELEASE READY · Interface visual authorizes a controlled lift. Bond may open.' },
];

export const STATE_COPY = [
  { name: 'BOND LOCKED', sub: 'Interface dormant · no load applied', level: '0%' },
  { name: 'SOFTENING', sub: 'Film responding visually · still locked', level: '50%' },
  { name: 'RELEASE READY', sub: 'Authorized · controlled lift permitted', level: '100%' },
];
