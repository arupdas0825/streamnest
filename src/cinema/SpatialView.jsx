import React,{useEffect,useRef,useState} from 'react';
import {auditoriumGeometry,viewMetrics} from './spatial.js';

export default function SpatialView({config,video=null,map=false,onPick=null,onReady=null}){
  const ref=useRef(null), engine=useRef(null),latest=useRef(config),pick=useRef(onPick),ready=useRef(onReady);ready.current=onReady;
  latest.current=config;pick.current=onPick;
  const [failed,fail]=useState(false),[hint,setHint]=useState(''),[look,setLook]=useState(false);
  const signature=JSON.stringify({...config,seat:null});
  useEffect(()=>{
    const host=ref.current;let closed=false;
    const entered=()=>ready.current?.();host.addEventListener('spatial-ready',entered);
    const lost=()=>{if(!closed){closed=true;engine.current?.();engine.current=null;fail(true);entered();}};
    host.addEventListener('webglcontextlost',lost,true);
    fail(false);
    import('./renderHall.js').then(({renderHall})=>{
      if(!closed)engine.current=renderHall(host,latest.current,video,map,s=>pick.current?.(s),setHint);
    }).catch(lost);
    return ()=>{closed=true;host.removeEventListener('spatial-ready',entered);host.removeEventListener('webglcontextlost',lost,true);engine.current?.();engine.current=null;};
  },[signature,video,map]);
  useEffect(()=>{engine.current?.select(config.seat);},[config.seat]);
  const command=detail=>ref.current.dispatchEvent(new CustomEvent('camera',{detail}));
  return <div className={'spatial-view '+(video?'movie-view ':'')+(look?'look-enabled':'')} ref={ref}>
    {failed ? <span className="spatial-note">Standard view · 3D unavailable</span> :
    <div className="spatial-tools">
      {video && <button onClick={()=>setLook(!look)} aria-pressed={look}>Look around</button>}
      {map && <><button aria-label="Zoom in" onClick={()=>command('in')}>＋</button><button aria-label="Zoom out" onClick={()=>command('out')}>−</button></>}
      <button onClick={()=>command('reset')}>{video?'Face screen / skip entry':'Reset view'}</button>
    </div>}
    {map && hint && <span className="spatial-note">{hint}</span>}
  </div>;
}

export function GeometryReadout({config}){
  if(!config.seat)return null;
  const g=auditoriumGeometry(config),s=g.seats.find(s=>s.row===config.seat.row && s.number===config.seat.number);
  if(!s)return null;
  const m=viewMetrics(config,g,s);
  return <div className="geometry-readout"><strong>{s.category} · {s.row}{s.number}</strong>
    <span>Eye to screen {m.distance.toFixed(1)} m · Axis offset {m.offset.toFixed(1)} m</span>
    <span>Yaw {m.yaw.toFixed(1)}° · Tilt {m.tilt.toFixed(1)}°</span>
    <span>Screen angle {m.horizontal.toFixed(1)}° × {m.vertical.toFixed(1)}°</span>
    <span>Projected face area {Math.round(m.incidence*100)}%</span>
    <small>Simulated dimensions in metres</small></div>;
}
