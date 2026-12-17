import {PlayerCondition,Movement} from './player.js';
import {readSettings,writeSettings,renderScale} from './settings.js';
import {searchPoint,hearingRange} from './ai.js';
import {FrameMeter} from './performance.js';
import {noticeAsset,impactAsset} from './assets.js';
import {LightingDirector,doorCoordinates,markerPosition,hingeLeaves,hingeAngle,hingeBlocked,collectCells} from './immersion.js';

import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const condition=new PlayerCondition(), motion=new Movement(), meter=new FrameMeter();let sprintAllowed=false;const touchDevice=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&/iPhone|iPad|Android/i.test(navigator.userAgent);let prefs={};try{prefs=readSettings(localStorage)}catch{};const scene=new T.Scene();scene.background=new T.Color(0x0b1115);scene.fog=new T.FogExp2(0x0b1115,.075);const camera=new T.PerspectiveCamera(75,innerWidth/innerHeight,.06,80);camera.rotation.order='YXZ';const renderer=new T.WebGLRenderer({antialias:!touchDevice});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);const ambient=new T.AmbientLight(0x9caabf,.11);scene.add(ambient);const solids=[],desks=[],items=[],lights=[];const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85});function box(x,y,z,w,h,d,c,solid=false){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);scene.add(m);if(solid)solids.push({x,z,w,d});return m}function wall(x,z,w,d){box(x,1.65,z,w,3.3,d,0x49515a,true)}box(0,-.12,0,30,.24,34,0x353b40);box(0,3.4,0,30,.2,34,0x555b60);wall(-15,0,.3,34);wall(15,0,.3,34);wall(0,-17,30,.3);wall(0,17,30,.3);for(let x=-12;x<=12;x+=3)for(let z=-15;z<=15;z+=3){box(x,.008,z,.018,.012,3,0x252a30);box(x,.009,z,3,.012,.018,0x252a30)}
// Side rooms with open doorways
// Continuous side-room wall segments are built from explicit doorway intervals below.
for(const side of [-1,1])for(const z of [-6,6])wall(side*12,z,6,.2);
for(let x of [-5,0,5])for(let z of [-8,-2,4,10]){box(x,.83,z,2.8,.15,1.35,0x665c50,true);for(let dx of [-1.2,1.2])for(let dz of [-.5,.5])box(x+dx,.4,z+dz,.12,.8,.12,0x30343a);box(x,1.25,z-.35,.85,.55,.12,0x15191d);box(x,1.25,z-.28,.75,.43,.02,0x354c59);box(x,.95,z+.2,.65,.04,.23,0x22272c);box(x,.48,z+1.15,.65,.12,.65,0x242b32);box(x,.85,z+1.42,.65,.65,.12,0x242b32);box(x,1.12,z-.65,2.8,.48,.09,0x505b63);desks.push({x,z,w:2.8,d:1.35})}
for(let x of [-12,0,12])for(let z of [-12,-4,4,12]){let l=new T.PointLight(0xc8e0ef,16,13,1.6);l.position.set(x,3.05,z);scene.add(l);lights.push(l);box(x,3.25,z,1.8,.07,.32,0xb3c5c9)}
function sign(text,x,y,z){let c=document.createElement('canvas');c.width=512;c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#152525';ctx.fillRect(0,0,512,128);ctx.fillStyle='#b8e9c7';ctx.font='bold 42px Arial';ctx.textAlign='center';ctx.fillText(text,256,80);let m=new T.Mesh(new T.PlaneGeometry(3,.75),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));m.position.set(x,y,z);scene.add(m)}
box(0,1.5,-16.7,3,3,.18,0x171c22);const doorL=box(-.78,1.5,-16.55,1.4,3,.12,0x60676e),doorR=box(.78,1.5,-16.55,1.4,3,.12,0x60676e);sign('ELEVATOR',0,2.95,-16.4);const officeGate=box(12,1.35,16.7,2.4,2.7,.2,0x31463d);let exitLight=new T.PointLight(0x39ff88,6,6);exitLight.position.set(12,2.8,15.8);scene.add(exitLight);let exitSign=new T.Mesh(new T.PlaneGeometry(2.4,.5),new T.MeshBasicMaterial({color:0x43a875,side:T.DoubleSide}));exitSign.position.set(12,2.95,16.5);scene.add(exitSign);
// Distinct collectible models, same positions and interaction radius.
function relicMesh(group,geometry,material,x=0,y=0,z=0){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);group.add(m);return m;}
const brass=new T.MeshStandardMaterial({color:0xb68a43,metalness:.7,roughness:.36,emissive:0x49300b,emissiveIntensity:.32});
const steel=new T.MeshStandardMaterial({color:0x84949c,metalness:.65,roughness:.32,emissive:0x25343c,emissiveIntensity:.35});
const redMetal=new T.MeshStandardMaterial({color:0x933b2b,metalness:.45,roughness:.48,emissive:0x48160b,emissiveIntensity:.4});
for(let [x,z,name,kind] of [[-12,-12,'Antique key','key'],[12,-1,'Engraved shield','shield'],[-12,12,'Valve wheel','wheel']]){box(x,.45,z,2,.9,1,0x424b53,true);let m=new T.Group();m.position.set(x,1.19,z);scene.add(m);let model=new T.Group();m.add(model);
if(kind==='key'){relicMesh(model,new T.TorusGeometry(.115,.035,10,24),brass,0,.18);relicMesh(model,new T.BoxGeometry(.065,.36,.065),brass,0,-.08);relicMesh(model,new T.BoxGeometry(.16,.065,.065),brass,.055,-.23);relicMesh(model,new T.BoxGeometry(.11,.06,.065),brass,.04,-.12);}
if(kind==='shield'){let shape=new T.Shape();shape.moveTo(-.22,.22);shape.lineTo(.22,.22);shape.lineTo(.19,-.06);shape.quadraticCurveTo(.14,-.19,0,-.28);shape.quadraticCurveTo(-.14,-.19,-.19,-.06);shape.closePath();relicMesh(model,new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.018,bevelThickness:.015,bevelSegments:2,steps:1}),steel);let crest=relicMesh(model,new T.OctahedronGeometry(.10),brass,0,.02,.075);crest.scale.set(.65,1.35,.25);for(let i of [-1,1])relicMesh(model,new T.SphereGeometry(.025,8,6),brass,i*.15,.15,.065);}
if(kind==='wheel'){relicMesh(model,new T.TorusGeometry(.21,.035,12,32),redMetal);relicMesh(model,new T.CylinderGeometry(.065,.065,.08,16),steel).rotation.x=Math.PI/2;for(let i=0;i<5;i++){let a=i*Math.PI*2/5;let spoke=relicMesh(model,new T.BoxGeometry(.035,.19,.045),redMetal,Math.sin(a)*.10,Math.cos(a)*.10,0);spoke.rotation.z=-a;}}
items.push({x,z,name,m,got:false});}
// Shuffle the three relics between existing pedestals each run.
const locations=items.map(i=>({x:i.x,z:i.z}));for(let i=locations.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[locations[i],locations[j]]=[locations[j],locations[i]]}items.forEach((i,k)=>{Object.assign(i,locations[k]);i.m.position.x=i.x;i.m.position.z=i.z});
const enemy=new T.Group();const black=mat(0x010102);function part(g,x,y,z){let m=new T.Mesh(g,black);m.position.set(x,y,z);enemy.add(m)}part(new T.SphereGeometry(.23,12,8),0,2.55,0);part(new T.CapsuleGeometry(.28,1.05,4,8),0,1.65,0);for(let s of [-1,1]){part(new T.CapsuleGeometry(.09,1.05,4,8),s*.38,1.5,0);part(new T.CapsuleGeometry(.12,.95,4,8),s*.17,.58,0)}scene.add(enemy);enemy.position.set(0,0,-15.5);const flash=new T.SpotLight(0xe1e9ff,32,22,.48,.6,1.3);camera.add(flash);flash.position.set(.15,-.15,0);flash.target.position.set(0,0,-1);camera.add(flash.target);scene.add(camera);camera.position.set(0,1.65,14);
// Visual layer only: no changes to solids, navigation or player interaction.
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
flash.castShadow=true;flash.shadow.mapSize.set(1024,1024);flash.shadow.bias=-.0003;flash.shadow.normalBias=.025;flash.shadow.camera.near=.15;flash.shadow.camera.far=22;
function texture(kind){let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d'),im=g.createImageData(256,256);let seed=123;function r(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}for(let y=0;y<256;y++)for(let x=0;x<256;x++){let v=kind==='wood'?150+20*Math.sin(y*.32+4*Math.sin(x*.025))+12*r():kind==='metal'?155+18*r()+9*Math.sin(y*2):kind==='carpet'?100+35*r()+12*((x+y)%2):185+14*r();let i=(y*256+x)*4;im.data[i]=v;im.data[i+1]=kind==='wood'?v*.78:v;im.data[i+2]=kind==='wood'?v*.56:v;im.data[i+3]=255}g.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const wood=texture('wood'),metal=texture('metal'),carpet=texture('carpet'),plaster=texture('wall');
const fixtures=[];for(const m of [...scene.children]){if(!m.isMesh||m.geometry.type!=='BoxGeometry')continue;let {width:w,height:h,depth:d}=m.geometry.parameters;let col=m.material.color.getHex();m.receiveShadow=true;m.castShadow=h>.1&&m.position.y>0&&m.position.y<3; if(col===0x353b40){let t=carpet.clone();t.repeat.set(20,20);t.needsUpdate=true;m.material.map=t;m.material.color.setHex(0x8b9296)}else if(col===0x49515a||col===0x555b60){let t=plaster.clone();t.repeat.set(Math.max(1,w/2),Math.max(1,h/2));t.needsUpdate=true;m.material.map=t;m.material.color.setHex(0x9a9da0)}else if(col===0x665c50){m.material.map=wood;m.material.color.setHex(0xc1a181)}else if(col===0x60676e){m.material.map=metal;m.material.metalness=.65;m.material.roughness=.36;m.material.color.setHex(0xb4bbc0)}else if(col===0xb3c5c9){m.material.emissive.setHex(0xc8e0ef);fixtures.push(m)}else if(col===0x354c59){let c=document.createElement('canvas');c.width=256;c.height=144;let g=c.getContext('2d');g.fillStyle='#14232e';g.fillRect(0,0,256,144);g.fillStyle='#344955';g.fillRect(8,9,240,12);for(let i=0;i<9;i++){g.fillStyle=i%3?'#49616b':'#72919b';g.fillRect(18,32+i*10,80+(i*31)%130,3)}m.material.map=new T.CanvasTexture(c);m.material.color.setHex(0xffffff)}}
function deco(x,y,z,w,h,d,c){let m=box(x,y,z,w,h,d,c);m.receiveShadow=true;m.castShadow=true;return m}
function cyl(x,y,z,r,h,c){let m=new T.Mesh(new T.CylinderGeometry(r,r,h,16),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
for(let x of [-5,0,5])for(let z of [-8,-2,4,10]){deco(x,1.01,z-.35,.32,.045,.24,0x20252a);deco(x,1.07,z-.35,.065,.18,.065,0x22272a);let kb=new T.InstancedMesh(new T.BoxGeometry(.035,.012,.035),mat(0x55595b),52);for(let i=0;i<4;i++)for(let j=0;j<13;j++)kb.setMatrixAt(i*13+j,new T.Matrix4().makeTranslation(x-.28+j*.045,.977,z+.115+i*.045));scene.add(kb);deco(x+.48,.96,z+.2,.11,.035,.17,0x20252a);cyl(x-.93,1.01,z+.15,.085,.19,0xb8b4a8);deco(x+.9,.93,z-.15,.32,.035,.42,0x9a9b91);deco(x+.9,.955,z-.15,.28,.015,.38,0xd2d0c4);cyl(x,.23,z+1.15,.055,.4,0x33383d);for(let k=0;k<5;k++){let a=k*Math.PI*2/5;let m=deco(x+Math.sin(a)*.18,.09,z+1.15+Math.cos(a)*.18,.045,.055,.37,0x353a3d);m.rotation.y=a;cyl(x+Math.sin(a)*.34,.055,z+1.15+Math.cos(a)*.34,.055,.07,0x191c20)}for(let side of [-1,1]){deco(x+side*.37,.65,z+1.15,.07,.3,.07,0x25292c);deco(x+side*.37,.81,z+1.15,.09,.07,.38,0x25292c)}}
for(let x of [-12,0,12])for(let z of [-12,-4,4,12])deco(x,3.29,z,1.96,.06,.44,0x30363b);
for(let x of [-14.8,14.8])deco(x,.08,0,.045,.16,33.5,0x35383a);for(let z of [-16.8,16.8])deco(0,.08,z,29.5,.16,.045,0x35383a);
for(let x of [-1.56,1.56])deco(x,1.5,-16.43,.12,3,.12,0x777d81);deco(0,3.03,-16.43,3.2,.12,.12,0x777d81);deco(1.95,1.35,-16.65,.18,.42,.08,0x777d81);let call=deco(1.95,1.35,-16.59,.07,.07,.035,0x98b3a8);call.material.emissive.setHex(0x335544);
// Face remains featureless; reshape the existing silhouette without touching its root.
// Creature visual rig: enemy root and its navigation remain untouched.
enemy.clear();const shade=new T.MeshBasicMaterial({color:0x020203});const rig=new T.Group();enemy.add(rig);
function limb(parent,points,r){let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));let mesh=new T.Mesh(new T.TubeGeometry(curve,18,r,8,false),shade);mesh.castShadow=true;parent.add(mesh);return mesh;}
function mass(parent,x,y,z,sx,sy,sz){let m=new T.Mesh(new T.SphereGeometry(1,20,12),shade);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
mass(rig,0,1.94,0,.29,.63,.17);mass(rig,0,2.72,.035,.17,.29,.15);limb(rig,[[0,2.2,0],[0,2.48,0],[0,2.6,.03]],.095);
const arms=[],legs=[];for(let side of [-1,1]){let arm=new T.Group();arm.position.set(side*.25,2.27,0);rig.add(arm);arms.push(arm);limb(arm,[[0,0,0],[side*.22,-.42,.02],[side*.29,-.82,-.04],[side*.23,-1.55,.07]],.065);for(let j=0;j<4;j++){let x=side*.23+(j-1.5)*.035;limb(arm,[[x,-1.52,.07],[x+side*.035,-1.68,.09],[x+side*.015,-1.82,.15]],.015);}let leg=new T.Group();leg.position.set(side*.14,1.48,0);rig.add(leg);legs.push(leg);limb(leg,[[0,0,0],[side*.055,-.65,.04],[side*.08,-1.35,0]],.075);mass(leg,side*.08,-1.39,.08,.085,.06,.17);}
const eyes=new T.Group();rig.add(eyes);const eyeMat=new T.MeshBasicMaterial({color:0xff1305,fog:false});for(let side of [-1,1]){let m=new T.Mesh(new T.SphereGeometry(.034,12,8),eyeMat);m.position.set(side*.067,2.77,.166);m.scale.set(1.35,.65,.65);eyes.add(m);}
function cloudTexture(red=false){let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d');let grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,red?'rgba(255,20,0,.85)':'rgba(0,0,0,.85)');grad.addColorStop(.35,red?'rgba(255,0,0,.35)':'rgba(3,4,7,.55)');grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);}
const smokeTex=cloudTexture(),glowTex=cloudTexture(true);for(let side of [-1,1]){let m=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(side*.067,2.77,.18);m.scale.set(.22,.22,1);eyes.add(m);}eyes.visible=false;
const smoke=[];for(let i=0;i<80;i++){let m=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:.6}));rig.add(m);smoke.push(m);}
let stride=0;function animateCreature(dt,t,moving,dark){stride+=dt*(moving?5.5:1.1);rig.position.y=.075*Math.sin(t*2.1);rig.rotation.x=moving&&mode==='hunt'?.20:.075+.065*Math.sin(t*1.2);rig.rotation.z=.075*Math.sin(t*1.7);arms.forEach((a,i)=>{a.rotation.x=Math.sin(stride+i*Math.PI)*(moving?.34:.075);a.rotation.z=Math.sin(t*1.4+i)*.055;});legs.forEach((a,i)=>a.rotation.x=Math.sin(stride+i*Math.PI+Math.PI)*(moving?.31:.025));eyes.visible=dark||mode==='hunt';for(let i=0;i<smoke.length;i++){let p=smoke[i],f=(i*.173+t*.22)%1,a=i*2.399+t*(.7+i%3*.12);let y=.12+f*2.85,r=.18+.57*Math.sin(f*Math.PI)+.07*Math.sin(t*3+i);p.position.set(Math.cos(a)*r,y,Math.sin(a)*r-.10);let size=.48+.83*Math.sin(f*Math.PI);p.scale.set(size,size*1.65,1);p.material.opacity=.39+.43*Math.sin(f*Math.PI);}}
let hideDesk=null,hideReturn=null,scanUntil=-1,scanReady=0,noticeUntil=0;let keys={},yaw=0,pitch=0,hidden=false,crouch=false,active=false,ended=false,count=0,elapsed=0,alert=0,way=0;const menu=document.querySelector('#menu'),hud=document.querySelector('#hud'),hint=document.querySelector('#hint'),status=document.querySelector('#status');let audio,osc,gain,pan,dreadAt=0,beatAt=0,stepAt=0,enemyStepAt=0;function sound(){if(audio)return;audio=new AudioContext();master=audio.createGain();master.gain.value=volume;master.connect(audio.destination);osc=audio.createOscillator();gain=audio.createGain();osc.type='sine';osc.frequency.value=48;gain.gain.value=.025;pan=audio.createStereoPanner();osc.connect(gain).connect(pan).connect(master);osc.start()}document.querySelector('#start').onclick=()=>{if(ended){location.reload();return}if(elapsed===0)saveStage(0);sound();audio.resume();startInput()};document.addEventListener('pointerlockchange',()=>{active=document.pointerLockElement===renderer.domElement&&!ended;menu.style.display=active?'none':'grid';if(!active){keys={};updateContinue();if(!ended&&elapsed>0){menu.querySelector('h1').textContent='PAUSED';document.querySelector('#start').textContent='RESUME'}if(audio)audio.suspend()}else if(audio)audio.resume()});document.addEventListener('mousemove',e=>{if(active){yaw-=e.movementX*.002*Number($('#sens').value)/100;pitch=Math.max(-1.4,Math.min(1.4,pitch-e.movementY*.002*Number($('#sens').value)/100));camera.rotation.set(pitch,yaw,0)}});function dist(x,z){return Math.hypot(camera.position.x-x,camera.position.z-z)}function finish(win){ended=true;active=false;if(!mobile)document.exitPointerLock();else syncTouch();menu.style.display='grid';menu.querySelector('h1').textContent=win?'ESCAPED':'FOUND YOU';status.textContent=win?'The beacon answered. The building is behind you. The night is over.':'The shadow found you. Continue from the start of your current chapter.';if(win){saveStage(0);status.textContent+=' • Campaign complete • '+Math.floor(elapsed/60)+'m '+Math.floor(elapsed%60)+'s';}document.querySelector('#start').textContent='PLAY AGAIN';updateContinue();if(gain)gain.gain.value=0}document.addEventListener('keydown',e=>{keys[e.code]=true;if(!active||e.repeat||!introDone)return;if(e.code==='KeyC'&&!hidden)crouch=!crouch;if(e.code==='KeyF')flash.visible=!flash.visible;if(e.code==='KeyE'){if(chapter===2){basementInteract();return}if(hidden){let spots=[hideReturn,...[[-1.85,0],[1.85,0],[0,1.15],[0,-1.15]].map(([x,z])=>({x:hideDesk.x+x,z:hideDesk.z+z}))];let p=spots.find(p=>p&&!blocked(p.x,p.z)&&Math.hypot(p.x-enemy.position.x,p.z-enemy.position.z)>.9)||spots.find(p=>p&&!blocked(p.x,p.z));if(p){camera.position.x=p.x;camera.position.z=p.z;hidden=false;hideDesk=null;}return}let item=items.find(i=>!i.got&&dist(i.x,i.z)<2.2);if(item){item.got=true;item.m.visible=false;count++;return}if(dist(12,15.8)<2.3&&count===3){enterBasement();return}let d=nearDesk();if(d){hideReturn={x:camera.position.x,z:camera.position.z};hideDesk=d;hidden=true;camera.position.x=d.x;camera.position.z=d.z;camera.position.y=.38;}}});document.addEventListener('keyup',e=>keys[e.code]=false);function nearDesk(){return desks.map(d=>({d,v:Math.hypot(Math.max(0,Math.abs(camera.position.x-d.x)-d.w/2),Math.max(0,Math.abs(camera.position.z-d.z)-d.d/2))})).filter(q=>q.v<.85).sort((a,b)=>a.v-b.v)[0]?.d}function blocked(x,z,r=.25){return solids.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}function clear(ax,az,bx,bz){let n=Math.ceil(Math.hypot(bx-ax,bz-az)*4);for(let i=1;i<n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n,.02))return false;return true}// Sight uses full-height walls, not desktop collision footprints.
function sightClear(ax,az,bx,bz,low){let n=Math.ceil(Math.hypot(bx-ax,bz-az)*8);for(let i=1;i<n;i++){let x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(doorBlocked(x,z)||solids.some(b=>{let desk=desks.some(q=>q.x===b.x&&q.z===b.z);let pedestal=b.w===2&&b.d===1;return (!b.window||low)&&(!desk&&!pedestal||low)&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2}))return false;}return true;}
// Navigation grid with A* routing around furniture and walls.
const nodes=new Map(),cell=.5;const key=(x,z)=>x+','+z;
for(let x=-14;x<=14;x+=cell)for(let z=-16;z<=16;z+=cell)if(!blocked(x,z,.25))nodes.set(key(x,z),{x,z});
function nearest(x,z){let best=null,d=Infinity;for(const n of nodes.values()){let v=Math.hypot(n.x-x,n.z-z);if(v<d){d=v;best=n}}return best}
function navPlan(grid,x,z,tx,tz,staticBlocked){
 const closed=currentDoors().filter(d=>!d.exit&&d.progress<.72);
 const pass=(a,b,r=.25)=>!staticBlocked(a,b,r)&&!closed.some(d=>{const {u,v}=doorCoordinates(d,a,b);return Math.abs(u)<d.width/2+r&&Math.abs(v)<.06+r});
 const segment=(ax,az,bx,bz,r=.25)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.1));for(let i=1;i<=n;i++)if(!pass(ax+(bx-ax)*i/n,az+(bz-az)*i/n,r))return false;return true};
 let start=null,sd=Infinity;
 for(const p of grid.values()){const d=Math.hypot(p.x-x,p.z-z);if(d<sd&&d<=2&&pass(p.x,p.z)&&segment(x,z,p.x,p.z,.18)){start=p;sd=d}}
 if(!start)return [];
 const queue=[start],prev=new Map([[start,null]]);let best=start,bd=Math.hypot(start.x-tx,start.z-tz),far=start,fd=0;
 for(let i=0;i<queue.length;i++){const p=queue[i],d=Math.hypot(p.x-tx,p.z-tz),walk=Math.hypot(p.x-x,p.z-z);if(d<bd){best=p;bd=d}if(walk>fd){far=p;fd=walk}if(d<.26)break;
  for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const q=grid.get(key(p.x+dx,p.z+dz));if(q&&!prev.has(q)&&pass(q.x,q.z)&&pass(p.x+dx/2,p.z+dz/2)){prev.set(q,p);queue.push(q)}}
 }
 // If an inaccessible goal would leave the creature standing at a wall, patrol within its reachable area.
 if(bd>.65&&Math.hypot(best.x-x,best.z-z)<1.25&&fd>2)best=far;
 const out=[];for(let p=best;p;p=prev.get(p))out.push(p);return out.reverse();
}
function route(x,z,tx,tz){return navPlan(nodes,x,z,tx,tz,blocked)}
const rand=(a,b)=>a+Math.random()*(b-a);let path=[],goal=null,mode='roam',wait=0,decision=0,repath=0,lastKnown=null,wasAware=false,stuck=0;const candidates=[...nodes.values()];
let blackout=false,nextBlackout=rand(18,32),restoreAt=0;let lastRegion=-1;
const regions=[[-6,-11],[6,-11],[-6,1],[6,1],[-6,13],[6,13],[0,13],[-12,-1],[12,11]];
function chooseGoal(){let e=enemy.position;let order=regions.map((_,i)=>i).filter(i=>i!==lastRegion).sort(()=>Math.random()-.5);for(let i of order){let [x,z]=regions[i];let q=nearest(x+rand(-1,1),z+rand(-1,1));if(!q||Math.hypot(q.x-e.x,q.z-e.z)<5)continue;let p=route(e.x,e.z,q.x,q.z);if(p.length>2){goal=p[p.length-1];path=p;lastRegion=i;mode='roam';decision=rand(7,18);return}}goal=null;path=[];wait=.3;}
function pulse(freq,volume,duration,position=0){if(!audio||audio.state!=='running')return;let o=audio.createOscillator(),g=audio.createGain(),p=audio.createStereoPanner(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*.55),t+duration);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+duration);p.pan.value=position;o.connect(g).connect(p).connect(master);o.start(t);o.stop(t+duration+.01)}
function noise(volume,duration,position=0,cutoff=450){if(!audio||audio.state!=='running')return;let n=Math.floor(audio.sampleRate*duration),buf=audio.createBuffer(1,n,audio.sampleRate),v=buf.getChannelData(0);for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);let src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),p=audio.createStereoPanner();src.buffer=buf;f.type='lowpass';f.frequency.value=cutoff;g.gain.value=volume;p.pan.value=position;src.connect(f).connect(g).connect(p).connect(master);src.start()}
for(let z of [-13,-7,-1,5,11]){for(let side of [-1,1]){let x=side*14.78;box(x,1.8,z,.08,1.05,2.4,0x18232b);box(x-side*.06,1.8,z,.035,.93,2.26,0x263d49);for(let dz of [-.75,0,.75])box(x-side*.09,1.8,z+dz,.035,.93,.025,0x68747a);}}for(let z=-15;z<=15;z+=3)box(0,3.22,z,29.5,.035,.025,0x30383c);for(let x=-12;x<=12;x+=3)box(x,3.22,0,.025,.035,33.5,0x30383c);
const scanPanel=document.querySelector('#scanner'),scanCtx=document.querySelector('#scanCanvas').getContext('2d'),notice=document.querySelector('#notice');let nextEvent=12+Math.random()*10;let introDone=false,introStage=0;enemy.visible=false;flash.visible=false;function intro(){let t=elapsed;let stage=t<2?0:t<4?1:t<6?2:t<9?3:4;if(stage!==introStage){introStage=stage;if(stage===1){pulse(660,.12,.55);notice.textContent="ELEVATOR ARRIVING";}if(stage===2){noise(.19,1.5,0,900);pulse(48,.15,1.7);}if(stage===3){noise(.22,.6,0,1700);pulse(32,.23,2);enemy.visible=true;}if(stage===4){introDone=true;keys={};blackout=false;nextBlackout=elapsed+rand(12,24);flash.visible=false;notice.textContent="DO NOT LET IT SEE YOU";noticeUntil=elapsed+3;}}let f=Math.max(0,Math.min(1,(t-4)/2));doorL.position.x=-.78-1.42*f;doorR.position.x=.78+1.42*f;blackout=t>=6&&t<9;enemy.position.z=-16.15+Math.max(0,Math.min(1,(t-6)/3))*2.15;enemy.rotation.y=0;if(introDone){goal={x:0,z:-10};path=route(enemy.position.x,enemy.position.z,goal.x,goal.z);wait=0;stuck=0;repath=0;decision=8;mode='roam';}animateCreature(.016,t,stage===3,blackout);for(let i=0;i<lights.length;i++){lights[i].intensity=blackout?0:stage===2&&!flashSafe&&Math.random()<.35?1:8.5;fixtures[i].material.emissiveIntensity=blackout?0:lights[i].intensity/16;}ambient.intensity=blackout?.035:.11;exitLight.intensity=blackout?.7:6;hint.textContent=stage===0?"Late again. The office is empty.":stage===1?"Who called the elevator?":stage===2?"Something is wrong.":"Stay quiet.";if(!introDone)noticeUntil=elapsed+1;}function drawScanner(){}

const basement=new T.Group();scene.add(basement);basement.visible=false;
const basementSolids=[];function bBox(x,y,z,w,h,d,c,solid=false){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);basement.add(m);m.receiveShadow=true;m.castShadow=h>.2;if(solid)basementSolids.push({x,z,w,d});return m;}
const B=60; bBox(0,-.15,B,24,.3,28,0x454647);bBox(0,3.3,B,24,.2,28,0x34383b);for(let x of [-12,12])bBox(x,1.5,B,.3,3,28,0x44484b,true);for(let z of [46,74])bBox(0,1.5,z,24,3,.3,0x44484b,true);

const bLights=[];for(let z of [49,56,64,71]){let l=new T.PointLight(0xd4a67a,13,10,1.6);l.position.set(0,2.9,z);basement.add(l);l.intensity=0;bLights.push(l);bBox(0,3.12,z,1.8,.1,.25,0xbca990);for(let x of [-7,7]){bBox(x,1.5,z,.65,3,.65,0x77736b,true);bBox(x,.55,z,.69,.35,.69,0xb49a35);}}
for(let z of [52,62,70])for(let x of [-9,9]){bBox(x,.55,z,2.8,1.1,3.4,0x303a40,true);bBox(x,1.25,z-.3,2.4,.65,1.8,0x18252c);for(let dx of [-1.3,1.3])for(let dz of [-1,1])bBox(x+dx,.36,z+dz,.22,.65,.65,0x111111);}
for(let x of [-10,10])for(let z=48;z<74;z+=2)bBox(x,.015,z,.08,.025,1.3,0xa59b72);
const panels=[{x:-5,z:50,on:false},{x:5,z:60,on:false},{x:-5,z:70,on:false}];for(const p of panels){bBox(p.x,.7,p.z,.65,1.4,.55,0x515b60,true);p.lamp=bBox(p.x,1.1,p.z+.29,.22,.18,.04,0x991e15);p.lamp.material.emissive.setHex(0x991e15);}
const gate=bBox(0,1.5,46.25,4,3,.18,0x344c42);const gateLamp=new T.PointLight(0x36dd88,8,7);gateLamp.position.set(0,2.5,47);basement.add(gateLamp);gateLamp.visible=false;
let chapter=1,bStart=0,bBeat=0,bStep=0,bNext=0,bDarkUntil=0,bGoal=null,bPath=[],bRepath=0,bSeen=false;const bNodes=new Map();function bBlocked(x,z,r=.25){return basementSolids.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}for(let x=-11;x<=11;x+=.5)for(let z=47;z<=73;z+=.5)if(!bBlocked(x,z))bNodes.set(key(x,z),{x,z});
function bNearest(x,z){let best=null,d=Infinity;for(const n of bNodes.values()){let v=Math.hypot(x-n.x,z-n.z);if(v<d){d=v;best=n}}return best;}
function bRoute(x,z,tx,tz){return navPlan(bNodes,x,z,tx,tz,bBlocked)}
function enterBasement(){condition.reset();motion.reset();chapter=2;hasLauncher=true;ammo=Math.max(5,ammo);stunUntil=-1;saveStage(2);basement.visible=true;for(const o of scene.children)if(o!==basement&&o!==camera&&o!==enemy&&o!==ambient)o.visible=false;for(const l of lights)l.intensity=0;exitLight.intensity=0;camera.position.set(0,1.65,72);enemy.position.set(0,0,48);yaw=0;pitch=0;camera.rotation.set(0,0,0);hidden=false;keys={};bStart=elapsed;bNext=elapsed+12;bDarkUntil=0;bGoal=null;bPath=[];bRepath=0;bSeen=false;scanUntil=-1;notice.textContent='';pulse(30,.18,2);}
function basementInteract(){let p=panels.find(p=>!p.on&&dist(p.x,p.z)<1.8);if(p){p.on=true;p.lamp.material.color.setHex(0x38c979);p.lamp.material.emissive.setHex(0x38c979);noise(.12,.4,0,1200);pulse(110,.1,.5);bGoal={x:p.x,z:p.z};bRepath=0;return}if(panels.every(p=>p.on)&&dist(0,47)<2)enterExtra(3);}
function basementLoop(dt){let t=elapsed-bStart,run=sprintAllowed&&!crouch,a=(keys.KeyW?1:0)-(keys.KeyS?1:0),b=(keys.KeyD?1:0)-(keys.KeyA?1:0),speed=crouch?1.6:run?5:2.8;if(!hidden&&(a||b)){let {dx,dz}=motion.step(a,b,yaw,speed,dt);if(!bBlocked(camera.position.x+dx,camera.position.z)&&!doorBlocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!bBlocked(camera.position.x,camera.position.z+dz)&&!doorBlocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz;}camera.position.y+=((hidden?.38:crouch?1:1.65)-camera.position.y)*Math.min(1,dt*12);let dark=lightingTick(2).dark;for(const [i,l] of bLights.entries())l.intensity=dark?0:6.8*lightFactor(i);ambient.intensity=dark?.035:.095;let e=enemy.position,d=dist(e.x,e.z),clearLine=true;for(let i=.05;i<d;i+=.05)if(bBlocked(e.x+(camera.position.x-e.x)*i/d,e.z+(camera.position.z-e.z)*i/d,.02)||doorBlocked(e.x+(camera.position.x-e.x)*i/d,e.z+(camera.position.z-e.z)*i/d)){clearLine=false;break}let seen=!isStunned()&&!safe()&&t>5&&((clearLine&&d<(dark?(flash.visible?25:2.8):crouch?7:24))||(run&&(a||b)&&d<16));if(seen){bGoal={x:camera.position.x,z:camera.position.z};if(!bSeen){pulse(37,.23,.8);noise(.15,.7,0,800);bRepath=0}}bSeen=seen;bRepath-=dt;if(t>5&&bRepath<=0){if(!bGoal||Math.hypot(e.x-bGoal.x,e.z-bGoal.z)<.8)bGoal={x:rand(-5,5),z:rand(49,71)};bPath=bRoute(e.x,e.z,bGoal.x,bGoal.z);if(!bPath.length)bGoal=null;bRepath=seen?.8:3;}while(bPath.length&&Math.hypot(bPath[0].x-e.x,bPath[0].z-e.z)<.035)bPath.shift();let moving=false;if(bPath.length&&t>5){let q=bPath[0],dx=q.x-e.x,dz=q.z-e.z,n=Math.hypot(dx,dz),step=Math.min(n,dt*(seen?4.15:1.65)*(isStunned()?0:1));if(n>0){let nx=e.x+dx/n*step,nz=e.z+dz/n*step;const ox=e.x,oz=e.z;if(!bBlocked(nx,e.z,.18)&&!doorBlocked(nx,e.z))e.x=nx;if(!bBlocked(e.x,nz,.18)&&!doorBlocked(e.x,nz))e.z=nz;enemy.rotation.y=Math.atan2(dx,dz);moving=Math.hypot(e.x-ox,e.z-oz)>.001;if(!moving&&!isStunned()){bPath=[];bGoal=null;bRepath=0}}}animateCreature(dt,elapsed,moving,dark);if(!isStunned()&&!hidden&&dist(e.x,e.z)<.85&&!between()&&t>5)finish(false);if(d<12&&elapsed>bBeat){bBeat=elapsed+.45+d*.06;pulse(48,.12*(1-d/13),.25)}if(!hidden&&!crouch&&(a||b)&&elapsed>bStep){bStep=elapsed+(run?.28:.48);noise(.05,.13,0,600)}let done=panels.filter(p=>p.on).length;gateLamp.visible=done===3;hud.innerHTML='POWER RELAYS '+done+' / 3<br>'+(seen?'DANGER':'STAY QUIET');let p=panels.find(p=>!p.on&&dist(p.x,p.z)<1.8);hint.textContent=hidden?'E • Leave hiding spot':t<4?'The staircase door locks behind you.':p?'E • Restore relay':dist(0,47)<2?(done===3?'E • Continue':'Gate requires power'):nearestHide(bHides)?'E • Hide under table':'';}

// Campaign expansion. The original office remains the first level.
const checkpointKey='arkedy-loner-campaign-v1';let saved=0;try{saved=Number(localStorage.getItem(checkpointKey))||0}catch{}
let ammo=0,hasLauncher=false,stunUntil=-1,shotAt=-10,shotFX=-1,flashSafe=false,master,volume=.65;
const $=s=>document.querySelector(s);const chapterNames=['','AFTER HOURS','BELOW GROUND','THE LOOP','THE LAST EXIT'];
const launcher=new T.Group();camera.add(launcher);launcher.position.set(.32,-.28,-.54);launcher.rotation.set(.07,-.06,0);launcher.visible=false;
function modelBox(group,x,y,z,w,h,d,c){let m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.2}));m.position.set(x,y,z);group.add(m);return m}
function buildLauncher(group){modelBox(group,0,0,0,.15,.13,.34,0x34414b);modelBox(group,0,-.1,.08,.105,.19,.12,0x111820);modelBox(group,0,.012,-.13,.19,.18,.15,0x8d9c9b);modelBox(group,0,.105,.01,.055,.045,.12,0x222b31);let a=modelBox(group,0,.012,-.21,.115,.115,.012,0x80d5dc);a.material.emissive.setHex(0x247987);modelBox(group,0,0,.15,.16,.14,.055,0xc6a65a)}buildLauncher(launcher);
const pickup=new T.Group();buildLauncher(pickup);pickup.position.set(0,1.0,10);pickup.scale.setScalar(1.5);pickup.rotation.y=.7;scene.add(pickup);
const muzzle=new T.PointLight(0xaeeeff,0,9);muzzle.position.set(.32,-.15,-.7);camera.add(muzzle);
function saveStage(n){try{localStorage.setItem(checkpointKey,String(n))}catch{}saved=n;updateContinue()}
function updateContinue(){let b=$('#continue');if(b){b.hidden=saved<2||saved>4||(!ended&&elapsed>0);b.textContent='CONTINUE • '+(chapterNames[saved]||'')}}
function say(s,time=3){notice.textContent=s;noticeUntil=elapsed+time}
function acquire(){hasLauncher=true;ammo+=5;pickup.visible=false;say('PULSE LAUNCHER ACQUIRED • Q / CLICK TO FIRE',5);pulse(330,.08,.35)}
function isStunned(){return elapsed<stunUntil}
function canHit(){let e=enemy.position,dx=e.x-camera.position.x,dz=e.z-camera.position.z,d=Math.hypot(dx,dz);if(d>18||d<.01)return false;let horizontal=(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/d;if(horizontal<.76&&d>1.6)return false;return chapter===1?(sightClear(camera.position.x,camera.position.z,e.x,e.z,false)&&lineFree((x,z,r)=>solids.some(b=>b.window&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r),camera.position.x,camera.position.z,e.x,e.z)):chapter===2?lineFree(bBlocked,camera.position.x,camera.position.z,e.x,e.z):lineFree((x,z,r)=>levelBlocked(currentLevel,x,z,r),camera.position.x,camera.position.z,e.x,e.z)}
function firePulse(){if(onRoof||!active||!introDone||hidden||!hasLauncher||elapsed-shotAt<.8)return;if(!ammo){say('PULSE CELLS DEPLETED');return}shotAt=elapsed;ammo--;shotFX=elapsed+.36;noise(.13,.35,0,2000);pulse(105,.14,.5);if(canHit()){stunUntil=elapsed+rand(5,10);say('ENTITY DISRUPTED • MOVE NOW',2.5);pulse(37,.18,.9)}else say('PULSE MISSED',1.7)}
function campaignHUD(){launcher.visible=active&&introDone&&hasLauncher&&!hidden;launcher.position.y=-.28-(elapsed-shotAt<.3?.05*Math.sin((elapsed-shotAt)/.3*Math.PI):0);pickup.rotation.y=elapsed*.7;let f=Math.max(0,(shotFX-elapsed)/.36);muzzle.intensity=flashSafe?0:f*15;$('#pulseveil').style.opacity=flashSafe?0:f*.35;$('#equipment').textContent=(hasLauncher?'PULSE CELLS  '+ammo+' • Q':'STUN GUN • SEARCH THE MANAGER’S DRAWERS'+(ammo?' | CELLS '+ammo:''))+(isStunned()?'  |  DISRUPTED '+Math.ceil(stunUntil-elapsed)+'s':'');$('#chaptertag').textContent='CHAPTER 0'+chapter+' / 04 • '+chapterNames[chapter];if(chapter===1&&introDone&&!hasLauncher&&!hidden&&false)hint.textContent='E • Pick up pulse launcher';if(chapter>1&&elapsed>noticeUntil)notice.textContent='';}
function lineFree(fn,ax,az,bx,bz){let d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.05);for(let i=1;i<n;i++)if(fn(ax+(bx-ax)*i/n,az+(bz-az)*i/n,.015)||doorBlocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true}
// Basement service tables. Register before rebuilding navigation.
const bHides=[];for(const [x,z] of [[-3,53],[3,57],[-3,65],[3,69]]){bBox(x,.84,z,2.2,.15,1.3,0x666a65,true);for(let dx of [-.94,.94])for(let dz of [-.5,.5])bBox(x+dx,.4,z+dz,.1,.8,.1,0x333b3c);bHides.push({x,z,w:2.2,d:1.3})}bNodes.clear();for(let x=-11;x<=11;x+=.5)for(let z=47;z<=73;z+=.5)if(!bBlocked(x,z))bNodes.set(key(x,z),{x,z});
function levelBlocked(l,x,z,r=.25){return l.solids.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
function makeLevel(n,center){let l={n,center,group:new T.Group(),solids:[],hides:[],lights:[],tasks:[],nodes:new Map(),start:{x:0,z:center+13},exit:{x:0,z:center-13},enemy:{x:0,z:center-11}};scene.add(l.group);l.group.visible=false;const B=(x,y,z,w,h,d,c,solid=false)=>{let m=modelBox(l.group,x,y,z+center,w,h,d,c);m.receiveShadow=true;m.castShadow=h>.15&&y>0&&y<3;if(solid)l.solids.push({x,z:z+center,w,d,low:h<1.1});return m};const W=(x,z,w,d)=>B(x,1.6,z,w,3.2,d,n===3?0x55585c:0x555b57,true);
function label(text,x,y,z,rot=0){let c=document.createElement('canvas');c.width=512;c.height=128;let g=c.getContext('2d');g.fillStyle='#111817';g.fillRect(0,0,512,128);g.fillStyle='#c4d9ce';g.font='bold 38px Arial';g.textAlign='center';g.fillText(text,256,78);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let m=new T.Mesh(new T.PlaneGeometry(3,.75),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z+center);m.rotation.y=rot;l.group.add(m)}
function table(x,z){B(x,.84,z,2.5,.15,1.3,n===3?0x796b5a:0x737d78,true);for(let dx of [-1.1,1.1])for(let dz of [-.5,.5])B(x+dx,.4,z+dz,.12,.8,.12,0x242b2c);l.hides.push({x,z:z+center,w:2.5,d:1.3})}
function task(x,z,name,code){B(x,.65,z,.72,1.3,.55,0x39434a,true);let lamp=B(x,1.08,z+.3,.38,.24,.04,0xa33223);lamp.material.emissive.setHex(0x892115);label(code,x,2.05,z+.32);l.tasks.push({x,z:z+center,name,code,lamp,on:false})}
B(0,-.14,0,24,.28,30,n===3?0x55575a:0x555b60);B(0,3.3,0,24,.2,30,0x30373a);W(-12,0,.3,30);W(12,0,.3,30);W(0,-15,24,.3);W(0,15,24,.3);
for(let z of [-11,-5,1,7,13])for(let x of [-7,0,7]){let a=new T.PointLight(n===3?0xb9d4e8:0xdab88c,11,10,1.7);a.position.set(x,2.95,z+center);l.group.add(a);l.lights.push(a);let fixture=B(x,3.13,z,1.5,.09,.24,0x9ab0b5);fixture.material.emissive.setHex(0xb4c4cb);fixture.material.emissiveIntensity=.65;a.userData.fixture=fixture;}
if(n===3){ // Archive corridors and workstations.
 for(let z of [-8,0,8]){W(-7,z,9,.28);W(7,z,9,.28);for(let x of [-9,9]){for(let dz of [-2,2]){B(x,1.25,z+dz,2,2.5,.65,0x444b50,true);for(let i=0;i<5;i++)B(x,.35+i*.42,z+dz+.34,1.8,.045,.035,0x89918d)}}}
 for(let [x,z] of [[-4,-12],[4,-4],[-4,4],[4,12]])table(x,z);
 task(-9,-11,'Recover archive record','RECORD A');task(9,-3,'Recover surveillance log','RECORD B');task(-9,11,'Recover personnel file','RECORD C');label('RECORDS / FLOOR 00',0,2.5,14.7,Math.PI);label('THE EXIT IS NOT HERE',0,2.6,-14.7);l.note='Three records reveal the final access sequence.';
}else{ // Rooftop plant room: ducts, turbines and generator banks.
 for(let z of [-9,-1,7]){for(let x of [-7,7]){B(x,.85,z,3,1.7,3.6,0x4b5759,true);for(let k=0;k<7;k++)B(x,1.05,z-1.5+k*.5,3.04,.075,.035,0x252b2d);B(x,2.05,z,.4,.7,.4,0x8c7751);B(x,2.6,z,4,.25,.65,0x7b8584);}}
 for(let [x,z] of [[-3,-11],[3,-5],[-3,3],[3,11]])table(x,z);
 task(-9,12,'Enable backup generator','GENERATOR');task(9,3,'Release magnetic lock','LOCK CONTROL');task(-9,-12,'Activate rescue beacon','BEACON');for(let z=-13;z<=13;z+=2)for(let x of [-11,11])B(x,.015,z,.14,.025,1.3,0xb5a457);label('ROOF ACCESS',0,2.6,-14.7);l.note='Power the beacon and release the roof access.';
}
for(let x=-10;x<=10;x+=2)for(let z=-14;z<=14;z+=2){B(x,.006,z,2,.012,.018,0x292f32);B(x,.007,z,.018,.012,2,0x292f32)}
for(let x of [-11.75,11.75])for(let z=-12;z<=12;z+=6){B(x,1.55,z,.06,1.1,2.8,0x1a2329);B(x,1.55,z,.08,.035,2.9,0x829194)}
if(n===4){for(let x of [-10,10]){B(x,2.85,0,.3,.3,28,0x927b58);for(let z=-12;z<=12;z+=4)B(x,2.8,z,.5,.42,.12,0x3e4748)}}
l.doorMesh=B(0,1.4,-14.65,3,2.8,.15,0x344c42);l.gate=B(0,2.65,-14.48,1.4,.18,.08,0x8d2921);l.gate.material.emissive.setHex(0x8d2921);
for(let x=-11;x<=11;x+=.5)for(let z=center-14;z<=center+14;z+=.5)if(!levelBlocked(l,x,z))l.nodes.set(key(x,z),{x,z});return l}
const levels=[makeLevel(3,110),makeLevel(4,160)];let currentLevel=null,lStart=0,lDarkUntil=0,lNext=0,lTarget=null,lPath=[],lRepath=0,lPause=0,lSeen=false,lBeat=0,lStep=0,lEvent=0,finalCode='',codeInput='',codeUntil=0;
function levelNearest(l,x,z){let best=null,d=Infinity;for(let v of l.nodes.values()){let q=Math.hypot(v.x-x,v.z-z);if(q<d){d=q;best=v}}return best}
function levelRoute(l,ax,az,bx,bz){return navPlan(l.nodes,ax,az,bx,bz,(x,z,r)=>levelBlocked(l,x,z,r))}
function enterExtra(n){condition.reset();motion.reset();chapter=n;currentLevel=levels[n-3];let l=currentLevel;for(let o of scene.children)o.visible=o===l.group||o===camera||o===enemy||o===ambient;camera.position.set(l.start.x,1.65,l.start.z);camera.rotation.set(0,0,0);yaw=pitch=0;enemy.position.set(l.enemy.x,0,l.enemy.z);enemy.visible=true;enemy.rotation.y=0;hidden=crouch=false;keys={};lStart=elapsed;lNext=elapsed+rand(12,20);lDarkUntil=0;lTarget=null;lPath=[];lRepath=0;lPause=0;lSeen=false;lEvent=elapsed+8;scanUntil=-1;stunUntil=-1;flash.visible=false;hasLauncher=true;ammo=Math.max(5,ammo);finalCode=String(Math.floor(rand(100,1000)));codeInput='';codeUntil=0;saveStage(n);say(chapterNames[n]+' • '+l.note,5);pulse(30,.12,1.5)}
function nearestHide(list){return list.map(d=>({d,v:Math.hypot(Math.max(0,Math.abs(camera.position.x-d.x)-d.w/2),Math.max(0,Math.abs(camera.position.z-d.z)-d.d/2))})).filter(q=>q.v<.85).sort((a,b)=>a.v-b.v)[0]?.d}
function otherHide(list,block){if(hidden){let spots=[hideReturn,...[[-1.85,0],[1.85,0],[0,1.15],[0,-1.15]].map(([x,z])=>({x:hideDesk.x+x,z:hideDesk.z+z}))];let p=spots.find(p=>p&&!block(p.x,p.z)&&Math.hypot(p.x-enemy.position.x,p.z-enemy.position.z)>1)||spots.find(p=>p&&!block(p.x,p.z));if(p){camera.position.x=p.x;camera.position.z=p.z;hidden=false;hideDesk=null}return true}let d=nearestHide(list);if(d){hideReturn={x:camera.position.x,z:camera.position.z};hideDesk=d;hidden=true;camera.position.set(d.x,.38,d.z);return true}return false}
function extraInteract(){let l=currentLevel;if(hidden){otherHide(l.hides,(x,z)=>levelBlocked(l,x,z));return}let p=l.tasks.find(p=>!p.on&&dist(p.x,p.z)<1.9);if(p){p.on=true;p.lamp.material.color.setHex(0x43bd85);p.lamp.material.emissive.setHex(0x43bd85);pulse(260,.1,.4);noise(.08,.25,0,1000);if(chapter===3){let i=l.tasks.indexOf(p);say(p.code+' • DIGIT '+(i+1)+': '+finalCode[i],5)}else say(p.name.toUpperCase()+' • COMPLETE');lTarget={x:p.x,z:p.z};lRepath=0;if(l.tasks.every(p=>p.on)){l.gate.material.color.setHex(0x43bd85);l.gate.material.emissive.setHex(0x43bd85)}return}if(dist(l.exit.x,l.exit.z)<2){if(!l.tasks.every(p=>p.on)){say('ACCESS DENIED • COMPLETE ALL OBJECTIVES');return}if(chapter===3){codeUntil=elapsed+12;codeInput='';say('ENTER 3-DIGIT CODE USING NUMBER KEYS',12)}else enterRoof();return}otherHide(l.hides,(x,z)=>levelBlocked(l,x,z))}
function extraLoop(dt){let l=currentLevel,t=elapsed-lStart,run=sprintAllowed&&!crouch&&!hidden,a=(keys.KeyW?1:0)-(keys.KeyS?1:0),b=(keys.KeyD?1:0)-(keys.KeyA?1:0),speed=crouch?1.6:run?5:2.8;if(!hidden&&(a||b)){let {dx,dz}=motion.step(a,b,yaw,speed,dt);if(!levelBlocked(l,camera.position.x+dx,camera.position.z)&&!doorBlocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!levelBlocked(l,camera.position.x,camera.position.z+dz)&&!doorBlocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz}camera.position.y+=((hidden?.38:crouch?1:1.65)-camera.position.y)*Math.min(1,dt*12);
let dark=lightingTick(chapter).dark;for(let [i,a] of l.lights.entries()){a.intensity=dark?0:6.5*lightFactor(i);a.userData.fixture.material.emissiveIntensity=dark?0:.35*lightFactor(i)}ambient.intensity=dark?.035:.10;
let e=enemy.position,d=dist(e.x,e.z),line=lineFree((x,z,r)=>levelBlocked(l,x,z,r),e.x,e.z,camera.position.x,camera.position.z),lightSeen=dark&&flash.visible&&d<26&&line&&!hidden,seen=!isStunned()&&!safe()&&t>6&&((!hidden&&line&&d<(dark?3.5:crouch?8:27))||lightSeen||(!hidden&&!crouch&&(a||b)&&d<(run?18:5)));if(seen){lTarget={x:camera.position.x,z:camera.position.z};if(!lSeen){pulse(37,.19,.8);noise(.1,.6,0,850);lRepath=0;lPause=0}}lSeen=seen;lRepath-=dt;if(!seen&&lTarget&&(Math.hypot(e.x-lTarget.x,e.z-lTarget.z)<.65||(!lPath.length&&lRepath<0))){lTarget=null;lPath=[];lPause=elapsed+rand(.5,4);enemy.rotation.y+=rand(-3,3)}if(t>6&&elapsed>=lPause&&lRepath<=0){if(!lTarget){let pool=[...l.nodes.values()].filter(p=>Math.hypot(p.x-e.x,p.z-e.z)>7);lTarget=pool[Math.floor(Math.random()*pool.length)]||l.start}lPath=levelRoute(l,e.x,e.z,lTarget.x,lTarget.z);if(!lPath.length)lTarget=null;lRepath=seen?.7:2.5}while(lPath.length&&Math.hypot(lPath[0].x-e.x,lPath[0].z-e.z)<.035)lPath.shift();let moving=false;if(t>6&&elapsed>=lPause&&lPath.length){let p=lPath[0],dx=p.x-e.x,dz=p.z-e.z,n=Math.hypot(dx,dz),s=Math.min(n,dt*(seen?4.45:2)*(isStunned()?0:1));if(n>.0001){let nx=e.x+dx/n*s,nz=e.z+dz/n*s;const ox=e.x,oz=e.z;if(!levelBlocked(l,nx,e.z,.18)&&!doorBlocked(nx,e.z))e.x=nx;if(!levelBlocked(l,e.x,nz,.18)&&!doorBlocked(e.x,nz))e.z=nz;enemy.rotation.y=Math.atan2(dx,dz);moving=Math.hypot(e.x-ox,e.z-oz)>.001;if(!moving&&!isStunned()){lPath=[];lTarget=null;lRepath=0}}}mode=seen?'hunt':'roam';animateCreature(dt,elapsed,moving,dark);if(!isStunned()&&!hidden&&dist(e.x,e.z)<.85&&!between()&&t>6)finish(false);if(d<14&&elapsed>lBeat){lBeat=elapsed+.4+d*.065;pulse(43,.11*(1-d/15),.35);noise(.04,.35,Math.max(-1,Math.min(1,(e.x-camera.position.x)/10)),600)}if(!hidden&&!crouch&&(a||b)&&elapsed>lStep){lStep=elapsed+(run?.28:.48);noise(.04,.13,0,650)}if(elapsed>lEvent){lEvent=elapsed+rand(12,29);noise(.09,.8,rand(-1,1),1200);pulse(38,.1,.8);if(chapter===3)say(['YOU HAVE BEEN HERE BEFORE','DO NOT TRUST THE RECORDS','SOMEONE IS STILL CLOCKED IN'][Math.floor(Math.random()*3)],2);else say('DISTANT RADIO INTERFERENCE',2)}
let done=l.tasks.filter(p=>p.on).length;hud.innerHTML='OBJECTIVES '+done+' / 3<br>'+ (hidden?'HIDDEN':seen?'DANGER':'STAY QUIET')+(dark?'<br>POWER FAILURE':'')+(chapter===3?'<br>RECORD CODE: '+l.tasks.map((p,i)=>p.on?finalCode[i]:'_').join(' '):'');let p=l.tasks.find(p=>!p.on&&dist(p.x,p.z)<1.9);hint.textContent=hidden?'E • Leave hiding spot':p?'E • '+p.name:dist(l.exit.x,l.exit.z)<2?(done===3?'E • '+(chapter===3?'Enter access code':'Open roof access'):'Access locked'):nearestHide(l.hides)?'E • Hide under table':'';}
// Capture extra actions before the original keyboard handler.
document.addEventListener('keydown',ev=>{if(!active||ev.repeat||!introDone)return;if(onRoof&&(ev.code==='KeyE'||ev.code==='KeyQ'||ev.code==='KeyM')){if(ev.code==='KeyE'&&dist(0,201.1)<2)finish(true);ev.stopImmediatePropagation();return}if(ev.code==='KeyQ'){firePulse();ev.stopImmediatePropagation();return}if(chapter===3&&elapsed<codeUntil&&/^\d$/.test(ev.key)){codeInput+=ev.key;say('ACCESS CODE • '+codeInput.padEnd(3,'_'),12);if(codeInput.length===3){codeUntil=0;if(codeInput===finalCode&&dist(currentLevel.exit.x,currentLevel.exit.z)<2.5)enterExtra(4);else say('INCORRECT CODE / RETURN TO TERMINAL')}return}if(ev.code==='KeyE'){if(chapter===1&&!hasLauncher&&!hidden&&false){acquire();ev.stopImmediatePropagation();return}if(chapter>=3){extraInteract();ev.stopImmediatePropagation();return}if(chapter===2&&(hidden||(!panels.some(p=>!p.on&&dist(p.x,p.z)<1.8)&&dist(0,47)>=2&&nearestHide(bHides)))){otherHide(bHides,bBlocked);ev.stopImmediatePropagation();return}}},true);
renderer.domElement.addEventListener('mousedown',ev=>{if(ev.button===0&&active)firePulse()});
function applySettings(){renderer.shadowMap.enabled=$('#quality').value!=='low';renderer.setPixelRatio(renderScale($('#quality').value,devicePixelRatio,touchDevice));flashSafe=$('#reduced').checked;volume=Number($('#volume').value)/100;if(master)master.gain.value=volume;document.body.classList.toggle('invisible-stick',!!$('#hideJoystick')?.checked)}
for(let id of ['quality','reduced','volume'])$('#'+id).addEventListener('input',applySettings);applySettings();updateContinue();
$('#continue').onclick=()=>{if(saved<2||saved>4)return;if(ended){location.reload();return}ended=false;introDone=true;flash.visible=false;enemy.visible=true;elapsed=10;shotAt=-10;shotFX=-1;scanReady=0;if(saved===2)enterBasement();else enterExtra(saved);sound();audio.resume();startInput()};$('#newgame').onclick=()=>{try{localStorage.removeItem(checkpointKey)}catch{}location.reload()};

// Final exterior sequence, separate from the four hostile interiors.
const roof=new T.Group();roof.visible=false;scene.add(roof);let onRoof=false,roofStart=0,roofLight,roofRain,roofRainData;
function roofBox(x,y,z,w,h,d,c){let m=modelBox(roof,x,y,z,w,h,d,c);m.receiveShadow=true;return m}
roofBox(0,-.15,210,22,.3,23,0x3c464a);for(let x of [-10.9,10.9])roofBox(x,.65,210,.3,1.3,23,0x6b7777);for(let z of [198.6,221.4])roofBox(0,.65,z,22,1.3,.3,0x6b7777);
for(let i=0;i<30;i++){let a=i*Math.PI*2/30,rad=22+(i%5)*5,x=Math.cos(a)*rad,z=210+Math.sin(a)*rad,h=8+(i*7%18);roofBox(x,-h/2+3,z,4.5,h,4.5,0x192b38);for(let j=0;j<Math.min(h,12);j+=2){let m=roofBox(x,-j+2,z+(z<210?2.26:-2.26),2.8,.3,.04,0x627d87);m.material.emissive.setHex(0x334f5e);m.material.emissiveIntensity=.7}}
for(let x of [-7,7]){roofBox(x,.9,208,2.5,1.8,2.5,0x53666b);roofBox(x,2,208,2.8,.25,2.8,0x7f8a8b)}roofBox(0,.05,203,5,.1,5,0x687477);for(let k=-2;k<=2;k++)roofBox(k,.11,203,.035,.03,4.5,0xabb8b2);
roofBox(0,.8,201.1,.45,1.6,.45,0x838e8c);let beacon=roofBox(0,1.7,201.1,.42,.25,.42,0x5ad6aa);beacon.material.emissive.setHex(0x3dff99);roofLight=new T.PointLight(0x64ffbe,8,12,1.5);roofLight.position.set(0,2,201.1);roof.add(roofLight);let sky=new T.PointLight(0x9dbddd,14,32,1.4);sky.position.set(2,8,212);roof.add(sky);
function enterRoof(){condition.reset();motion.reset();onRoof=true;for(let o of scene.children)o.visible=o===roof||o===camera||o===ambient;enemy.visible=false;scene.fog=new T.FogExp2(0x192b38,.022);scene.background=new T.Color(0x192b38);camera.position.set(0,1.65,219);camera.rotation.set(0,0,0);yaw=pitch=0;roofStart=elapsed;hidden=crouch=false;keys={};scanUntil=-1;notice.textContent='';say('THE ROOF • SIGNAL RECEIVED',5);pulse(220,.09,1.5);ambient.intensity=.45}
function roofLoop(dt){let a=(keys.KeyW?1:0)-(keys.KeyS?1:0),b=(keys.KeyD?1:0)-(keys.KeyA?1:0),n=Math.hypot(a,b);if(n){let {dx,dz}=motion.step(a,b,yaw,sprintAllowed?4:2.8,dt);let x=camera.position.x+dx,z=camera.position.z+dz;if(Math.abs(x)<10.5&&![ -7,7].some(p=>Math.abs(x-p)<1.5&&Math.abs(camera.position.z-208)<1.5))camera.position.x=x;if(z>199&&z<221&&![ -7,7].some(p=>Math.abs(camera.position.x-p)<1.5&&Math.abs(z-208)<1.5))camera.position.z=z}roofLight.intensity=5+3*Math.sin(elapsed*3);if(Math.random()<dt*.55)noise(.025,1.2,rand(-1,1),1100);hud.innerHTML='SIGNAL RECEIVED<br>REACH THE BEACON';hint.textContent=dist(0,201.1)<2?'E • Answer rescue signal':'Follow the green beacon';scanPanel.style.display='none';if(elapsed>noticeUntil)notice.textContent='';launcher.visible=false;$('#equipment').textContent='';}

let last=performance.now();function loop(now){requestAnimationFrame(loop);let dt=Math.min(.05,(now-last)/1000);last=now;if(active){if(tutorialOpen){keys={};draw();return}elapsed+=dt;if(pendingExit){keys={};updateDoors(dt);if(elapsed>=pendingExit.at){const go=pendingExit.go;pendingExit=null;go()}draw();return}updateDoors(dt);if(hidden||!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD))motion.reset();sprintAllowed=introDone&&condition.update(dt,{moving:!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD),running:!!keys.ShiftLeft,hidden,crouched:crouch});if(onRoof){roofLoop(dt);draw();return}if(chapter===2){basementLoop(dt);campaignHUD();draw();return}if(chapter>=3){extraLoop(dt);campaignHUD();draw();return}if(!introDone){intro();campaignHUD();draw();return;}drawScanner();if(elapsed>=nextEvent){nextEvent=elapsed+rand(20,48);let p=rand(-1,1);noise(.11,.48,p,rand(250,1800));pulse(rand(35,90),.07,.6,p);notice.textContent=['','SIGNAL LOST',''][Math.floor(Math.random()*3)];noticeUntil=elapsed+1.2;}if(elapsed>noticeUntil)notice.textContent='';blackout=lightingTick(1).dark;let run=sprintAllowed&&!crouch&&!hidden;let speed=crouch?1.6:run?5:2.8;let a=(keys.KeyW?1:0)-(keys.KeyS?1:0),b=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(!hidden&&(a||b)){let {dx,dz}=motion.step(a,b,yaw,speed,dt);if(!blocked(camera.position.x+dx,camera.position.z)&&!doorBlocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!blocked(camera.position.x,camera.position.z+dz)&&!doorBlocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz}camera.position.y+=( (hidden?.38:crouch?1:1.65)-camera.position.y)*Math.min(1,dt*12);let d=dist(enemy.position.x,enemy.position.z);let e=enemy.position;let angle=Math.atan2(camera.position.x-e.x,camera.position.z-e.z);let facing=Math.abs(Math.atan2(Math.sin(angle-enemy.rotation.y),Math.cos(angle-enemy.rotation.y)))<1.25;let los=clear(e.x,e.z,camera.position.x,camera.position.z);let visualLOS=sightClear(e.x,e.z,camera.position.x,camera.position.z,crouch);let sees=!hidden&&d<(blackout?3.5:32)&&(facing||d<5)&&visualLOS;let hears=!hidden&&!crouch&&(a||b)&&d<hearingRange(run,!visualLOS);let lightSeen=blackout&&flash.visible&&d<34&&(hidden?los:visualLOS);let aware=!isStunned()&&(sees||hears||lightSeen)&&!safe();if(aware&&!wasAware){pulse(42,.23,.85);noise(.15,.75,0,1100);}let moving=false;decision-=dt;repath-=dt;wait=Math.max(0,wait-dt);if(aware){lastKnown=hidden?nearest(camera.position.x,camera.position.z):{x:camera.position.x,z:camera.position.z};alert=4;wait=0;if(!wasAware||repath<=0){goal=lastKnown;path=route(e.x,e.z,goal.x,goal.z);repath=1.2}mode='hunt'}else{alert=Math.max(0,alert-dt);if(wasAware&&lastKnown){goal=lastKnown;path=route(e.x,e.z,goal.x,goal.z);mode='search';decision=rand(9,16)}else if(wait<=0&&(!goal||(decision<=0&&mode==='roam'&&Math.random()<dt*.25))){if(Math.random()<.28&&goal){wait=rand(.7,7.5);decision=rand(2,6);enemy.rotation.y+=rand(-2.8,2.8)}else chooseGoal()}}wasAware=aware;
if(elapsed>5&&wait<=0&&goal){if(aware&&clear(e.x,e.z,goal.x,goal.z)&&!blocked(goal.x,goal.z,.25)){let dx=goal.x-e.x,dz=goal.z-e.z;let n=Math.hypot(dx,dz),safe=true;for(let k=.1;k<n;k+=.1)if(blocked(e.x+dx*k/n,e.z+dz*k/n,.25)||doorBlocked(e.x+dx*k/n,e.z+dz*k/n)){safe=false;break}if(safe)path=[goal];}while(path.length&&Math.hypot(path[0].x-e.x,path[0].z-e.z)<.035)path.shift();let t=path[0];if(!t){if(!aware){wait=rand(1,9);goal=null;enemy.rotation.y+=rand(-3,3)}else{goal=null}t={x:e.x,z:e.z};}let ex=t.x-e.x,ez=t.z-e.z,len=Math.hypot(ex,ez);if(len>0.0001){let step=Math.min(len,dt*(mode==='hunt'?4.45:mode==='search'?2.35:1.85)*(isStunned()?0:1));let ox=e.x,oz=e.z;let nx=e.x+ex/len*step,nz=e.z+ez/len*step;if(!blocked(nx,e.z,.18)&&!doorBlocked(nx,e.z))e.x=nx;if(!blocked(e.x,nz,.18)&&!doorBlocked(e.x,nz))e.z=nz;moving=Math.hypot(e.x-ox,e.z-oz)>.001;stuck=moving?0:stuck+dt;enemy.rotation.y=Math.atan2(ex,ez);if(stuck>1&&!isStunned()){goal=null;path=[];wait=0;repath=0;stuck=0;chooseGoal();}}else if(!aware){wait=mode==='inspect'||mode==='search'?rand(1.2,10):rand(.3,4);goal=null;path=[];enemy.rotation.y+=rand(-2,2)}}
animateCreature(dt,elapsed,moving,blackout);for(const item of items){if(!item.got){item.m.rotation.y=elapsed*.65;item.m.position.y=1.19+.035*Math.sin(elapsed*2);}}d=dist(e.x,e.z);let stereo=Math.max(-1,Math.min(1,((e.x-camera.position.x)*Math.cos(yaw)-(e.z-camera.position.z)*Math.sin(yaw))/Math.max(1,d)));if(pan)pan.pan.value=stereo*.65;if(elapsed>dreadAt&&d<19){dreadAt=elapsed+rand(1.4,4.5);let v=.035+.095*(1-d/19);noise(v,rand(.7,1.5),stereo,rand(300,950));pulse(rand(27,43),v,.95,stereo);if(mode==='hunt')pulse(96,.075,.55,stereo);}if(moving&&elapsed>enemyStepAt){enemyStepAt=elapsed+(mode==='hunt'?.33:rand(.55,.85));if(d<15){pulse(85,.12*(1-d/15),.16,stereo);noise(.09*(1-d/15),.13,stereo,350)}}if(!hidden&&!crouch&&(a||b)&&elapsed>stepAt){stepAt=elapsed+(run?.29:crouch?.7:.48);noise(run?.07:.035,.12,0,650)}if(d<10&&elapsed>beatAt){beatAt=elapsed+rand(.85,1.1)*( .45+d*.065);pulse(65,.13*(1-d/12),.17);pulse(48,.07*(1-d/12),.23)}if((hidden||run&&(a||b))&&Math.random()<dt*.55)noise(hidden?.035:.065,.65,0,700);
if(!isStunned()&&!hidden&&d<.8&&!between()&&elapsed>5)finish(false);for(let i=0;i<lights.length;i++)lights[i].intensity=blackout?0:8.5*lightFactor(i);for(let i=0;i<fixtures.length;i++)fixtures[i].material.emissiveIntensity=blackout?0:Math.min(.65,lights[i].intensity/16);ambient.intensity=blackout?.035:.11;exitLight.intensity=blackout?.7:6;exitSign.material.color.setHex(blackout?0x23533e:0x43a875); if(gain){gain.gain.value=.025+Math.max(0,1-d/10)*.09;osc.frequency.value=45+Math.max(0,10-d)*3}hud.innerHTML='ARTIFACTS '+count+' / 3<br>'+ (hidden?'HIDDEN':alert>0?'DANGER':'STAY QUIET')+(blackout?'<br>POWER FAILURE'+(flash.visible?' • FLASHLIGHT EXPOSED':''):'');let item=items.find(i=>!i.got&&dist(i.x,i.z)<2.2);hint.textContent=hidden?'E • Leave hiding spot':item?'E • Collect '+item.name:dist(12,15.8)<2.3?(count===3?'E • Descend to basement':'Staircase locked • Find all artifacts'):nearDesk()?'E • Hide under desk':elapsed<5?'Something is coming from the elevator...':'';campaignHUD();}draw()}requestAnimationFrame(loop);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

// ===== Visual + audio upgrade layer =====
const V=(x,y,z)=>new T.Vector3(x,y,z),R=(a,b)=>a+Math.random()*(b-a);
let pm=null,composer=null,bloom=null,film=null;function initEffects(){if(composer)return;pm=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();scene.environment=pm.fromScene(env,.04).texture;env.dispose();pm.dispose();
composer=new EffectComposer(renderer,new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType,samples:0}));
composer.addPass(new RenderPass(scene,camera));
bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.27,.42,.95);composer.addPass(bloom);composer.addPass(new OutputPass());
film=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},danger:{value:0}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D tDiffuse;uniform float time,danger;varying vec2 v;
void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.008+danger*.035);
vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l),danger*.45);c*=mix(vec3(.92,1.,1.06),vec3(1.05,1.,.95),l);
c*=1.-r*(.8+danger);c.r+=danger*r*.22;
c+=(fract(sin(dot(v*(1.+fract(time)),vec2(12.99,78.23)))*43758.5)-.5)*.045;gl_FragColor=vec4(c,1.);}`});
composer.addPass(film);composer.setPixelRatio(renderer.getPixelRatio());}
// Surfaces: texture the plain walls/floors on every level, add relief
scene.traverse(m=>{if(!m.isMesh||m.geometry.type!=='BoxGeometry'||!m.material.isMeshStandardMaterial)return;const p=m.geometry.parameters,big=Math.max(p.width,p.height,p.depth);
if(!m.material.map&&big>2.5){const t=(p.height<.3?carpet:plaster).clone();t.repeat.set(Math.max(1,big/2),Math.max(1,(p.height<.3?p.depth:p.height)/2));t.needsUpdate=true;m.material.map=t;m.material.color.multiplyScalar(1.35)}
if(m.material.map){m.material.bumpMap=m.material.map;m.material.bumpScale=1.6;if(p.height<.3&&m.position.y<0)m.material.roughness=.55}});
// Props (ceiling, walls and floor only, so collision is unchanged)
function add(g,geo,m,x,y,z,rx=0,ry=0,rz=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const pipeM=new T.MeshStandardMaterial({color:0x6d5a46,metalness:.8,roughness:.4}),ductM=new T.MeshStandardMaterial({color:0x78828a,metalness:.75,roughness:.45}),redM=new T.MeshStandardMaterial({color:0x8e1f17,metalness:.4,roughness:.35});
const cableM=new T.MeshStandardMaterial({color:0x0b0b0c,roughness:.6}),paperM=new T.MeshStandardMaterial({color:0xc9c5b4,roughness:.9,side:T.DoubleSide});
function dress(g,cz,hx,hz){for(const s of [-1,1]){for(const [off,r] of [[.3,.09],[.55,.05]]){add(g,new T.CylinderGeometry(r,r,hz*2,10),pipeM,s*(hx-off),3.08,cz,Math.PI/2);for(let z=-hz+2;z<hz;z+=4)add(g,new T.TorusGeometry(r+.015,.025,6,14),ductM,s*(hx-off),3.08,cz+z)}
add(g,new T.BoxGeometry(.7,.34,hz*2),ductM,s*hx*.45,3.12,cz);for(let z=-hz+1;z<hz;z+=2)add(g,new T.BoxGeometry(.76,.4,.07),ductM,s*hx*.45,3.12,cz+z);
for(const z of [-hz*.55,hz*.4]){const x=s*(hx-.24);add(g,new T.CapsuleGeometry(.11,.4,4,12),redM,x,1,cz+z);add(g,new T.CylinderGeometry(.04,.04,.12,8),cableM,x,1.38,cz+z)}}
for(let i=0;i<14;i++){const x=R(-hx+1,hx-1),z=cz+R(-hz+1,hz-1),c=new T.CatmullRomCurve3([V(x,3.28,z),V(x+R(-.4,.4),R(2.5,2.9),z+R(-.4,.4)),V(x+R(-1,1),3.28,z+R(-1,1))]);add(g,new T.TubeGeometry(c,16,.014,5),cableM,0,0,0)}
for(let i=0;i<110;i++){const s=add(g,new T.PlaneGeometry(.21,.3),paperM,R(-hx+.5,hx-.5),.02+Math.random()*.008,cz+R(-hz+.5,hz-.5),-Math.PI/2,0,R(0,6.3));s.castShadow=false}}
const office=new T.Group();scene.add(office);dress(office,0,14.8,16.8);dress(basement,60,11.8,13.8);for(const l of levels)dress(l.group,l.center,11.8,14.8);
// Creature: wet hide, ribs, spine, claws, teeth
const hide=new T.MeshStandardMaterial({color:0x030407,metalness:0,roughness:.98});rig.traverse(o=>{if(o.isMesh&&o.material===shade)o.material=hide});
const bone=new T.MeshStandardMaterial({color:0x292725,roughness:.95});
for(let i=0;i<5;i++){const y=2.2-i*.13,w=.27-i*.018;add(rig,new T.TorusGeometry(w,.016,6,20,Math.PI),hide,0,y,.02,Math.PI/2).scale.y=.75;add(rig,new T.ConeGeometry(.035,.24-i*.02,6),bone,0,y+.05,-.2,-2)}
for(const s of [-1,1]){add(rig,new T.ConeGeometry(.04,.42,7),hide,s*.13,3.03,0,-.2,0,-s*.45);add(rig,new T.ConeGeometry(.07,.28,7),bone,s*.27,2.36,-.04,0,0,-s*.9)}
for(let i=0;i<7;i++)add(rig,new T.ConeGeometry(.011,.07-Math.abs(i-3)*.008,5),bone,(i-3)*.026,2.61,.155,Math.PI);
for(const [i,a] of arms.entries()){const s=i?1:-1;for(let j=0;j<4;j++)add(a,new T.ConeGeometry(.014,.17,5),bone,s*.245+(j-1.5)*.035,-1.89,.19,2.7)}
// Irregular silhouette: deform body geometry once, leaving animation hierarchy and collision untouched.
rig.traverse(o=>{if(!o.isMesh||o.material!==hide)return;const p=o.geometry.attributes.position;if(!p)return;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*19+y*11+z*23)*Math.cos(y*17-z*13);const k=1+.12*n;p.setXYZ(i,x*k,y,z*k)}p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()});
for(const side of [-1,1])for(let k=0;k<3;k++){const y=1.48+k*.28;const m=limb(rig,[[side*.21,y,0],[side*(.36+k*.04),y-.22,-.1],[side*(.46+k*.06),y-.56,-.29],[side*.18,y-.95,-.39]],.024+k*.004);m.material=hide;}
// Relic halos, rooftop fans, moon, stars, rain
const halo=new T.MeshBasicMaterial({color:new T.Color(2,1.35,.5),transparent:true,opacity:.7});for(const i of items)add(i.m,new T.TorusGeometry(.34,.006,6,48),halo,0,-.22,0,Math.PI/2).castShadow=false;
const fans=[];for(const x of [-7,7]){const f=new T.Group();f.position.set(x,2.18,208);roof.add(f);for(let k=0;k<4;k++){const p=new T.Group();p.rotation.y=k*Math.PI/2;f.add(p);add(p,new T.BoxGeometry(.95,.03,.24),ductM,.5,0,0,.3)}add(roof,new T.TorusGeometry(1.1,.05,8,32),ductM,x,2.2,208,Math.PI/2);fans.push(f)}
add(roof,new T.SphereGeometry(3,32,16),new T.MeshBasicMaterial({color:new T.Color(1.5,1.6,1.9),fog:false}),-30,30,150);
function points(n,f,size,color,opacity){const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(f(),i*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({size,color,transparent:true,opacity,depthWrite:false,fog:false}));p.frustumCulled=false;return p}
roof.add(points(700,()=>{const a=R(0,6.3),e=R(.1,1.4);return [70*Math.cos(a)*Math.cos(e),70*Math.sin(e),210+70*Math.sin(a)*Math.cos(e)]},.25,0xcfe0ff,.8));
const rp=new Float32Array(9000);for(let i=0;i<1500;i++){const x=R(-14,14),y=R(0,10),z=R(196,224);rp.set([x,y,z,x+.02,y+.35,z],i*6)}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0x8fb0c8,transparent:true,opacity:.35}));rain.frustumCulled=false;roof.add(rain);
const dust=points(500,()=>[R(-4,4),R(-1.6,1.6),R(-4,4)],.012,0xcdd8e0,.45);scene.add(dust);
// ---- Sound ----
let A=null;const baseSound=sound;
sound=function(){baseSound();if(A)return;const c=audio,comp=c.createDynamicsCompressor(),rev=c.createConvolver(),wet=c.createGain();
const ir=c.createBuffer(2,c.sampleRate*2.8,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=R(-1,1)*Math.pow(1-i/d.length,3)}
rev.buffer=ir;wet.gain.value=.38;master.disconnect();master.connect(comp);master.connect(rev);rev.connect(wet).connect(comp);comp.connect(c.destination);
const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R(-1,1);
const filt=(type,f,q)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
const vol=()=>{const g=c.createGain();g.gain.value=0;g.connect(master);return g};
const bed=(type,f,q)=>{const s=c.createBufferSource(),g=vol();s.buffer=nb;s.loop=true;s.connect(filt(type,f,q)).connect(g);s.start();return g};
const pad=vol(),chase=vol(),lp=filt('lowpass',260,.8);lp.connect(pad);
for(const [i,f] of [46.25,46.8,69.3,97.4,138.2].entries()){const o=c.createOscillator(),v=c.createGain(),l=c.createOscillator(),depth=c.createGain();o.type=i<2?'sine':'triangle';o.frequency.value=f;v.gain.value=i<2?.28:.09;l.frequency.value=.045+i*.017;depth.gain.value=.025;l.connect(depth).connect(v.gain);o.connect(v).connect(lp);o.start();l.start()}
const airBuffer=c.createBuffer(1,c.sampleRate*8,c.sampleRate),airData=airBuffer.getChannelData(0);let brown=0;for(let i=0;i<airData.length;i++){brown=brown*.997+.022*R(-1,1); brown=Math.max(-.65,Math.min(.65,brown));const edge=Math.min(1,i/(c.sampleRate*.15),(airData.length-1-i)/(c.sampleRate*.15));airData[i]=brown*edge}
const air=c.createBufferSource(),airGain=vol(),airFilter=filt('lowpass',330,.8),airPan=c.createStereoPanner(),sweep=c.createOscillator(),sweepDepth=c.createGain();air.buffer=airBuffer;air.loop=true;sweep.frequency.value=.062;sweepDepth.gain.value=.52;sweep.connect(sweepDepth).connect(airPan.pan);air.connect(airFilter).connect(airPan).connect(airGain);air.start();sweep.start();
for(const f of [173,184,246]){const o=c.createOscillator(),l=c.createOscillator(),d=c.createGain();o.type='triangle';o.frequency.value=f;l.frequency.value=R(5,8);d.gain.value=9;l.connect(d).connect(o.frequency);o.connect(chase);o.start();l.start()}
A={c,filt,nb,air:airGain,vent:bed('bandpass',180,.65),rain:bed('highpass',1500,.4),pad,chase,next:0,walked:0,last:camera.position.clone()}};
// One-shot: filtered noise burst or falling tone
function hit(f,dur,v,pan=0,tone=false){const c=A.c,t=c.currentTime,g=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);let s;
if(tone){s=c.createOscillator();s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f*.7,t+dur);s.connect(g)}else{s=c.createBufferSource();s.buffer=A.nb;s.connect(A.filt('bandpass',f,1.4)).connect(g)}
g.connect(p).connect(master);s.start(t,tone?0:R(0,1));s.stop(t+dur)}
let fxLast=performance.now(),danger=0;
function draw(){const now=performance.now(),dt=Math.min(.05,(now-fxLast)/1000);fxLast=now;const t=now/1000,live=active&&!ended;
const d=Math.hypot(enemy.position.x-camera.position.x,enemy.position.z-camera.position.z);
const want=live&&!onRoof&&enemy.visible?Math.max(0,1-d/13):0;danger+=(want-danger)*Math.min(1,dt*2);
scene.environmentIntensity=ambient.intensity*.32;if(film){film.uniforms.time.value=t;film.uniforms.danger.value=flashSafe?danger*.4:danger;}
for(const f of fans)f.rotation.y+=dt*6;
if(onRoof){for(let i=1;i<9000;i+=6){rp[i]-=dt*13;if(rp[i]<0)rp[i]+=10;rp[i+3]=rp[i]+.35}rg.attributes.position.needsUpdate=true}
dust.visible=!onRoof&&flash.visible;dust.position.set(camera.position.x+Math.sin(t*.13)*.3,1.65+Math.sin(t*.21)*.15,camera.position.z+Math.cos(t*.11)*.3);
if(live){head.rotation.z=Math.random()<.04*(.2+danger)?R(-.12,.12):head.rotation.z*.85}
if(A&&audio.state==='running'){const set=(g,v)=>g.gain.setTargetAtTime(live?v:0,A.c.currentTime,.4);
set(A.vent,onRoof?.02:.035);set(A.air,onRoof?.045:.13+danger*.06);set(A.rain,onRoof?.14:0);set(A.pad,onRoof?0:.09+danger*.09);set(A.chase,danger>.45?(danger-.45)*.055:0);
const step=Math.hypot(camera.position.x-A.last.x,camera.position.z-A.last.z);A.last.copy(camera.position);
if(live&&!hidden&&step<1){A.walked+=step;if(A.walked>(keys.ShiftLeft?1.9:1.35)){A.walked=0;const v=crouch?.3:1;hit(R(75,95),.14,.22*v,0,true);hit(R(1400,2600),.06,.07*v,R(-.15,.15))}}
if(live&&t>A.next){A.next=t+R(7,19);const p=R(-.9,.9),k=Math.random();
if(k<.18&&impactBuffer){playImpact(p)}else if(k<.4){hit(R(140,230),R(1.5,3.2),.065,p);hit(R(36,62),.9,.045,p,true)}else if(k<.72){for(const m of [1,2.76,5.4])hit(R(105,160)*m,R(1.2,2.8),.022/m,p,true)}else hit(R(320,700),R(1.4,3.0),.045,p)}}
if(!meter.shouldRender(now,$('#quality').value==='low'&&touchDevice?30:60))return;if($('#quality').value==='low')renderer.render(scene,camera);else{initEffects();bloom.enabled=true;composer.render()}}
const head=new T.Group();rig.add(head);head.position.set(0,2.6,0);
for(const o of [...rig.children])if(o!==head&&o.position.y>2.55&&!arms.includes(o)){o.position.y-=2.6;head.add(o)}
eyes.position.y=-2.6;head.add(eyes);
addEventListener('resize',()=>composer?.setSize(innerWidth,innerHeight));
const sharp=()=>composer?.setPixelRatio(renderer.getPixelRatio());$('#quality').addEventListener('input',sharp);sharp();
// ===== Gameplay update =====
const M=c=>new T.MeshStandardMaterial({color:c,roughness:.8}),BG=(w,h,d)=>new T.BoxGeometry(w,h,d);
const cloth=M(0x3d5563),trim=M(0x8a9499),woodM=M(0x6b4a30),steelM=M(0x56636a),leaf=M(0x2f5a35),sofaM=M(0x5a2f33);
// Cubicle partitions: solid, and tall enough to block the entity's sight
function cubicles(g,sol,list){for(const h of list)for(const [dx,dz,w,d] of [[0,-h.d/2-.07,h.w+.14,.08],[-h.w/2-.05,-.05,.08,h.d],[h.w/2+.05,-.05,.08,h.d]]){add(g,BG(w,.85,d),cloth,h.x+dx,1.33,h.z+dz);add(g,BG(w+.02,.05,d+.02),trim,h.x+dx,1.77,h.z+dz);sol.push({x:h.x+dx,z:h.z+dz,w,d})}}
cubicles(office,solids,desks);cubicles(basement,basementSolids,bHides);for(const l of levels)cubicles(l.group,l.solids,l.hides);
// Side-room furniture
function piece(x,z,w,h,d,m){add(office,BG(w,h,d),m,x,h/2,z);solids.push({x,z,w,d})}
for(const s of [-1,1])for(const z of [-12,0,12]){
piece(s*14.5,z-3.5,.6,2.2,2.2,woodM);for(let r=0;r<4;r++)for(let i=0;i<11;i++)add(office,BG(.08,R(.25,.38),.13),[sofaM,cloth,leaf,paperM][(i+r)%4],s*14.17,.4+r*.5,z-4.4+i*.18);
piece(s*14.3,z+3,.9,.5,2.2,sofaM);add(office,BG(.25,.6,2.2),sofaM,s*14.62,.75,z+3);
piece(s*13,z+3,.8,.45,1,woodM);
piece(s*10.2,z-4.6,1.6,1.4,.6,steelM);for(let i=0;i<6;i++)add(office,BG(.3,.04,.03),trim,s*10.2+(i%2?.4:-.4),.35+(i>>1)*.42,z-4.28);
piece(s*11.7,z+4.4,.5,.55,.5,woodM);for(let i=0;i<9;i++)add(office,new T.ConeGeometry(.09,R(.5,.9),5),leaf,s*11.7+R(-.15,.15),.85,z+4.4+R(-.15,.15),R(-.5,.5),0,R(-.5,.5))}
nodes.clear();for(let x=-14;x<=14;x+=cell)for(let z=-16;z<=16;z+=cell)if(!blocked(x,z,.25))nodes.set(key(x,z),{x,z});
bNodes.clear();for(let x=-11;x<=11;x+=.5)for(let z=47;z<=73;z+=.5)if(!bBlocked(x,z))bNodes.set(key(x,z),{x,z});
for(const l of levels){l.nodes.clear();for(let x=-11;x<=11;x+=.5)for(let z=l.center-14;z<=l.center+14;z+=.5)if(!levelBlocked(l,x,z))l.nodes.set(key(x,z),{x,z})}
// Hidden ammo boxes
const boxes=[],ammoM=M(0x4d5a2c),glowM=new T.MeshBasicMaterial({color:new T.Color(.4,1.6,1.8)});
function ammoBox(g,[x,z]){const b=new T.Group();b.position.set(x,0,z);g.add(b);add(b,BG(.4,.24,.26),ammoM,0,.12,0);add(b,BG(.41,.03,.27),glowM,0,.19,0);boxes.push({g,b,x,z})}
const shuffle=a=>a.sort(()=>Math.random()-.5);
const rooms=shuffle([[-1,-12],[-1,0],[-1,12],[1,-12],[1,0],[1,12]]).slice(0,3);
for(const [s,z] of rooms)ammoBox(office,Math.random()<.5?[s*14.4,z+4.7]:[s*9.6,z-3.2]);
for(const p of shuffle([[-11,48],[11,57],[-11,73]]).slice(0,2))ammoBox(basement,p);
for(const p of [[-11,105],[11,115]])ammoBox(levels[0].group,p);for(const p of [[-11,155],[10.8,147]])ammoBox(levels[1].group,p);
// Stun: the entity drops and sits
const baseAnim=animateCreature;let sit=0;
animateCreature=function(dt,t,moving,dark){const s=isStunned();baseAnim(dt,t,moving&&!s,dark);sit+=((s?1:0)-sit)*Math.min(1,dt*7);
rig.position.y=rig.position.y*(1-sit)-1.3*sit;rig.rotation.x*=1-sit;for(const g of legs)g.rotation.x=g.rotation.x*(1-sit)-1.55*sit;for(const a of arms)a.rotation.x=a.rotation.x*(1-sit)-.45*sit;head.rotation.x=.6*sit};
// Manager's office: glass front with blinds, desk, drawer unit
const wallM=M(0x6a6e70),darkM=M(0x17191c);
function block(x,z,w,d,h,y,m,solid=true){add(office,BG(w,h,d),m,x,y,z);if(solid)solids.push({x,z,w,d})}
for(const x of [-4,4])block(x,14.52,.2,4.65,3.3,1.65,wallM);
for(const [x,w] of [[-3.8,.4],[1.9,.6],[3.8,.4]])block(x,12.2,w,.2,3.3,1.65,wallM);
block(-1,12.2,5.2,.2,.9,.45,wallM);block(-1,12.2,5.2,.2,.8,2.9,wallM,false);block(2.9,12.2,1.4,.2,.8,2.9,wallM,false);
for(let i=0;i<15;i++)add(office,BG(5.2,.008,.07),trim,-1,.95+i*.11,12.3,.35);
for(const x of [-3,-1,1])add(office,BG(.012,1.6,.012),darkM,x,1.7,12.34);
block(-1.8,14.2,1.8,1,.14,.83,woodM);desks.push({x:-1.8,z:14.2,w:1.8,d:1});
for(const x of [-2.6,-1])add(office,BG(.1,.76,.9),woodM,x,.38,14.2);
add(office,BG(.83,.5,.05),darkM,-1.8,1.25,13.96);add(office,BG(.07,.14,.05),darkM,-1.8,.95,13.96);add(office,BG(.6,.03,.2),darkM,-1.8,.915,14.45);
add(office,BG(.65,.1,.6),sofaM,-1.8,.5,15.55);add(office,BG(.65,.8,.1),sofaM,-1.8,.95,15.85);
block(1.6,16.6,3.1,.5,.85,.425,woodM);solids.push({x:1.6,z:16.1,w:3.1,d:.5});
// Six drawers, the stun gun is in a random one
const drawers=[],lucky=Math.floor(Math.random()*6);
for(let i=0;i<6;i++){const g=new T.Group(),x=.6+(i%3),y=.23+Math.floor(i/3)*.4;g.position.set(x,y,16.32);office.add(g);
add(g,BG(.94,.36,.04),woodM,0,0,0);add(g,BG(.26,.035,.04),trim,0,.08,-.04);add(g,BG(.86,.02,.42),darkM,0,-.13,.23);for(const s of [-.43,.43])add(g,BG(.02,.2,.42),woodM,s,-.04,.23);
if(i===lucky){const gun=new T.Group();buildLauncher(gun);gun.rotation.set(0,1.2,Math.PI/2);gun.position.set(0,-.04,.2);g.add(gun);g.userData.gun=gun}
drawers.push({g,x,y,open:false,has:i===lucky})}
pickup.visible=false;
function aimed(){if(chapter!==1||hidden||!introDone)return null;const f=camera.getWorldDirection(V(0,0,0));let best=null,score=.9;for(const d of drawers){const to=V(d.x,d.y,16.12).sub(camera.position),len=to.length(),s=to.divideScalar(len).dot(f);if(len<2.3&&s>score){score=s;best=d}}return best}
document.addEventListener('keydown',e=>{if(!active||e.repeat||e.code!=='KeyE')return;const d=aimed();if(!d)return;e.stopImmediatePropagation();
if(!d.open){for(const o of drawers)o.open=false;d.open=true;noise(.12,.35,0,900);say(d.has?'THE STUN GUN • E TO TAKE IT':'EMPTY DRAWER',2.5)}else if(d.has){d.has=false;d.g.userData.gun.visible=false;acquire()}else{d.open=false;noise(.1,.25,0,700)}},true);
const baseHUD=campaignHUD;campaignHUD=function(){baseHUD();for(const d of drawers)d.g.position.z+=((d.open?15.9:16.32)-d.g.position.z)*.2;const d=aimed();if(d)hint.textContent='E • '+(!d.open?'Open drawer':d.has?'Take stun gun':'Close drawer')};
nodes.clear();for(let x=-14;x<=14;x+=cell)for(let z=-16;z<=16;z+=cell)if(!blocked(x,z,.25))nodes.set(key(x,z),{x,z});
// Intro: at the manager's computer, a crash, then watch through the blinds
const DESK=11,sc=document.createElement('canvas');sc.width=512;sc.height=288;const sg=sc.getContext('2d'),stex=new T.CanvasTexture(sc);stex.colorSpace=T.SRGBColorSpace;
add(office,new T.PlaneGeometry(.75,.43),new T.MeshBasicMaterial({map:stex}),-1.8,1.25,13.99);
const report='Quarterly report — final draft\n\nStaff present after 9 PM: 1\nElevator log: no activity\nBadge readers: offline\n\nI should finish this and go home.';
let typed=0,bang=0;const baseIntro=intro,mix=(a,b,k)=>a+(b-a)*Math.min(1,Math.max(0,k));
function fov(v){if(camera.fov!==v){camera.fov=v;camera.updateProjectionMatrix()}}
intro=function(){const t=elapsed;if(t>=DESK){elapsed-=DESK;baseIntro();elapsed+=DESK;noticeUntil+=DESK;if(introDone){nextBlackout+=DESK;fov(75)}else{fov(48);if(t<DESK+2)hint.textContent='Watch through the blinds…'}return}
const n=Math.floor(mix(0,report.length,(t-.8)/4.7));if(n!==typed){typed=n;if(A&&n%2)hit(R(2200,3600),.04,.12,R(-.2,.2))}
const glitch=t>6.8&&Math.random()<.3;sg.fillStyle=glitch?'#400':'#dfe7ea';sg.fillRect(0,0,512,288);sg.fillStyle=glitch?'#f66':'#17242c';sg.font='20px monospace';(glitch?'IT IS HERE':report.slice(0,n)).split('\n').forEach((l,i)=>sg.fillText(l,24,40+i*32));stex.needsUpdate=true;
if(t>5.5&&bang<1){bang=1;noise(.6,.9,-.3,500);pulse(55,.5,1.2)}if(t>7&&bang<2){bang=2;noise(.5,.7,.2,2500);pulse(140,.25,.9)}
const a=(t-8)/1,b=(t-9)/1.8,jolt=(t>5.5&&t<6)||(t>7&&t<7.4)?R(-.015,.015):0;
camera.position.set(mix(mix(-1.8,0,a),0,b),mix(mix(1.38,1.7,a),1.885,b),mix(mix(15.35,15.2,a),12.6,b));
yaw=0;pitch=t<8?-.1:mix(-.1,0,a);camera.rotation.set(pitch+jolt,jolt,0);fov(Math.round(mix(62,48,b)));
hint.textContent=t<5.5?'11:47 PM. Just one more report…':t<7?'What was that?':t<8.5?'Something is out there.':'Check through the blinds.'};
// Caught: scream, lunge, devour
const maw=new T.Group(),jaw=new T.Group(),top=new T.Group();head.add(maw);maw.add(top,jaw);maw.position.z=.15;maw.visible=false;
add(maw,new T.CircleGeometry(.13,24),new T.MeshBasicMaterial({color:0x2a0003}),0,0,.01);
for(let i=0;i<9;i++){const x=(i-4)*.028,h=.09-Math.abs(i-4)*.008;add(top,new T.ConeGeometry(.012,h,5),bone,x,.1-x*x*3,.04,Math.PI);add(jaw,new T.ConeGeometry(.012,h,5),bone,x,-.1+x*x*3,.04)}
const bite=new T.PointLight(0xff5040,0,4);camera.add(bite);bite.position.set(.2,.1,0);
function scream(){if(!A||audio.state!=='running')return;const c=A.c,t=c.currentTime,g=c.createGain();g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.5,t+.08);g.gain.setValueAtTime(.45,t+1.5);g.gain.exponentialRampToValueAtTime(.001,t+2.4);g.connect(master);
const f1=A.filt('bandpass',1100,3),f2=A.filt('bandpass',2800,4);f1.connect(g);f2.connect(g);const v=c.createOscillator(),vg=c.createGain();v.frequency.value=11;vg.gain.value=45;v.connect(vg);v.start(t);v.stop(t+2.5);
for(const m of [1,1.013,1.5]){const o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(520*m,t);o.frequency.exponentialRampToValueAtTime(980*m,t+.3);o.frequency.exponentialRampToValueAtTime(380*m,t+2.4);vg.connect(o.frequency);o.connect(f1);o.connect(f2);o.start(t);o.stop(t+2.5)}
hit(75,2.6,.45,0,true);hit(900,1.2,.5)}
const baseFinish=finish;let dying=0,chomps=0,fromY=1.65;
finish=function(win){if(win)return baseFinish(true);if(dying)return;dying=performance.now();chomps=0;fromY=camera.position.y;ended=true;active=false;keys={};touch.style.display='none';launcher.visible=false;hint.textContent=notice.textContent='';scanPanel.style.display='none';scream()};
function collectNearbyAmmo(){for(const o of boxes)if(active&&o.g.visible&&o.b.visible&&dist(o.x,o.z)<1.3&&!tutorialOpen&&!pendingExit){o.b.visible=false;ammo=collectCells(ammo);say('AMMO BOX • +2 PULSE CELLS',2.5);pulse(520,.12,.3)}}
const baseDraw=draw;
draw=function(){
collectNearbyAmmo();
if(dying){const k=(performance.now()-dying)/1000,in_=Math.min(1,k/.35),near=1.5-1.1*in_,chew=Math.abs(Math.sin(k*8));
camera.position.y=fromY+(Math.max(.6,fromY-.7)-fromY)*Math.min(1,k/1.6);const sh=.045*in_;camera.rotation.set(R(-sh,sh)+.12*chew*in_,yaw+R(-sh,sh),.35*Math.min(1,k/2));
enemy.visible=rig.visible=maw.visible=eyes.visible=true;for(const p of smoke)p.visible=false;
rig.position.set(0,0,0);rig.rotation.set(0,0,0);head.rotation.set(0,0,R(-.15,.15));enemy.rotation.set(0,yaw,0);enemy.position.set(camera.position.x-Math.sin(yaw)*(near+.15),camera.position.y-2.6,camera.position.z-Math.cos(yaw)*(near+.15));
for(const a of arms)a.rotation.x=-1.5*in_;top.position.y=.07*chew;jaw.position.y=-.1*chew;bite.intensity=2.5;
if(k>.5&&Math.floor((k-.5)*2.6)>=chomps){chomps++;if(A){hit(R(120,220),.25,.7);hit(R(700,1400),.12,.4)}}
$('#pulseveil').style.background='#700';$('#pulseveil').style.opacity=flashSafe?.15*in_:.45*(1-chew)*in_;$('#veil').style.background=`rgba(0,0,0,${Math.max(0,Math.min(1,(k-2.4)/1))})`;
if(k>3.5){dying=0;bite.intensity=0;maw.visible=false;$('#pulseveil').style.opacity=0;$('#veil').style.background='';baseFinish(false)}}
baseDraw()};

// Fair hiding: exact test for any solid between the entity and the player
function between(){const list=chapter===1?solids:chapter===2?basementSolids:currentLevel.solids,a=enemy.position,c=camera.position;
if(!lineFree(()=>false,a.x,a.z,c.x,c.z))return true;return list.some(b=>{let lo=0,hi=1;for(const [p,d,m,h] of [[a.x,c.x-a.x,b.x,b.w/2],[a.z,c.z-a.z,b.z,b.d/2]]){if(Math.abs(d)<1e-6){if(Math.abs(p-m)>h)return false;continue}const u=(m-h-p)/d,v=(m+h-p)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}return lo<=hi})}
function safe(){return hidden||crouch&&between()}
// Once you are safe it loses the trail and wanders off
let wasSafe=false;const safeDraw=draw;draw=function(){if(active&&introDone&&!onRoof){const s=safe();if(s&&!wasSafe){if(chapter===1){const prior=lastKnown;wasAware=false;alert=0;const probe=prior&&searchPoint(nodes,prior,enemy.position);if(probe){goal=probe;path=route(enemy.position.x,enemy.position.z,probe.x,probe.z);mode='search';wait=0;decision=8}else chooseGoal();lastKnown=null}else if(chapter===2){bGoal=null;bPath=[];bSeen=false}else{lTarget=null;lPath=[];lSeen=false}}wasSafe=s}safeDraw()};
// Phones: name the on-screen buttons, not keyboard keys
const words=[[/\bQ \/ CLICK\b/,'PULSE'],[/\bE TO\b/,'USE TO'],[/\bE •/,'USE •'],[/• Q\b/,'• PULSE'],[/\bM •/,'SCAN •'],[/NUMBER KEYS/,'THE NUMBER PAD']];
for(const el of [hint,notice,hud,$('#equipment')])new MutationObserver(()=>{if(!document.body.classList.contains('mobile'))return;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){let s=n.nodeValue;for(const [a,b] of words)s=s.replace(a,b);if(s!==n.nodeValue)n.nodeValue=s}}).observe(el,{childList:true});

const mobile=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&/iPhone|iPad|Android/i.test(navigator.userAgent);
const touch=document.querySelector('#touch');
function syncTouch(){touch.style.display=mobile&&active&&!ended?'block':'none';if(!active){keys={};$('#knob').style.transform='';$('#stick').classList.remove('sprinting');}}
function startInput(){if(!mobile){renderer.domElement.requestPointerLock();return;}active=!ended;menu.style.display=active?'none':'grid';syncTouch();}
if(mobile){document.body.classList.add('mobile');$('#quality').value='low';$('#reduced').checked=true;applySettings();document.querySelector('#menu .controls').textContent='Joystick to move • Push farther forward to sprint • Swipe right to look • USE to interact';
const emit=(code,key='')=>{document.dispatchEvent(new KeyboardEvent('keydown',{code,key,bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{code,key,bubbles:true}));};
for(const b of touch.querySelectorAll('[data-key]'))b.addEventListener('pointerdown',e=>{e.preventDefault();emit(b.dataset.key)});
$('#pauseTouch').onclick=()=>{active=false;syncTouch();menu.style.display='grid';menu.querySelector('h1').textContent='PAUSED';$('#start').textContent='RESUME';updateContinue();if(audio)audio.suspend();};

let sid=null,lid=null,lx=0,ly=0;const stick=$('#stick'),knob=$('#knob'),look=$('#look'),moveZone=$('#moveZone');let originX=0,originY=0,stickRadius=40;
function moveStick(e){const radius=stickRadius;let x=(e.clientX-originX)/radius,y=(e.clientY-originY)/radius;const d=Math.hypot(x,y);if(d>1){x/=d;y/=d}knob.style.transform=`translate(${x*radius}px,${y*radius}px)`;keys.KeyW=y<-.225;keys.KeyS=y>.225;keys.KeyA=x<-.225;keys.KeyD=x>.225;keys.ShiftLeft=keys.KeyW&&y<-.78;stick.classList.toggle('sprinting',keys.ShiftLeft);}
function beginMove(e){if(sid!==null||!active||!introDone||tutorialOpen||dying)return;sid=e.pointerId;const r=stick.getBoundingClientRect();stickRadius=Math.max(1,r.width*.36);const invisible=$('#hideJoystick').checked;originX=invisible?e.clientX:r.left+r.width/2;originY=invisible?e.clientY:r.top+r.height/2;e.currentTarget.setPointerCapture(sid);moveStick(e)};stick.onpointerdown=moveZone.onpointerdown=beginMove;stick.onpointermove=moveZone.onpointermove=e=>{if(e.pointerId===sid)moveStick(e)};stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=moveZone.onpointerup=moveZone.onpointercancel=moveZone.onlostpointercapture=e=>{if(e.pointerId!==sid)return;sid=null;knob.style.transform='';keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=keys.ShiftLeft=false;stick.classList.remove('sprinting');};
look.onpointerdown=e=>{lid=e.pointerId;lx=e.clientX;ly=e.clientY;look.setPointerCapture(lid)};look.onpointermove=e=>{if(e.pointerId!==lid||!active)return;yaw-=(e.clientX-lx)*.005*Number($('#sens').value)/100;pitch=Math.max(-1.4,Math.min(1.4,pitch-(e.clientY-ly)*.005*Number($('#sens').value)/100));lx=e.clientX;ly=e.clientY;camera.rotation.set(pitch,yaw,0)};look.onpointerup=look.onpointercancel=e=>{if(e.pointerId===lid)lid=null};
const digits=$('#digits');digits.hidden=false;digits.style.display='none';for(let i=0;i<10;i++){const b=document.createElement('button');b.textContent=i;b.onpointerdown=e=>{e.preventDefault();emit('Digit'+i,String(i))};digits.append(b)};setInterval(()=>{digits.style.display=active&&chapter===3&&elapsed<codeUntil?'grid':'none'},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)$('#pauseTouch').click()});}

// Foundation integration: persisted preferences, stamina feedback and original environment artwork.
for(const id of ['quality','volume','reduced','sens','fpsToggle','motion','hideJoystick']){const el=$('#'+id);if(Object.hasOwn(prefs,id)){if(el.type==='checkbox')el.checked=!!prefs[id];else el.value=prefs[id]}el.addEventListener('input',()=>{const out={};for(const key of ['quality','volume','reduced','sens','fpsToggle','motion','hideJoystick']){const e=$('#'+key);out[key]=e.type==='checkbox'?e.checked:e.value}try{writeSettings(localStorage,out)}catch{};applySettings();sharp()})}applySettings();sharp();
const noticeTexture=new T.TextureLoader().load(noticeAsset);noticeTexture.colorSpace=T.SRGBColorSpace;const securityPoster=new T.Mesh(new T.PlaneGeometry(1.6,.8),new T.MeshBasicMaterial({map:noticeTexture}));securityPoster.position.set(-5,1.8,-16.8);office.add(securityPoster);
let prevFrame=performance.now(),roll=0;const foundationDraw=draw;draw=function(){const now=performance.now(),dt=Math.min(.05,(now-prevFrame)/1000);prevFrame=now;const fps=meter.tick(now);$('#vitals').style.display=active&&introDone?'block':'none';$('#staminaFill').style.width=condition.energy+'%';$('#staminaFill').style.background=condition.exhausted?'#c97855':'#a7c9a9';$('#staminaLabel').textContent=condition.exhausted?'RECOVER BREATH':'STAMINA';$('#fpsReadout').hidden=!$('#fpsToggle').checked;$('#fpsReadout').textContent=meter.renderFps+' FPS / '+fps+' SIM';if(active&&introDone&&!dying){const moving=!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)&&!hidden;condition.phase+=dt*(sprintAllowed?12:crouch?5:8);const target=$('#motion').checked&&moving?Math.sin(condition.phase)*.008*(sprintAllowed?1.7:1):0;roll+=(target-roll)*Math.min(1,dt*12);camera.rotation.z=roll}foundationDraw()};
// Prevent stale movement on desktop focus loss.
window.addEventListener('blur',()=>{keys={};});

let impactBuffer=null,impactLoad=false;const foundationSound=sound;sound=function(){foundationSound();if(!impactLoad){impactLoad=true;fetch(impactAsset).then(r=>{if(!r.ok)throw Error('Asset unavailable');return r.arrayBuffer()}).then(b=>audio.decodeAudioData(b)).then(b=>{impactBuffer=b}).catch(()=>{})}};
function playImpact(panValue){if(!impactBuffer||!audio||audio.state!=='running')return;const src=audio.createBufferSource(),g=audio.createGain(),p=audio.createStereoPanner();src.buffer=impactBuffer;g.gain.value=.24;p.pan.value=panValue;src.connect(g).connect(p).connect(master);src.start()}

// V16 immersion layer: map, doors, chapter briefing and lighting events.
const immersionLights=new LightingDirector();
function lightingTick(n){const before=immersionLights.phase;const out=immersionLights.tick(n,elapsed);for(const e of emergencyLights){e.lamp.intensity=out.dark?.85:0;e.marker.material.color.setHex(out.dark?0x547981:0x26363a)}if(before!==out.phase&&out.phase!=='idle')noise(.09,.4,0,out.dark?800:1300);return out;}
function lightFactor(i=0){return immersionLights.factor(elapsed,flashSafe,i)}
const emergencyLights=[];for(const [parent,coords] of [[office,[[0,-12],[0,0],[0,12]]],[basement,[[0,49],[0,60],[0,71]]],[levels[0].group,[[0,98],[0,110],[0,122]]],[levels[1].group,[[0,148],[0,160],[0,172]]]]){for(const [x,z] of coords){const lamp=new T.PointLight(0x7697a4,0,9,2);lamp.position.set(x,2.75,z);parent.add(lamp);const marker=add(parent,BG(.24,.07,.14),new T.MeshBasicMaterial({color:0x324b53}),x,3.04,z);emergencyLights.push({parent,lamp,marker})}}
const doors=[];let pendingExit=null,tutorialOpen=false,guideSeen='';
function addDoor(parent,n,x,z,width,angle,exit=false){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);const material=M(exit?0x40564d:0x565c61);const leaves=hingeLeaves(width).map(spec=>{const pivot=new T.Group();pivot.position.set(spec.x,0,0);g.add(pivot);const center=-spec.side*spec.width/2;add(pivot,BG(spec.width-.08,2.48,.12),material,center,1.24,0);add(pivot,BG(spec.width-.18,.16,.15),trim,center,2.36,0);for(const face of [-1,1])add(pivot,BG(.24,.07,.11),trim,-spec.side*(spec.width-.25),1.02,face*.1);return {...spec,pivot}});for(const side of [-1,1])add(g,BG(.11,2.65,.24),trim,side*width/2,1.325,0);add(g,BG(width+.13,.15,.24),trim,0,2.6,0);const door={n,x,z,width,angle,leaves,exit,target:0,progress:0};doors.push(door);return door}
// Build wall and door from the same interval, never place a partition across its gap.
// Corridor-facing observation windows. The sill is above crouching eye level.
const blindMaterial=new T.MeshStandardMaterial({color:0x68716e,roughness:.94});
const glassMaterial=new T.MeshStandardMaterial({color:0x94a9b4,transparent:true,opacity:.075,roughness:.2,metalness:0,depthWrite:false,side:T.DoubleSide});
function observationWindow(x,z,width){
 const sill=1.12,top=2.28,h=top-sill;
 block(x,z,.2,width,sill,sill/2,wallM,false);
 block(x,z,.2,width,3.3-top,(3.3+top)/2,wallM,false);
 solids.push({x,z,w:.2,d:width,window:true});
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.PI/2;office.add(g);
 add(g,BG(width-.12,h-.12,.025),glassMaterial,0,(sill+top)/2,0);
 for(const u of [-width/2+.04,width/2-.04])add(g,BG(.08,h,.24),trim,u,(sill+top)/2,0);
 for(const y of [sill+.035,top-.035])add(g,BG(width,.07,.26),trim,0,y,0);
 for(let y=sill+.14;y<top-.08;y+=.145)add(g,BG(width-.15,.032,.11),blindMaterial,0,y,0,.48);
 for(const u of [-width*.30,width*.30])add(g,BG(.012,h-.14,.012),darkM,u,(sill+top)/2,.075);
}
function officeWallRun(x,lo,hi){
 let edge=lo;
 for(const z of [-14.7,-3,3,14.5]){
  const width=1.8,a=z-width/2,b=z+width/2;
  if(a<lo+.08||b>hi-.08)continue;
  if(a>edge)block(x,(edge+a)/2,.2,a-edge,3.3,1.65,wallM);
  observationWindow(x,z,width);edge=b;
 }
 if(hi>edge)block(x,(edge+hi)/2,.2,hi-edge,3.3,1.65,wallM);
}
const officeDoorCenters=[-12,-9,0,9,12],roomDoorWidth=1.4;
for(const side of [-1,1]){
 const x=side*9;let edge=-16.85;
 for(const z of officeDoorCenters){
  const lo=z-roomDoorWidth/2,hi=z+roomDoorWidth/2;
  if(lo>edge)officeWallRun(x,edge,lo);
  addDoor(office,1,x,z,roomDoorWidth,Math.PI/2);
  block(x,z,.2,roomDoorWidth,.65,2.975,wallM,false);
  edge=hi;
 }
 if(edge<16.85)officeWallRun(x,edge,16.85);
}
addDoor(office,1,2.9,12.2,1.4,0);
// Each new partition is checked against existing obstacles before placement.
function freeRect(list,x,z,w,d,pad=.3){return !list.some(b=>Math.abs(x-b.x)<(w+b.w)/2+pad&&Math.abs(z-b.z)<(d+b.d)/2+pad)}
function addCover(parent,list,hides,x,z,w=1.8,d=1.05){if(!freeRect(list,x,z,w+.2,d+.2,.45))return false;add(parent,BG(w,.13,d),steelM,x,.84,z);for(const dx of [-w/2+.13,w/2-.13])for(const dz of [-d/2+.12,d/2-.12])add(parent,BG(.12,.78,.12),trim,x+dx,.39,z+dz);list.push({x,z,w,d});hides.push({x,z,w,d});add(parent,BG(w,.85,.1),cloth,x,1.32,z-d/2);list.push({x,z:z-d/2,w,d:.1});return true}
function partition(parent,list,x,z,w,d){if(!freeRect(list,x,z,w,d,.45))return false;add(parent,BG(w,2.85,d),M(0x454d50),x,1.425,z);list.push({x,z,w,d});return true}
// Keep the central spine clear, with more enclosed side bays and cross routes.
for(const z of [50,56,63,68,72])for(const x of [-5,5,-2.8,2.8])if(!panels.some(p=>Math.hypot(x-p.x,z-p.z)<2.5)&&!(Math.abs(x)<4&&[54.5,66.5].some(d=>Math.abs(z-d)<1.6)))addCover(basement,basementSolids,bHides,x,z);
for(const z of [54.5,66.5])for(const x of [-5.5,5.5])if(partition(basement,basementSolids,x,z,3.4,.18)){add(basement,BG(3.45,.12,.25),trim,x,2.8,z)}
const archive=levels[0];for(const z of [98,102,106,110,114,118,122])for(const x of [-6,6,-3,3])if(!archive.tasks.some(p=>Math.hypot(x-p.x,z-p.z)<2.6)&&Math.hypot(x,z-123)>2.7&&!(Math.abs(x)<=3&&[102,110,118].some(d=>Math.abs(z-d)<1.5)))addCover(archive.group,archive.solids,archive.hides,x,z,1.65,1.05);
for(const z of [105,115])for(const x of [-6,6])partition(archive.group,archive.solids,x,z,.18,3.1);
// Archive main cross-corridor doors span the original 5 m gaps.
for(const z of [102,110,118]){addDoor(archive.group,3,0,z,1.4,0);for(const side of [-1,1]){const x=side*1.6;add(archive.group,BG(1.8,3.2,.28),wallM,x,1.6,z);archive.solids.push({x,z,w:1.8,d:.28});}add(archive.group,BG(1.4,.55,.28),wallM,0,2.925,z);}
// Basement service bay doors in open side passages, with solid frames / side panels.
for(const z of [54.5,66.5]){addDoor(basement,2,0,z,1.4,0);for(const x of [-1.7,1.7]){add(basement,BG(2,3.2,.18),wallM,x,1.6,z);basementSolids.push({x,z,w:2,d:.18});}add(basement,BG(1.4,.55,.18),wallM,0,2.925,z);}
officeGate.visible=false;gate.visible=false;for(const l of levels)l.doorMesh.visible=false;
const exitDoors={1:addDoor(office,1,12,16.55,2.4,Math.PI,true),2:addDoor(basement,2,0,46.4,1.4,0,true),3:addDoor(archive.group,3,0,95.45,1.4,0,true),4:addDoor(levels[1].group,4,0,145.45,1.4,0,true)};
function currentDoors(){return onRoof?[]:doors.filter(d=>d.n===chapter)}
function doorBlocked(x,z){return currentDoors().some(d=>!d.exit&&d.progress<.72&&hingeBlocked({...d,progress:0},x,z))}
function objectiveNearby(){return chapter===1?items.some(p=>!p.got&&dist(p.x,p.z)<2.2)||dist(12,15.8)<2.3:chapter===2?panels.some(p=>!p.on&&dist(p.x,p.z)<1.8)||dist(0,47)<2:!onRoof&&(currentLevel.tasks.some(p=>!p.on&&dist(p.x,p.z)<1.9)||dist(currentLevel.exit.x,currentLevel.exit.z)<2)}
function nearDoor(){if(hidden)return null;const f=camera.getWorldDirection(new T.Vector3());return currentDoors().filter(d=>!d.exit&&dist(d.x,d.z)<Math.max(2.2,d.width/2+.4)).map(d=>({d,s:(d.x-camera.position.x)*f.x+(d.z-camera.position.z)*f.z})).filter(o=>o.s>0).sort((a,b)=>dist(a.d.x,a.d.z)-dist(b.d.x,b.d.z))[0]?.d}
function doorNearby(d,p,range){const {u,v}=doorCoordinates(d,p.x,p.z);return Math.abs(u)<d.width/2+.3&&Math.abs(v)<range}
function updateDoors(dt){for(const d of currentDoors()){
let next=d.progress+(d.target-d.progress)*Math.min(1,dt*5);if(Math.abs(next-d.target)<.002)next=d.target;
// A closing door pauses rather than reopening. Neither character can toggle it.
if(!d.exit&&d.target===0&&next<d.progress&&[camera.position,enemy.position].some(p=>doorNearby(d,p,.45)||Array.from({length:9},(_,i)=>d.progress+(next-d.progress)*i/8).some(progress=>hingeBlocked({...d,progress},p.x,p.z,.35))))continue;
const changed=(d.progress<.72)!==(next<.72);d.progress=next;if(changed&&!d.exit){path=[];repath=0;bPath=[];bRepath=0;lPath=[];lRepath=0}for(const leaf of d.leaves)leaf.pivot.rotation.y=hingeAngle(leaf,d.progress)
}}
function transition(go){if(pendingExit)return;exitDoors[chapter].target=1;pendingExit={go,at:elapsed+1.05};keys={};noise(.14,.8,0,650);say('ACCESS GRANTED • DOOR OPENING',2)}
const oldBasement=enterBasement,oldExtra=enterExtra,oldRoof=enterRoof;
enterBasement=function(){if(active&&chapter===1)transition(()=>{oldBasement();showGuide()});else{oldBasement();showGuide()}};
enterExtra=function(n){if(active&&chapter===n-1)transition(()=>{oldExtra(n);showGuide()});else{oldExtra(n);showGuide()}};
enterRoof=function(){if(active&&chapter===4&&!onRoof)transition(()=>{oldRoof();showGuide()});else{oldRoof();showGuide()}};
// Rebuild navigation after adding solid cover; search checks closed doors dynamically.
nodes.clear();for(let x=-14;x<=14;x+=cell)for(let z=-16;z<=16;z+=cell)if(!blocked(x,z,.25))nodes.set(key(x,z),{x,z});
bNodes.clear();for(let x=-11;x<=11;x+=.5)for(let z=47;z<=73;z+=.5)if(!bBlocked(x,z))bNodes.set(key(x,z),{x,z});
archive.nodes.clear();for(let x=-11;x<=11;x+=.5)for(let z=96;z<=124;z+=.5)if(!levelBlocked(archive,x,z))archive.nodes.set(key(x,z),{x,z});
const guides={1:['Find the artifacts','Collect the antique key, engraved shield and valve wheel. Search the manager’s drawers for the pulse launcher. Use the permanent map to find objectives and supplies. Look through the corridor windows to check for movement. Crouch below the blinds or hide under desks, then reach the staircase.'],2:['Restore the power','Activate all three electrical relays, then open the emergency gate. Use maintenance tables and side bays to hide; closed doors block the entity.'],3:['Recover the records','Find three archive records. Each reveals one digit of the access code. Enter the digits at the exit terminal in A–B–C order.'],4:['Get to the roof','Enable the generator, release the magnetic lock and activate the rescue beacon. Then open roof access.'],roof:['Answer the beacon','Follow the green beacon and interact with it to escape.']};
function showGuide(){const id=onRoof?'roof':chapter;if(guideSeen===id)return;guideSeen=id;tutorialOpen=true;keys={};motion.reset();$('#guideChapter').textContent=onRoof?'FINAL OBJECTIVE':'CHAPTER 0'+chapter;$('#guideTitle').textContent=guides[id][0];$('#guideText').textContent=guides[id][1];$('#chapterGuide').hidden=false;}
function closeGuide(){tutorialOpen=false;$('#chapterGuide').hidden=true;keys={};motion.reset()}
$('#guideClose').onclick=closeGuide;$('#reviewGuide').onclick=()=>{guideSeen='';$('#start').click()};
function skipIntroduction(){if(!active||introDone||chapter!==1)return;elapsed=20.01;camera.position.set(0,1.65,12.6);yaw=pitch=0;camera.rotation.set(0,0,0);intro();enemy.visible=true;flash.visible=false;showGuide();$('#skipIntro').hidden=true;}
$('#skipIntro').onclick=skipIntroduction;
window.addEventListener('keydown',e=>{if(!active)return;if(tutorialOpen){if(e.code==='KeyE'||e.code==='Enter')closeGuide();e.stopImmediatePropagation();return}if(pendingExit){e.stopImmediatePropagation();return}if(e.code==='KeyK'&&!introDone){skipIntroduction();e.stopImmediatePropagation();return}if(e.code==='KeyE'&&!e.repeat&&introDone&&!hidden){const d=nearDoor();if(d&&!aimed()&&!objectiveNearby()){d.target=1-d.target;goal=null;path=[];repath=0;wait=0;bGoal=null;bPath=[];bRepath=0;lTarget=null;lPath=[];lRepath=0;noise(.10,.4,0,750);say(d.target?'DOOR OPENING':'DOOR CLOSING',1);e.stopImmediatePropagation()}}},true);
// Mobile synthetic keyboard events target document, and still traverse window capture.
function objectiveMap(){scanPanel.style.display=active&&introDone&&!dying?'block':'none';if(!active||!introDone||dying)return;const g=scanCtx,cx=120,cy=120,scale=6.0,px=camera.position.x,pz=camera.position.z;g.clearRect(0,0,240,240);g.save();g.beginPath();g.arc(cx,cy,118,0,Math.PI*2);g.clip();g.fillStyle='#091811ed';g.fillRect(0,0,240,240);g.strokeStyle='#28483c';for(const r of [38,76,114]){g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke()}g.save();g.translate(cx,cy);g.rotate(yaw);g.scale(scale,scale);g.translate(-px,-pz);const walls=onRoof?[{x:-11,z:210,w:.3,d:24},{x:11,z:210,w:.3,d:24},{x:0,z:198,w:22,d:.3},{x:0,z:222,w:22,d:.3}]:chapter===1?solids:chapter===2?basementSolids:currentLevel.solids;g.fillStyle='#547065';for(const b of walls)g.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);for(const d of currentDoors()){g.save();g.translate(d.x,d.z);g.rotate(-d.angle);g.fillStyle=d.progress>.8?'#6ca786':'#b5ab89';g.fillRect(-d.width/2,-.12,d.width,.24);g.restore()}g.restore();
const markers=[];if(onRoof)markers.push({x:0,z:201.1,c:'#79e6a0',kind:'exit'});else{const tasks=chapter===1?items.filter(p=>!p.got):chapter===2?panels.filter(p=>!p.on):currentLevel.tasks.filter(p=>!p.on);for(const p of tasks)markers.push({x:p.x,z:p.z,c:'#eac45e',kind:'objective'});const exit=chapter===1?{x:12,z:15.8}:chapter===2?{x:0,z:47}:currentLevel.exit;markers.push({...exit,c:tasks.length?'#a17b64':'#79e6a0',kind:'exit'});for(const o of boxes)if(o.g.visible&&o.b.visible)markers.push({x:o.x,z:o.z,c:'#87c7ff',kind:'supply'});if(chapter===1&&!hasLauncher)markers.push({x:1.6,z:16.0,c:'#87c7ff',kind:'supply'});}
for(const m of markers){const {x,y}=markerPosition(m,px,pz,yaw,scale,104);g.fillStyle=m.c;g.strokeStyle='#07120e';g.lineWidth=1.5;g.beginPath();if(m.kind==='objective'){g.moveTo(cx+x,cy+y-5);g.lineTo(cx+x+5,cy+y);g.lineTo(cx+x,cy+y+5);g.lineTo(cx+x-5,cy+y);g.closePath();g.fill();g.stroke()}else{g.fillRect(cx+x-4,cy+y-4,8,8);if(m.kind==='supply'){g.fillStyle='#193d50';g.fillRect(cx+x-1,cy+y-3,2,6);g.fillRect(cx+x-3,cy+y-1,6,2)}}}g.fillStyle='#effff4';g.beginPath();g.moveTo(cx,cy-9);g.lineTo(cx+6,cy+7);g.lineTo(cx,cy+3);g.lineTo(cx-6,cy+7);g.closePath();g.fill();g.restore();g.strokeStyle='#87a998';g.lineWidth=2;g.beginPath();g.arc(cx,cy,118,0,Math.PI*2);g.stroke();}
const immersionDraw=draw;draw=function(){if(active&&introDone&&!dying&&!pendingExit){showGuide();const d=nearDoor();if(d&&!aimed()&&!tutorialOpen&&!objectiveNearby())hint.textContent=(mobile?'USE':'E')+' • '+(d.target?'Close door':'Open door')}$('#skipIntro').hidden=!(active&&!introDone&&chapter===1);$('#reviewGuide').hidden=!(introDone&&!active&&!ended);immersionDraw();objectiveMap()};


// TEMPORARY QA ONLY: Alt+Shift+1..5 or ?qa=1..5. Remove before release.
const qaChapter=Number(new URLSearchParams(location.search).get('qa'))||0;
const qaEnabled=Number.isInteger(qaChapter)&&qaChapter>=1&&qaChapter<=5;
const saveNormalStage=saveStage;saveStage=function(n){if(!qaEnabled)saveNormalStage(n)};
const qaStart=$('#start').onclick;
let qaLoaded=false;
$('#start').onclick=function(){
 if(qaEnabled&&!qaLoaded&&qaChapter>1&&!ended){
  qaLoaded=true;introDone=true;elapsed=21;enemy.visible=true;flash.visible=false;hidden=crouch=false;keys={};
  if(qaChapter===2)oldBasement();else{oldExtra(qaChapter===5?4:qaChapter);if(qaChapter===5)oldRoof()}
  guideSeen='';showGuide();flash.visible=false;
 }
 qaStart();
};
if(qaEnabled){status.textContent='QA MODE • '+(qaChapter===5?'ROOFTOP':chapterNames[qaChapter]);$('#continue').hidden=true}
window.addEventListener('keydown',e=>{
 if(!e.altKey||!e.shiftKey||e.repeat||!/^Digit[1-5]$/.test(e.code))return;
 e.preventDefault();e.stopImmediatePropagation();
 const url=new URL(location.href);url.searchParams.set('qa',e.code.slice(-1));location.href=url.href;
},true);

// Touch-only UI feedback; desktop controls are unchanged.
if(mobile){const controlsDraw=draw;draw=function(){controlsDraw();const a=$('#actions');a.style.visibility=introDone&&!tutorialOpen&&!dying?'visible':'hidden';$('#stick').style.visibility=introDone&&!tutorialOpen&&!dying?'visible':'hidden';a.querySelector('[data-key="KeyF"]').classList.toggle('selected',flash.visible);a.querySelector('[data-key="KeyC"]').classList.toggle('selected',crouch);a.querySelector('[data-key="KeyQ"]').classList.toggle('unavailable',!hasLauncher||ammo<=0);const badge=$('#ammoBadge');badge.textContent=String(ammo);badge.hidden=!hasLauncher;$('#moveZone').style.visibility=introDone&&!tutorialOpen&&!dying?'visible':'hidden';};}
