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
  nocturne: define('Dolby-Inspired Cinema', 2.0, 17, 20, 4, 237, 18, [[2,9],[2,11],[2,13],[2,13],[2,11]]),
  classic: define('Classic Cinema', 4/3, 12, 17, 1, 352, 42, [[2,7],[2,9],[2,11],[2,11],[3,9]]),
};

function legacyRows(preset) {
  const layout = auditoriums[preset].layout;
  let code = 65 + layout.reduce((sum, [rows]) => sum + rows, 0);
  return layout.flatMap(([rows, count], group) => Array.from({length: rows}, () => ({
    label: String.fromCharCode(--code), section: sections[group], count
  })));
}

const descending = (high, low) => Array.from({length: high - low + 1}, (_, index) => high - index);
const referenceBlocks = [descending(23,20), descending(19,6), descending(5,1)];

export function rowsFor(preset) {
  const rows = preset === 'standard'
    ? [...'MLKJIHGFEDC'].map(label => ({label, section: 'Silver', count:23}))
    : legacyRows(preset);
  return rows.map(row => {
    const wing = Math.max(1, Math.floor(row.count / 4));
    const blocks = preset === 'standard' ? referenceBlocks :
      [descending(row.count, row.count-wing+1), descending(row.count-wing, wing+1), descending(wing,1)];
    const groups = blocks.map(block => block.map(n => {
      if (preset === 'standard' && row.label === 'M' && (n > 15 || n < 3)) return null;
      if (preset === 'standard' && row.label === 'L' && n >= 16 && n <= 19) return null;
      return n;
    }));
    // Aisles occupy physical space in both the plan and camera coordinates.
    const slots = [...groups[0], null, null, ...groups[1], null, null, ...groups[2]];
    return {...row, groups, slots, rear: row.label === rows.at(-1).label};
  });
}

export function zoneFor(preset, row, number) {
  if (preset === 'standard' && row.label <= 'G' && row.groups[1].includes(number)) return 'Picture Perfect';
  return row.section;
}

export const lighting = {
  house: {name:'House lights', hue:null}, amber:{name:'Warm amber', hue:35},
  blue:{name:'Midnight blue', hue:218}, velvet:{name:'Velvet rose', hue:336}
};

// The back corners house the simulated projection booth.
export function blocked(row, number) {
  return row.rear && (number === 1 || number === row.count);
}

export function defaults(preset = 'standard') {
  const room = auditoriums[preset];
  return {preset, planVersion: 2, pitchScale:1, rake:.19, eyeHeight:1.17, tone:0, cues:0, quality:'auto', upholstery:'velvet', lighting: 'house', seat: null, width: room.width, height: +(room.width / room.ratio).toFixed(2),
    distance: room.distance, curve: room.curve, position: 0, light: room.light,
    walls: true, effects: true, motion: true, fit: 'contain'};
}

export const limits = {pitchScale:[.9,1.35],rake:[.12,.32],eyeHeight:[1.05,1.35],tone:[0,100],cues:[0,100],width: [6,24], height: [3,17], distance: [9,30], curve: [0,12], position: [-12,12], light: [0,100]};
export const storageKey = 'sn-cinema-preferences-v1';

export function seatInfo(config) {
  const rows = rowsFor(config.preset);
  const index = rows.findIndex(row => row.label === config.seat?.row);
  const row = rows[index];
  const number = config.seat?.number;
  if (!row || !Number.isInteger(number) || !row.slots.includes(number) || blocked(row, number)) return null;
  const lateral = 2 * row.slots.indexOf(number) / (row.slots.length - 1) - 1;
  const depth = index / (rows.length - 1);
  return {...row, section:zoneFor(config.preset, row, number), number, depth, lateral, id: row.label + number,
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
    if (['auto','high','balanced','performance'].includes(saved.quality)) config.quality=saved.quality;
    if (saved.upholstery==='leather') config.upholstery='leather';
    if (saved.fit === 'cover') config.fit = 'cover';
    if (Object.hasOwn(lighting, saved.lighting)) config.lighting = saved.lighting;
    if (saved.planVersion === 2) {
      if (seatInfo({...config, seat:saved.seat})) config.seat = saved.seat;
    } else if (saved.seat) {
      // Match the old ascending map by physical position, including retired rows A/B.
      const oldRows = legacyRows(config.preset);
      const i = oldRows.findIndex(r => r.label === saved.seat.row);
      const n = saved.seat.number;
      if (i >= 0 && Number.isInteger(n) && n >= 1 && n <= oldRows[i].count) {
        const rows = rowsFor(config.preset);
        const row = rows[Math.round(i * (rows.length - 1) / (oldRows.length - 1))];
        const x = (n - 1) / (oldRows[i].count - 1) * (row.slots.length - 1);
        const available = row.slots.filter(value => value && !blocked(row,value));
        const nearest = available.reduce((a,b) => Math.abs(row.slots.indexOf(a)-x) <= Math.abs(row.slots.indexOf(b)-x) ? a : b);
        config.seat = {row:row.label, number:nearest};
      }
    }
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
    '--hall-image': config.effects && config.walls && light > 0 ? 'var(--lit-hall)' : 'var(--dark-hall)',
    '--hall-pan': (-lateral * 4) + '%', '--hall-scale': 1.04 + (1-depth)*.16,
    '--house-brightness': .28 + light*.76,
    '--screen-span': span.toFixed(2) + 'cqw', '--screen-ratio': ratio,
    '--screen-bound': (82 * ratio) + 'cqh',
    '--screen-x': (-lateral * 4) + 'cqw', '--screen-y': (config.position + depth * 4 - 4) + 'cqh',
    '--screen-yaw': (lateral * 15) + 'deg', '--screen-pitch': ((.5 - depth) * 7) + 'deg',
    '--screen-curve': config.curve + '%', '--room-hue': lighting[config.lighting]?.hue ?? room.hue, '--room-light': light,
    '--wall-light': config.walls ? light : 0, '--seat-size': (12 + depth * 7) + 'cqw',
    '--seat-height': (5 + depth * 8) + 'cqh', '--picture-fit': config.fit,
    '--room-time': config.motion ? '240ms' : '0ms'
  };
}
