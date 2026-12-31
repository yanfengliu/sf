// What Coit Tower is made of: raw concrete with a coat of white cement, tiles on the roof, brown steel round the windows. The marks in the concrete are drawn by the kind `cast` in ../material.js.
import { STY, plain, win } from '../styles.js';
export const CON = 0xc3beb3, LINTEL = 0xbab5a9, STEEL = 0x857b6d, TILE = 0x91594a, DOOR = 0x59564f; // colours in even light

// pour: height of one filling of the forms; at: height of one of the joints between two fillings; board: width of the boards (below 0 they lie), deep: how far their marks stand out; panel: length of a sheet of the form; tone: how much the parts differ; coat: grain of the cement;
// flute: width of a hollow, dirt gathers in its middle; under: ledges from which rain carries dirt [height, how far down]; foot: [height, height of the damp band, strength]; run: strength of the dirt below ledges; top: dirt on what lies flat; ties: plugged holes of the ties.
const cast = (name, { pour = 1.7, at = 0, board = 0, deep = 0.001, panel = 0, tone = 0.06, coat = 1, flute = 0, under = [], foot = [0, 1, 0], run = 0.6, top = 0.5, ties = 0, weather = [0.07, 0.03, 0.07, 0] }) => plain(name, 'cast', { weather, more: [pour, at, board, deep, panel, tone, coat, flute, ...[...under.flat(), 0, 1, 0, 1, 0, 1, 0, 1].slice(0, 8), ...foot, run, top, ties, 0, 0] });
cast('coit-wall', { pour: 1.143, at: 95.15, board: -0.143, deep: 0.0011, panel: 2.44, tone: 0.075, under: [[95.13, 1.5], [91.7, 0.45]], foot: [91.0, 0.42, 0.5], run: 0.38, ties: 0.7 });
cast('coit-lintel', { pour: 0.77, at: 95.92, board: 0.143, deep: 0.0011, panel: 1.22, tone: 0.07, under: [[96.71, 1.35], [97.94, 2.1], [98.6, 0.6]], run: 0.62, top: 0.55, ties: 0.6 });
cast('coit-column', { pour: 3.6, at: 91.7, tone: 0.05, coat: 1.3, flute: 0.1433, under: [[95.14, 0.8]], foot: [91.72, 0.3, 0.5], run: 0.4 });
cast('coit-base', { pour: 1.1, at: 95.55, board: -0.143, deep: 0.0013, panel: 2.44, tone: 0.075, under: [[99.95, 2.6], [101, 0.6]], foot: [95.55, 0.45, 0.62], run: 0.66, top: 0.6, ties: 0.7 });
cast('coit-shaft', { pour: 1.7, at: 125.81, board: 0.11345, deep: 0.0010, panel: 1.3614, tone: 0.07, flute: 1.3614, under: [[128.84, 5.5], [128.09, 2.4]], foot: [101, 0.7, 0.42], run: 0.7, top: 0.5, ties: 0.35 });
cast('coit-crown', { pour: 1.53, at: 129.25, board: 0.143, deep: 0.0010, panel: 2.36, tone: 0.06, under: [[143.2, 1.9], [139.14, 1.5], [137.2, 1.7], [130.34, 0.9]], foot: [129.2, 0.6, 0.5], run: 0.8, top: 0.6, ties: 0.4 });
plain('coit-tile', 'brick', { joint: [0.236, 0.158, 0.011, 0.55], weather: [0.42, 0, 0.3, 0] });
// Glass between steel bars: one leaf is four panes high, the row above it one pane. The bars painted here stand where window3() (steel.js) puts real ones for a near lens.
win('coit-glass', { cell: [0.55, 2.34], open: [0, 0, 1, 1], depth: 0.004, panes: [1, 4], bar: [0, 0.026], glass: '#14181a', shine: 0.34, frame: '#5f574c', blinds: 0, passage: 0.9, tilt: 0.02, rough: 0.055, kind: 'metal', weather: [0.03, 0, 0, 0] });
// Afar a whole third of a front: five posts, six rows.
win('coit-bay', { cell: [2.7, 3.43], open: [0.02, 0.02, 0.98, 0.98], depth: 0.05, panes: [4, 6], bar: [0.09, 0.05], glass: '#15191b', shine: 0.32, frame: '#5f574c', blinds: 0, passage: 0.9, tilt: 0.01, rough: 0.08, kind: 'metal', weather: [0.03, 0, 0, 0] });
win('coit-balusters', { cell: [0.238, 0.66], open: [0.24, 0, 0.76, 1], depth: 0.16, glass: '#3a3732', frame: '#8a867c', blinds: 0, lit: 0, rough: 0.8, kind: 'concrete', weather: [0.07, 0, 0, 0] });
export const S = { wall: STY['coit-wall'], lintel: STY['coit-lintel'], column: STY['coit-column'], base: STY['coit-base'], shaft: STY['coit-shaft'], crown: STY['coit-crown'], tile: STY['coit-tile'], glass: STY['coit-glass'], bay: STY['coit-bay'], balusters: STY['coit-balusters'], metal: STY.smooth, dark: STY.dark, pane: STY.glass };
