import React, {useCallback, useState} from 'react';
import {auditoriums, defaults, lighting, limits, sceneStyle, seatInfo} from './auditoriums.js';

import SpatialView, {GeometryReadout} from './SpatialView.jsx';
import {cue,unlockSound} from './roomAudio.js';
import SeatPlan from './SeatPlan.jsx';

/** @type {Array<[string, number]>} */
const shapes = [['16:9',16/9],['1.43:1',1.43],['1.85:1',1.85],['2.39:1',2.39],['16:10',1.6],['4:3',4/3]];
const fields = [
  ['pitchScale','Row spacing multiplier','×',.05], ['rake','Rise per row','m',.01], ['eyeHeight','Seated eye height','m',.01],
  ['tone','Room tone','%',1], ['cues','Interface sound','%',1], ['width','Screen width','m',.1], ['height','Screen height','m',.1], ['distance','Viewing distance','m',1],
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
      <label>Render quality<select value={config.quality} onChange={e=>update({quality:e.target.value})}>
        {['auto','performance','balanced','high'].map(q=><option key={q}>{q}</option>)}</select></label>
      <label>Seat finish<select value={config.upholstery} onChange={e=>update({upholstery:e.target.value})}>
        <option>velvet</option><option>leather</option></select></label>
      <label>Aspect ratio<select value={shape?.[1] ?? ''} onChange={e => setRatio(e.target.value)}>
        <option value="" disabled>Custom dimensions</option>{shapes.map(([name,value]) => <option key={name} value={value}>{name}</option>)}
      </select></label>
      <label>Video framing<select value={config.fit} onChange={e => update({fit: e.target.value})}>
        <option value="contain">Fit entire picture</option><option value="cover">Fill and crop edges</option>
      </select></label>
      {fields.map(([key,label,unit,step]) => <label key={key} className="cn-range"><span>{label} <output>{+config[key].toFixed(2)} {unit}</output></span>
        <input aria-label={label} type="range" min={limits[key][0]} max={limits[key][1]} step={step}
          disabled={key === 'light' && !config.effects} value={config[key]} onChange={e => {const value=Number(e.target.value);if((key==='tone'||key==='cues') && value)unlockSound();if(key==='cues')cue(value);update({[key]:value});}}/></label>)}
      {[['effects','Ambient effects'],['walls','Wall lighting'],['motion','Animate transitions']].map(([key,label]) =>
        <label className="cn-toggle" key={key}>{label}<input type="checkbox" checked={config[key]} disabled={key==='walls' && !config.effects}
          onChange={e => update({[key]: e.target.checked})}/></label>)}
    </div></details>;
}

export default function CinemaStudio({previewOnly, initial, title, canExit, onConfirm, onExit, onCancel}) {
  const [config, setConfig] = useState(initial);
  const [comparison,setComparison]=useState(null);
  const [map,setMap]=useState(true);
  const info = seatInfo(config);
  const update = useCallback(changes => setConfig(prev => ({...prev, ...changes})), []);
  const select = useCallback(seat => {cue(config.cues);update({seat});}, [config.cues,update]);
  function changeRoom(key) {
    const next = defaults(key);
    if (seatInfo({...next, seat:config.seat})) next.seat = config.seat;
    setConfig({...next, quality:config.quality,upholstery:config.upholstery,tone:config.tone,cues:config.cues, lighting:config.lighting, walls:config.walls, effects:config.effects, motion:config.motion, fit:config.fit});
  }
  return <div className="cinema-studio">
    <header className="cn-header"><div><p className="cn-kicker">Cinema environment</p><h2 id="cinema-dialog-title">Your screening room</h2></div>
      <button className="icon-btn" aria-label="Cancel cinema setup" onClick={onCancel}><span className="material-symbols-rounded" aria-hidden="true">close</span></button></header>
    <div className="cn-scroll">
      <div className="cn-preset"><label htmlFor="auditorium">Auditorium</label>
        <select id="auditorium" value={config.preset} onChange={e => changeRoom(e.target.value)}>
          {Object.entries(auditoriums).map(([key,room]) => <option key={key} value={key}>{room.name}</option>)}
        </select><p>Simulated screen formats for local playback.</p></div>
      <div className="studio-grid">
        <SeatPlan preset={config.preset} seat={config.seat} select={select}/>
        <aside className="cn-sidebar">
          <section className="cn-panel preview-panel"><div className="cn-panel-head"><h3>View from your seat</h3></div>
            <div className="view-switch"><button aria-pressed={map} onClick={()=>setMap(true)}>3D seating map</button><button aria-pressed={!map} onClick={()=>setMap(false)}>Seat view</button></div>
            <div className="room-scene preview-room" style={sceneStyle(config)}>
              <div className="projection-frame"><div className="projection-poster"><span>{title}</span></div></div>
              <SpatialView config={config} map={map} onPick={select}/>
            </div>
            <GeometryReadout config={config}/>
            {info && <button className="cn-link compare-seat" onClick={()=>setComparison(config)}>Pin this view to compare</button>}
            {comparison && <details className="seat-comparison" open><summary>Pinned · {auditoriums[comparison.preset].name}</summary>
              <GeometryReadout config={comparison}/><button className="cn-link" onClick={()=>setComparison(null)}>Clear comparison</button></details>}
            <div className="seat-summary" aria-live="polite">
              <strong>{info ? info.section + ' · ' + info.id : 'Choose a seat on the map'}</strong>
              <span>{info ? 'Row ' + info.label + ' · Seat ' + info.number + ' · ' + info.location : 'Previewing the centre of the auditorium'}</span>
            </div>
            <button className="cn-link" disabled={!info} onClick={() => select(null)}>Reset selection</button>
          </section>
          <fieldset className="cn-panel house-palette"><legend>House lighting</legend>
            {Object.entries(lighting).map(([key,look]) => <button key={key} type="button" aria-pressed={config.lighting===key}
              onClick={() => update({lighting:key, effects:true})}><i style={{background: 'hsl('+(look.hue ?? auditoriums[config.preset].hue)+' 45% 67%)'}}/>{look.name}</button>)}
          </fieldset>
          <ScreenSettings config={config} update={update}/>
          {canExit && <button className="quiet-button" onClick={onExit}>Exit Cinema Experience</button>}
        </aside>
      </div>
    </div>
    <footer className="cn-footer"><div><small>{info ? info.section + ' · Seat ' + info.id : 'Selected film'}</small><strong>{title}</strong></div>
      <button className="btn-primary" disabled={!info} onClick={() => onConfirm(config)}>
        <span aria-hidden="true" className="material-symbols-rounded">play_arrow</span>{previewOnly ? 'Save cinema setup' : 'Enter Theatre'}</button></footer>
  </div>;
}
