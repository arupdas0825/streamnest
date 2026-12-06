// Each section specifies its row count and number of seats per row, front to back.
const sections = ['Executive', 'Club', 'Royal', 'Premium', 'Standard'];
const define = (name, ratio, width, distance, curve, hue, light, layout) => ({
  name, ratio, width, distance, curve, hue, light, layout,
});

export const auditoriums = {
  standard: define('Standard Cinema', 16/9, 14, 18, 2, 192, 35, [[2,9],[2,11],[2,13],[3,13],[3,11]]),
  immersive: define('IMAX-Inspired Experience', 1.43, 20, 17, 9, 212, 38, [[2,11],[3,13],[3,15],[2,15],[2,13]]),
  premium: define('Premium Cinema', 1.85, 16, 18, 5, 264, 54, [[2,7],[2,9],[2,11],[2,11],[2,9]]),
  wide: define('UltraWide Cinema', 2.39, 20, 19, 8, 180, 42, [[2,11],[2,13],[2,15],[2,15],[2,13]]),
  private: define('Private Theatre', 16/10, 9, 12, 0, 32, 48, [[1,3],[1,5],[1,5],[1,7],[1,5]]),
  classic: define('Classic Cinema', 4/3, 12, 17, 1, 352, 42, [[2,7],[2,9],[2,11],[2,11],[3,9]]),
};

export function rowsFor(preset) {
  const layout = auditoriums[preset].layout;
  let code = 65 + layout.reduce((sum, [rows]) => sum + rows, 0);
  return layout.flatMap(([rows, count], group) => Array.from({length: rows}, () => ({
    label: String.fromCharCode(--code), section: sections[group], count
  })));
}

// The back corners house the simulated projection booth.
export function blocked(row, number) {
  return row.label === 'A' && (number === 1 || number === row.count);
}

export function defaults(preset = 'standard') {
  const room = auditoriums[preset];
  return {preset, seat: null, width: room.width, height: +(room.width / room.ratio).toFixed(2),
    distance: room.distance, curve: room.curve, position: 0, light: room.light,
    walls: true, effects: true, motion: true, fit: 'contain'};
}

export const limits = {width: [6,24], height: [3,17], distance: [9,30], curve: [0,12], position: [-12,12], light: [0,100]};
export const storageKey = 'sn-cinema-preferences-v1';

export function seatInfo(config) {
  const rows = rowsFor(config.preset);
  const index = rows.findIndex(row => row.label === config.seat?.row);
  const row = rows[index];
  const number = config.seat?.number;
  if (!row || !Number.isInteger(number) || number < 1 || number > row.count || blocked(row, number)) return null;
  const lateral = (number - (row.count + 1) / 2) / ((row.count - 1) / 2);
  const depth = index / (rows.length - 1);
  return {...row, number, depth, lateral, id: row.label + number,
    location: (depth < .33 ? 'Front' : depth > .67 ? 'Back' : 'Middle') + ' · ' +
      (lateral < -.2 ? 'Left' : lateral > .2 ? 'Right' : 'Centre')};
}

export function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || !Object.hasOwn(auditoriums, saved.preset)) return defaults();
    const config = defaults(saved.preset);
    for (const [key, [min, max]] of Object.entries(limits)) {
      if (Number.isFinite(saved[key])) config[key] = Math.max(min, Math.min(max, saved[key]));
    }
    for (const key of ['walls','effects','motion']) {
      if (typeof saved[key] === 'boolean') config[key] = saved[key];
    }
    if (saved.fit === 'cover') config.fit = 'cover';
    if (seatInfo({...config, seat: saved.seat})) config.seat = saved.seat;
    return config;
  } catch { return defaults(); }
}

export function sceneStyle(config) {
  const room = auditoriums[config.preset];
  const seat = seatInfo(config);
  const depth = seat?.depth ?? .5;
  const lateral = seat?.lateral ?? 0;
  const ratio = config.width / config.height;
  const scale = 18 / (config.distance * (.78 + depth * .54));
  const span = 101 * (1 - Math.exp(-config.width * scale / 10));
  const light = config.effects ? config.light / 100 : 0;
  return {
    '--screen-span': span.toFixed(2) + 'cqw', '--screen-ratio': ratio,
    '--screen-bound': (82 * ratio) + 'cqh',
    '--screen-x': (-lateral * 4) + 'cqw', '--screen-y': (config.position + depth * 4 - 4) + 'cqh',
    '--screen-yaw': (lateral * 15) + 'deg', '--screen-pitch': ((.5 - depth) * 7) + 'deg',
    '--screen-curve': config.curve + '%', '--room-hue': room.hue, '--room-light': light,
    '--wall-light': config.walls ? light : 0, '--seat-size': (12 + depth * 7) + 'cqw',
    '--seat-height': (5 + depth * 8) + 'cqh', '--picture-fit': config.fit,
    '--room-time': config.motion ? '240ms' : '0ms'
  };
}
