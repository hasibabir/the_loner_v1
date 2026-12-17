// Pure immersion systems; deterministic RNG injection for tests.
export class LightingDirector {
 constructor(random=Math.random){this.random=random;this.chapter=0;this.phase='idle';this.next=0;this.end=0;this.willDark=false;this.event='false';}
 range(a,b){return a+this.random()*(b-a)}
 tick(chapter,now){if(this.chapter!==chapter){this.chapter=chapter;this.phase='idle';this.next=now+this.range(22,65)}
 if(this.phase==='idle'&&now>=this.next){this.phase='warning';this.end=now+this.range(.8,2.2);const r=this.random();this.event=r<.5?'false':r<.8?'short':r<.95?'long':'partial';this.willDark=this.event==='short'||this.event==='long';}
 if(this.phase==='warning'&&now>=this.end){if(this.willDark){this.phase='dark';this.end=now+(this.event==='long'?this.range(15,30):this.range(5,15))}else if(this.event==='partial'){this.phase='partial';this.end=now+this.range(5,18)}else{this.phase='idle';this.next=now+this.range(22,65)}}
 if((this.phase==='dark'||this.phase==='partial')&&now>=this.end){this.phase='idle';this.next=now+this.range(22,65)}return {phase:this.phase,dark:this.phase==='dark'};}
 factor(now,reduced,index=0){if(this.phase==='warning')return reduced?.65:Math.sin(now*23+index*.21)>.15?.12:1;if(this.phase==='partial')return index%3===0?.08:1;return this.phase==='dark'?0:1;}
}
export function doorCoordinates(d,x,z){const dx=x-d.x,dz=z-d.z;return {u:dx*Math.cos(d.angle)-dz*Math.sin(d.angle),v:dx*Math.sin(d.angle)+dz*Math.cos(d.angle)}}
export function markerPosition(m,px,pz,yaw,scale,radius){const dx=(m.x-px)*scale,dz=(m.z-pz)*scale;let x=dx*Math.cos(yaw)-dz*Math.sin(yaw),y=dx*Math.sin(yaw)+dz*Math.cos(yaw),len=Math.hypot(x,y);if(len>radius){x*=radius/len;y*=radius/len}return {x,y};}

// Hinges rotate around the vertical axis; wide openings use two leaves.
export function hingeLeaves(width){return width>2.5?[{side:-1,x:-width/2,width:width/2},{side:1,x:width/2,width:width/2}]:[{side:-1,x:-width/2,width}]}
export function hingeAngle(leaf,progress){return leaf.side*Math.PI/2*progress}
export function hingeBlocked(d,x,z,r=.25){const {u,v}=doorCoordinates(d,x,z);return hingeLeaves(d.width).some(leaf=>{const a=hingeAngle(leaf,d.progress),dx=u-leaf.x;const q=dx*Math.cos(a)-v*Math.sin(a),n=dx*Math.sin(a)+v*Math.cos(a);return Math.abs(q+leaf.side*leaf.width/2)<(leaf.width-.08)/2+r&&Math.abs(n)<.06+r})}
export function collectCells(ammo){return ammo+2}
