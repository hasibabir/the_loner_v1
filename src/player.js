export class PlayerCondition {
 constructor(){this.energy=100;this.exhausted=false;this.phase=0;}
 update(dt,{moving,running,hidden,crouched}){const sprint=running&&moving&&!hidden&&!crouched&&!this.exhausted;this.energy=Math.max(0,Math.min(100,this.energy+dt*(sprint?-16:hidden?23:moving?7:15)));if(this.energy<=0)this.exhausted=true;if(this.energy>=30)this.exhausted=false;return sprint&&!this.exhausted;}
 reset(){this.energy=100;this.exhausted=false;this.phase=0;}
}
// Smooth acceleration and turning. Release is immediate to preserve precise stealth positioning.
export class Movement {
 constructor(){this.x=0;this.z=0;this.speed=0;}
 step(a,b,yaw,maxSpeed,dt){const n=Math.hypot(a,b);if(!n){this.reset();return {dx:0,dz:0}}const x=(-Math.sin(yaw)*a+Math.cos(yaw)*b)/n,z=(-Math.cos(yaw)*a-Math.sin(yaw)*b)/n,k=1-Math.exp(-dt*15);this.x+=(x-this.x)*k;this.z+=(z-this.z)*k;this.speed+=(maxSpeed-this.speed)*k;return {dx:this.x*this.speed*dt,dz:this.z*this.speed*dt};}
 reset(){this.x=this.z=this.speed=0;}
}
