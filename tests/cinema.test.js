import test from 'node:test';
import assert from 'node:assert/strict';
import {auditoriums, blocked, defaults, loadPreferences, rowsFor, sceneStyle, seatInfo} from '../src/cinema/auditoriums.js';

test('every auditorium has five sections, unique seats and equipment locations', () => {
  for (const preset of Object.keys(auditoriums)) {
    const config = defaults(preset);
    const rows = rowsFor(preset);
    assert.equal(new Set(rows.map(row => row.label)).size, rows.length);
    assert.equal(new Set(rows.map(row => row.section)).size, 5);
    assert.equal(seatInfo(config), null);
    for (const row of rows) {
      for (let number = 1; number <= row.count; number++) {
        const seat = seatInfo({...config, seat: {row: row.label, number}});
        assert.equal(seat?.id ?? null, blocked(row, number) ? null : row.label + number);
      }
    }
  }
});

test('seat geometry and screen options reach the projection surface', () => {
  const config = defaults();
  const front = sceneStyle({...config, seat:{row:'L',number:5}});
  const back = sceneStyle({...config, seat:{row:'A',number:6}});
  assert.ok(parseFloat(front['--screen-span']) > parseFloat(back['--screen-span']));
  const left = sceneStyle({...config, seat:{row:'L',number:1}});
  const right = sceneStyle({...config, seat:{row:'L',number:9}});
  assert.equal(parseFloat(left['--screen-yaw']), -parseFloat(right['--screen-yaw']));
  assert.equal(front['--screen-yaw'], '0deg');
  const custom = sceneStyle({...config, width:20, height:10, motion:false, effects:false, fit:'cover'});
  assert.equal(custom['--screen-ratio'],2);
  assert.equal(custom['--room-time'],'0ms');
  assert.equal(custom['--wall-light'],0);
  assert.equal(custom['--picture-fit'],'cover');
});

test('saved preferences tolerate old, malformed and unavailable storage', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let raw;
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value: {getItem:() => raw}});
  try {
    for (raw of ['invalid', 'null', '{"preset":"absent"}']) assert.deepEqual(loadPreferences(), defaults());
    raw = JSON.stringify({...defaults('wide'), width:-50, seat:{row:'A', number:1}, motion:false});
    assert.equal(loadPreferences().width,6);
    assert.equal(loadPreferences().seat,null);
    assert.equal(loadPreferences().motion,false);
    const valid = {...defaults('private'),seat:{row:'C',number:3},effects:false};
    raw = JSON.stringify(valid);
    assert.deepEqual(loadPreferences(),valid);
    delete globalThis.localStorage;
    assert.deepEqual(loadPreferences(), defaults());
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
