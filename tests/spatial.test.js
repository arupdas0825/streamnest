import assert from 'node:assert/strict';
import test from 'node:test';
import {auditoriums,defaults} from '../src/cinema/auditoriums.js';
import {auditoriumGeometry,screenPoint,viewMetrics} from '../src/cinema/spatial.js';
test('all seat centres are unique and lie within calibrated walls',()=>{
  for(const preset of Object.keys(auditoriums)){
    const c=defaults(preset),g=auditoriumGeometry(c);
    assert.equal(new Set(g.seats.map(s=>s.x+','+s.z)).size,g.seats.length);
    for(const s of g.seats)assert.ok(Math.abs(s.x)+g.seatWidth/2<g.width/2 && s.z<g.length && s.eye<g.ceiling);
  }
});
test('centre seats subtend progressively smaller angles and side bearings are mirrored',()=>{
  const c={...defaults(),curve:0},g=auditoriumGeometry(c);
  const at=(row,n)=>viewMetrics(c,g,g.seats.find(s=>s.row===row && s.number===n));
  const [front,mid,back]=['M','G','C'].map(r=>at(r,12));
  assert.equal(Math.abs(front.yaw),0);
  assert.ok(Math.abs(front.horizontal-2*Math.atan(c.width/(2*g.first))*180/Math.PI)<1e-8);
  assert.ok(front.horizontal>mid.horizontal && mid.horizontal>back.horizontal);
  assert.ok(front.distance<mid.distance && mid.distance<back.distance);
  assert.equal(at('K',23).yaw,-at('K',1).yaw);
});
test('curved screen chord, sagitta, and normals match calibration',()=>{
  const c={...defaults(),curve:8},l=screenPoint(c,0),r=screenPoint(c,1);
  assert.ok(Math.abs(r.x-l.x-c.width)<1e-10);
  assert.ok(Math.abs(r.z-c.width*.08)<1e-10);
  assert.equal(screenPoint(c,.5).z,0);
  assert.ok(Math.abs(Math.hypot(r.nx,r.nz)-1)<1e-10 && r.nx<0);
});
