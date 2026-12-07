import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {auditoriumGeometry,screenPoint,viewMetrics} from './spatial.js';
import {lighting,auditoriums} from './auditoriums.js';

export function renderHall(host,c,video,map,onPick,onHint) {
  const g=auditoriumGeometry(c), scene=new T.Scene(), camera=new T.PerspectiveCamera(56,1,.05,200);
  let selected=g.seats.find(s=>s.row===c.seat?.row && s.number===c.seat?.number) || g.seats[Math.floor(g.seats.length/2)];
  const renderer=new T.WebGLRenderer({antialias:c.quality!=='performance',powerPreference:'low-power'});
  const canvas=renderer.domElement;host.prepend(canvas);
  const low=c.quality==='performance'||(c.quality==='auto' && (innerWidth<700 || navigator.hardwareConcurrency<=4));
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:c.quality==='high'?2:1.5));
  renderer.shadowMap.enabled=c.quality==='high';renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene.background=new T.Color(0x12131b);
  const resources=new Set(), keep=o=>(resources.add(o),o);
  if(c.quality==='high'){
    const studio=new RoomEnvironment(), pmrem=new T.PMREMGenerator(renderer);
    scene.environment=keep(pmrem.fromScene(studio,.06)).texture;scene.environmentIntensity=.22;
    studio.dispose();pmrem.dispose();
  }
  const box=keep(new T.BoxGeometry()), rounded=keep(new RoundedBoxGeometry(1,1,1,c.quality==='high'?2:1,.13));
  const mat=(color,roughness=.86)=>keep(new T.MeshStandardMaterial({color,roughness}));
  const shell=mat(0x39343a),wood=mat(0x735849),metal=mat(0x303039,.34),carpet=mat(0x51404a);
  const velvet=mat(c.upholstery==='leather'?0x614439:0x804458,c.upholstery==='leather'?.41:.93);
  const weave=document.createElement('canvas');weave.width=weave.height=32;
  const ctx=weave.getContext('2d');ctx.fillStyle='#ddd';ctx.fillRect(0,0,32,32);
  ctx.fillStyle='#aaa';for(let i=0;i<32;i+=3){ctx.fillRect(i,0,1,32);ctx.fillRect(0,i,32,1);}
  const grain=keep(new T.CanvasTexture(weave));grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(9,8);
  for(const m of [carpet,shell,velvet]){m.bumpMap=grain;m.bumpScale=.007;}
  const batches=new Map();
  function part(m,x,y,z,w,h,d,geo=box,tilt=0,color=null){
    const key=m.uuid+geo.uuid;
    if(!batches.has(key)) batches.set(key,{m,geo,parts:[]});
    const obj=new T.Object3D();obj.position.set(x,y,z);obj.rotation.x=tilt;obj.scale.set(w,h,d);obj.updateMatrix();
    batches.get(key).parts.push({matrix:obj.matrix,color});
  }
  const W=g.width,L=g.length,H=g.ceiling;
  const tint=new T.Color().setHSL((lighting[c.lighting]?.hue??auditoriums[c.preset].hue)/360,.45,.62);
  const lamp=keep(new T.MeshBasicMaterial({color:tint})),exit=keep(new T.MeshBasicMaterial({color:0x78cb9d}));
  part(carpet,0,-.12,L/2,W,.24,L);
  for(let i=0;i<g.rows.length;i++){
    const z=g.first+i*g.pitch, height=.08+i*g.rise;
    part(carpet,0,height/2-.08,z,W,height,g.pitch);
    for(const sign of [-1,1])part(lamp,sign*(W/2-.42),height-.073,z,.12,.012,.35);
  }
  if(!map){
    part(shell,0,H/2,-.35,W,H,.45);part(shell,0,H/2,L,W,H,.25);part(shell,0,H,L/2,W,.2,L);
    for(let z=1;z<L;z+=2){
      part(metal,0,H-.12,z,W,.21,.22);
      for(const scale of [-.32,0,.32])part(shell,W*scale,H-.19,z+.65,W*.29,.11,1.34,rounded);
      for(const sign of [-1,1]){
        part(shell,sign*W/2,H/2,z,.25,H,1.99);
        part(wood,sign*(W/2-.16),H/2,z,.09,H,.12);
        if(c.effects && c.walls)part(lamp,sign*(W/2-.23),H*.55,z,.05,H*.22,.055);
      }
    }
    const signCanvas=document.createElement('canvas');signCanvas.width=128;signCanvas.height=40;
    const pen=signCanvas.getContext('2d');pen.fillStyle='#1f503d';pen.fillRect(0,0,128,40);
    pen.fillStyle='#dcffed';pen.font='bold 28px sans-serif';pen.textAlign='center';pen.fillText('EXIT',64,30);
    const signMat=keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(signCanvas))}));
    const signGeo=keep(new T.PlaneGeometry(.86,.27));
    for(const sign of [-1,1]){
      const marker=new T.Mesh(signGeo,signMat);marker.position.set(sign*(W/2-.35),2.45,2);
      marker.rotation.y=-sign*Math.PI/2;scene.add(marker);
      part(wood,sign*(W/2-.2),1.1,2,.12,2.2,1.05);
      part(exit,sign*(W/2-.3),2.45,2,.08,.18,.55);
    }
  }
  let pickMesh;
  const seam=mat(c.upholstery==='leather'?0x835f50:0x996273);
  const silhouette=mat(0x211c21);

  const backs=velvet.clone();keep(backs);backs.color.set(0xffffff);
  for(const s of g.seats){
    const {x,y,z}=s,w=g.seatWidth,d=g.seatDepth;
    const color=map && s===selected && c.seat?0x50dbdf:s.disabled?0x55555a:velvet.color;
    part(backs,x,y+.79,z+.31,w,.89,.20,rounded,.085,color);
    part(silhouette,x,y+.025,z,w*1.05,.036,d*1.18,rounded);
    part(velvet,x,y+.96,z+.235,w*.87,.45,.16,rounded,.09);
    if(!low){
      part(seam,x,y+.77,z+.185,w*.73,.009,.016,rounded);
      part(velvet,x,y+.89,z+.408,w*.87,.47,.09,rounded,.085);
    }
    part(velvet,x,y+.48,z-.03,w,.20,d,rounded);
    part(metal,x,y+.23,z,w*.63,.42,d*.65);
    for(const sign of [-1,1])part(metal,x+sign*w*.53,y+.69,z,.09,.13,d*.83,rounded);
  }
  for(const {m,geo,parts} of batches.values()){
    const mesh=new T.InstancedMesh(geo,m,parts.length);keep(mesh);
    parts.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);if(p.color!==null)mesh.setColorAt(i,new T.Color(p.color));});
    scene.add(mesh);mesh.receiveShadow=true;mesh.castShadow=m===backs;
    if(m===backs)pickMesh=mesh;
  }
  // Use a separate, unrendered hit volume so cushions and armrests are selectable too.
  const hits=new T.InstancedMesh(box,metal,g.seats.length);keep(hits);
  g.seats.forEach((s,i)=>{
    const o=new T.Object3D();o.position.set(s.x,s.y+.66,s.z);o.scale.set(g.spacing*.98,1.25,g.seatDepth);
    o.updateMatrix();hits.setMatrixAt(i,o.matrix);
  });
  function surface(width,height,material,behind){
    const geo=keep(new T.PlaneGeometry(width,height,48,1)), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const p=screenPoint({...c,width},geo.attributes.uv.getX(i));pos.setXYZ(i,p.x,pos.getY(i),p.z+behind);}
    geo.computeVertexNormals();const mesh=new T.Mesh(geo,material);mesh.position.y=g.centreY;scene.add(mesh);
  }
  surface(c.width+.24,c.height+.24,metal,-.10);
  let projection=keep(new T.MeshBasicMaterial({color:0xcbdef1}));
  if(video){
    const tex=keep(new T.VideoTexture(video));tex.colorSpace=T.SRGBColorSpace;
    projection=keep(new T.ShaderMaterial({uniforms:{movie:{value:tex},fit:{value:new T.Vector2(1,1)},brightness:{value:1}},
      vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D movie;uniform vec2 fit;uniform float brightness;varying vec2 uv0;void main(){vec2 p=(uv0-.5)*fit+.5;gl_FragColor=any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)))?vec4(0.,0.,0.,1.):texture2D(movie,p);gl_FragColor.rgb*=brightness;\n#include <colorspace_fragment>\n}'}));
  }
  surface(c.width,c.height,projection,0);
  const ambient=new T.HemisphereLight(0xffead7,0x706377,1);scene.add(ambient);
  const key=new T.DirectionalLight(0xd9e3ff,2);key.position.set(-2,g.centreY+1,1);key.target.position.set(0,1,L*.65);scene.add(key,key.target);
  key.castShadow=renderer.shadowMap.enabled;Object.assign(key.shadow.camera,{left:-W,right:W,top:L,bottom:-L,far:100});key.shadow.camera.updateProjectionMatrix();
  const house=new T.PointLight(tint,100,50);house.position.set(0,H-1,L*.6);scene.add(house);
  let orbit=.18,elev=.84,zoom=1,yaw=0,pitch=0,drag=null,raf=0,frame=0,dead=false;
  const motion=c.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start=performance.now(),enter=!!video&&motion,level=1;
  const ready=()=>host.dispatchEvent(new CustomEvent('spatial-ready'));
  const eye=new T.Vector3(selected.x,selected.eye,selected.z),target=new T.Vector3(0,g.centreY,0);
  const routeStart=new T.Vector3(selected.x<0?-W/2+.8:W/2-.8,selected.eye+.55,Math.min(L-.6,selected.z+2*g.pitch));
  const aisleEnd=routeStart.clone();aisleEnd.z=selected.z-.42;
  let costlyFrames=0, slideStart=null;const previousEye=new T.Vector3();
  function draw(){
    raf=0;if(dead||document.hidden)return;
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    const size=new T.Vector2();renderer.getSize(size);if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    if(map){
      const radius=Math.max(L,W/camera.aspect)*1.06*zoom;
      camera.position.set(radius*Math.sin(orbit)*Math.cos(elev),radius*Math.sin(elev),L*.52+radius*Math.cos(orbit)*Math.cos(elev));camera.lookAt(0,0,L*.52);
    }else{
      const t=Math.min(1,(performance.now()-start)/980);
      camera.position.copy(eye);
      if(enter){if(t<.5)camera.position.lerpVectors(routeStart,aisleEnd,t*2);else camera.position.lerpVectors(aisleEnd,eye,(t-.5)*2);if(t===1){enter=false;ready();}}
      if(slideStart!==null){const progress=Math.min(1,(performance.now()-slideStart)/380);camera.position.lerpVectors(previousEye,eye,progress*progress*(3-2*progress));if(progress===1)slideStart=null;}
      camera.lookAt(target);camera.rotateY(yaw);camera.rotateX(pitch);
    }
    const desired=c.effects?(video&&!video.paused&&!video.ended?.18:.65)+c.light/120:.22;
    level=motion?T.MathUtils.lerp(level,desired,.12):desired;
    ambient.intensity=map?1.7:.22+level;house.intensity=map?190:level*165;key.intensity=map?2:1.15;
    if(video?.videoWidth){const r=(video.videoWidth/video.videoHeight)/(c.width/c.height);
      projection.uniforms.brightness.value=Number(video.style.filter.match(/brightness\(([.\d]+)\)/)?.[1] ?? 1);
      const f=projection.uniforms.fit.value;
      if((r>1)===(c.fit==='contain'))f.set(1,r);else f.set(1/r,1);}
    const before=performance.now();
    renderer.render(scene,camera);
    if(c.quality==='auto' && video && !video.paused){
      costlyFrames=performance.now()-before>24 ? costlyFrames+1 : Math.max(0,costlyFrames-1);
      if(costlyFrames>=8){renderer.setPixelRatio(Math.max(.7,renderer.getPixelRatio()*.85));costlyFrames=0;}
    }
    if(enter||slideStart!==null||Math.abs(level-desired)>.005||video&&!video.paused&&!video.requestVideoFrameCallback)invalidate();
  }
  function invalidate(){if(!raf&&!dead&&!document.hidden)raf=requestAnimationFrame(draw);}
  function nextFrame(){invalidate();if(!dead&&video?.requestVideoFrameCallback)frame=video.requestVideoFrameCallback(nextFrame);}
  const ray=new T.Raycaster();
  function hit(e){
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
    const found=ray.intersectObject(hits)[0];return found && g.seats[found.instanceId];
  }
  function down(e){drag={x:e.clientX,y:e.clientY,total:0};canvas.setPointerCapture(e.pointerId);}
  function move(e){if(!drag){if(map){const s=hit(e);onHint(s?s.row+s.number+' · '+s.category+' · '+viewMetrics(c,g,s).distance.toFixed(1)+' m':'');}return;}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY,total:drag.total+Math.abs(dx)+Math.abs(dy)};
    if(map){orbit-=dx*.009;elev=T.MathUtils.clamp(elev+dy*.006,.35,1.52);}else{yaw=T.MathUtils.clamp(yaw-dx*.005,-.85,.85);pitch=T.MathUtils.clamp(pitch-dy*.005,-.5,.5);}invalidate();}
  function up(e){if(map&&drag?.total<6){const s=hit(e);if(s&&!s.disabled)onPick({row:s.row,number:s.number});}drag=null;}
  function wheel(e){if(map){e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.48,1.5);invalidate();}}
  function command(e){if(e.detail==='reset'){yaw=pitch=0;orbit=.18;elev=.84;zoom=1;}else if(e.detail==='in')zoom=Math.max(.48,zoom*.82);else if(e.detail==='out')zoom=Math.min(1.5,zoom*1.22);enter=false;ready();invalidate();}
  const events=[[canvas,'pointerdown',down],[canvas,'pointermove',move],[canvas,'pointerup',up],[canvas,'pointercancel',()=>{drag=null;}],[canvas,'wheel',wheel],[host,'camera',command],[document,'visibilitychange',invalidate]];
  if(video)for(const name of ['play','pause','ended','loadeddata','seeked','resize'])events.push([video,name,invalidate]);
  events.forEach(([el,name,fn])=>el.addEventListener(name,fn,{passive:false}));
  const resize=new ResizeObserver(invalidate);resize.observe(host);nextFrame();if(!enter)ready();
  const dispose=()=>{dead=true;resize.disconnect();events.forEach(([el,name,fn])=>el.removeEventListener(name,fn));cancelAnimationFrame(raf);if(frame)video.cancelVideoFrameCallback(frame);
    key.shadow.dispose();resources.forEach(o=>o.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();};
  dispose.select = seat => {
    const next=g.seats.find(s=>s.row===seat?.row && s.number===seat?.number);
    if(!next || next===selected)return;
    pickMesh.setColorAt(g.seats.indexOf(selected),velvet.color);
    selected=next;
    if(map)pickMesh.setColorAt(g.seats.indexOf(next),new T.Color(0x50dbdf));
    pickMesh.instanceColor.needsUpdate=true;
    if(!map && motion){previousEye.copy(camera.position);slideStart=performance.now();}
    eye.set(next.x,next.eye,next.z);yaw=pitch=0;
    invalidate();
  };
  return dispose;
}
