// Simulated dimensions in metres. X points right, Y up, Z from screen towards booth.
import {rowsFor, blocked, zoneFor} from './auditoriums.js';

export function auditoriumGeometry(c) {
  const rows = rowsFor(c.preset);
  const luxury = ['premium','private'].includes(c.preset);
  const spacing = luxury ? .92 : .66, pitch = (luxury ? 1.6 : 1.18)*c.pitchScale;
  const rise = c.rake * (c.preset === 'immersive' ? 1.3 : 1);
  const first = Math.max(3,c.distance - pitch*(rows.length-1)/2);
  const centreY = Math.max(.8,1.35+c.position*.12) + c.height/2;
  const seats = rows.flatMap((row,i) => row.slots.flatMap((number,col) => {
    if (!number) return [];
    const x=(col-(row.slots.length-1)/2)*spacing, y=i*rise, z=first+i*pitch;
    return [{row:row.label,number,x,y,z,eye:y+c.eyeHeight,disabled:blocked(row,number),
      category:c.preset==='private'?'Private Suite':luxury?'Recliner':c.preset==='standard'?['Executive','Club','Royal','Premium','Standard'][Math.min(4,Math.floor(i*5/rows.length))]:zoneFor(c.preset,row,number)}];
  }));
  return {seats,rows,pitch,rise,first,spacing,seatWidth:spacing*.84,seatDepth:luxury?.95:.78,
    width:Math.max(c.width+3,Math.max(...seats.map(s=>Math.abs(s.x)))*2+3.5),
    length:first+rows.length*pitch+2,ceiling:Math.max(centreY+c.height/2+1.2,rows.length*rise+3.4),centreY};
}

// Circular arc with chord width and sagitta (percentage of chord width).
export function screenPoint(c,u) {
  const half=c.width/2, sag=c.width*c.curve/100;
  if (!sag) return {x:(2*u-1)*half,z:0,nx:0,nz:1};
  const radius=(half*half+sag*sag)/(2*sag), t=(2*u-1)*Math.asin(half/radius);
  return {x:radius*Math.sin(t),z:radius*(1-Math.cos(t)),nx:-Math.sin(t),nz:Math.cos(t)};
}
const deg=r=>r*180/Math.PI;
export function viewMetrics(c,g,s) {
  const dy=g.centreY-s.eye, planar=Math.hypot(s.x,s.z);
  const left=screenPoint(c,0),right=screenPoint(c,1);
  const bearing=p=>Math.atan2(p.x-s.x,s.z-p.z);
  const horizontal=deg(bearing(right)-bearing(left));
  const vertical=deg(Math.atan2(dy+c.height/2,planar)-Math.atan2(dy-c.height/2,planar));
  // Fraction of projected panel area visible from this eye, relative to a
  // face-on panel at the same distance. Sample the local normal along the arc.
  let incidence=0;
  for(let i=0;i<24;i++){
    const p=screenPoint(c,(i+.5)/24),dx=s.x-p.x,dz=s.z-p.z;
    incidence+=Math.max(0,(p.nx*dx+p.nz*dz)/Math.hypot(dx,dy,dz));
  }
  return {incidence:incidence/24,yaw:deg(Math.atan2(-s.x,s.z)),tilt:deg(Math.atan2(dy,planar)),distance:Math.hypot(planar,dy),
    horizontal,vertical,offset:Math.abs(s.x)};
}
