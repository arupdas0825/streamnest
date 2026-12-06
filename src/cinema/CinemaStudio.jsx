import React, {memo, useCallback, useMemo, useState} from 'react';
import {auditoriums, blocked, defaults, limits, rowsFor, sceneStyle, seatInfo} from './auditoriums.js';

const SeatMap = memo(function SeatMap({preset, seat, select}) {
  const rows = useMemo(() => rowsFor(preset), [preset]);
  function navigate(event, rowIndex, number) {
    const rowsByKey = {ArrowDown: 1, ArrowUp: -1};
    const seatsByKey = {ArrowRight: 1, ArrowLeft: -1};
    if (!(event.key in rowsByKey || event.key in seatsByKey)) return;
    event.preventDefault();
    const nextRow = rows[Math.max(0, Math.min(rows.length - 1, rowIndex + (rowsByKey[event.key] || 0)))];
    const nextNumber = Math.max(1, Math.min(nextRow.count, number + (seatsByKey[event.key] || 0)));
    if (!blocked(nextRow, nextNumber)) document.getElementById('chair-' + nextRow.label + nextNumber)?.focus();
  }
  return <section className="cn-panel seating-panel" aria-labelledby="map-heading">
    <div className="cn-panel-head"><h3 id="map-heading">Choose your seat</h3><span>{rows.length} rows</span></div>
    <div className="map-scroll" role="region" aria-label="Auditorium map, scroll horizontally on smaller screens" tabIndex="0">
      <div className="seat-map" style={{'--columns': Math.max(...rows.map(row => row.count))}}>
        <div className="screen-arc"><span>Screen</span></div>
        {rows.map((row, i) => <React.Fragment key={row.label}>
          {rows[i - 1]?.section !== row.section && <div className="seat-section">{row.section}</div>}
          <div className="seat-row">
            <span className="row-letter">{row.label}</span>
            {Array.from({length: row.count}, (_, index) => {
              const n = index + 1, chosen = seat?.row === row.label && seat.number === n;
              const disabled = blocked(row, n);
              return <button key={n} type="button" id={'chair-' + row.label + n} className={'seat' + (index === Math.ceil(row.count / 2) ? ' after-aisle' : '')}
                aria-label={row.section + ', row ' + row.label + ', seat ' + n + (disabled ? ', projection equipment' : '')}
                disabled={disabled} aria-pressed={chosen} onKeyDown={e => navigate(e, i, n)}
                onClick={() => select(chosen ? null : {row: row.label, number: n})}><span>{n}</span></button>;
            })}
            <span aria-hidden="true" className="row-letter">{row.label}</span>
          </div>
        </React.Fragment>)}
      </div>
    </div>
    <div className="seat-legend"><span><i/>Available</span><span><i className="picked"/>Selected</span><span><i className="unavailable"/>Unavailable · equipment</span></div>
  </section>;
});

const shapes = [['16:9',16/9],['1.43:1',1.43],['1.85:1',1.85],['2.39:1',2.39],['16:10',1.6],['4:3',4/3]];
const fields = [
  ['width','Screen width','m',.1], ['height','Screen height','m',.1], ['distance','Viewing distance','m',1],
  ['curve','Screen curvature','%',1], ['position','Vertical position','%',1], ['light','Ambient light','%',1]
];

function ScreenSettings({config, update}) {
  const shape = shapes.find(([,value]) => Math.abs(config.width / config.height - value) < .003);
  function setRatio(value) {
    const ratio = Number(value);
    const w = Math.max(limits.height[0] * ratio, Math.min(config.width, limits.height[1] * ratio));
    update({width: +w.toFixed(2), height: +(w / ratio).toFixed(2)});
  }
  return <details className="cn-panel screen-settings"><summary>Screen &amp; ambience</summary>
    <div className="tuning">
      <label>Aspect ratio<select value={shape?.[1] ?? ''} onChange={e => setRatio(e.target.value)}>
        <option value="" disabled>Custom dimensions</option>{shapes.map(([name,value]) => <option key={name} value={value}>{name}</option>)}
      </select></label>
      <label>Video framing<select value={config.fit} onChange={e => update({fit: e.target.value})}>
        <option value="contain">Fit entire picture</option><option value="cover">Fill and crop edges</option>
      </select></label>
      {fields.map(([key,label,unit,step]) => <label key={key} className="cn-range"><span>{label} <output>{+config[key].toFixed(2)} {unit}</output></span>
        <input aria-label={label} type="range" min={limits[key][0]} max={limits[key][1]} step={step}
          disabled={key === 'light' && !config.effects} value={config[key]} onChange={e => update({[key]:Number(e.target.value)})}/></label>)}
      {[['effects','Ambient effects'],['walls','Wall lighting'],['motion','Animate transitions']].map(([key,label]) =>
        <label className="cn-toggle" key={key}>{label}<input type="checkbox" checked={config[key]} disabled={key==='walls' && !config.effects}
          onChange={e => update({[key]: e.target.checked})}/></label>)}
    </div></details>;
}

export default function CinemaStudio({initial, title, canExit, onConfirm, onExit, onCancel}) {
  const [config, setConfig] = useState(initial);
  const info = seatInfo(config);
  const update = useCallback(changes => setConfig(prev => ({...prev, ...changes})), []);
  const select = useCallback(seat => update({seat}), [update]);
  function changeRoom(key) {
    const next = defaults(key);
    if (seatInfo({...next, seat:config.seat})) next.seat = config.seat;
    setConfig({...next, walls:config.walls, effects:config.effects, motion:config.motion, fit:config.fit});
  }
  return <div className="cinema-studio">
    <header className="cn-header"><div><p className="cn-kicker">Cinema environment</p><h2 id="cinema-dialog-title">Set up your theatre</h2></div>
      <button className="icon-btn" aria-label="Cancel cinema setup" onClick={onCancel}><span className="material-symbols-rounded" aria-hidden="true">close</span></button></header>
    <div className="cn-scroll">
      <div className="cn-preset"><label htmlFor="auditorium">Auditorium</label>
        <select id="auditorium" value={config.preset} onChange={e => changeRoom(e.target.value)}>
          {Object.entries(auditoriums).map(([key,room]) => <option key={key} value={key}>{room.name}</option>)}
        </select><p>Simulated screen formats for local playback.</p></div>
      <div className="studio-grid">
        <SeatMap preset={config.preset} seat={config.seat} select={select}/>
        <aside className="cn-sidebar">
          <section className="cn-panel preview-panel"><div className="cn-panel-head"><h3>View from your seat</h3></div>
            <div className="room-scene preview-room" style={sceneStyle(config)} aria-hidden="true">
              <div className="projection-frame"><div className="projection-chart"><span>STREAMNEST</span></div></div>
            </div>
            <div className="seat-summary" aria-live="polite">
              <strong>{info ? info.section + ' · ' + info.id : 'Choose a seat on the map'}</strong>
              <span>{info ? 'Row ' + info.label + ' · Seat ' + info.number + ' · ' + info.location : 'Previewing the centre of the auditorium'}</span>
            </div>
            <button className="cn-link" disabled={!info} onClick={() => select(null)}>Reset selection</button>
          </section>
          <ScreenSettings config={config} update={update}/>
          {canExit && <button className="quiet-button" onClick={onExit}>Exit Cinema Experience</button>}
        </aside>
      </div>
    </div>
    <footer className="cn-footer"><div><small>{info ? info.section + ' · Seat ' + info.id : 'Selected film'}</small><strong>{title}</strong></div>
      <button className="btn-primary" disabled={!info} onClick={() => onConfirm(config)}>
        <span aria-hidden="true" className="material-symbols-rounded">play_arrow</span>Enter Theatre</button></footer>
  </div>;
}
