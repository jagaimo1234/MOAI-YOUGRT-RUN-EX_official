export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const names=['YOU / モアイ','潮風','凪','荒波','夕凪','白波','海鳴','暁','疾風'];
export class Race{
 constructor(length){this.length=length;this.reset()}
 reset(){this.time=0;this.state='ready';this.energy=100;this.boosting=false;this.boostLocked=false;this.throttleGrace=0;this.slip=false;this.hits=0;this.passes=0;this.message='';this.messageUntil=0;this.cars=names.map((name,i)=>({id:i,name,d:i?8+(i-1)*6:0,l:i?((i%3)-1)*3:0,v:0,finish:null,cooldown:0}));this.order=[];this.lap=1}
 start(){this.reset();this.state='racing'}
 get player(){return this.cars[0]}
 get rank(){return 1+this.cars.slice(1).filter(c=>c.finish!==null?(this.player.finish===null||c.finish<this.player.finish):c.d>this.player.d).length}
 say(text){this.message=text;this.messageUntil=this.time+2}
 step(dt,input={},curvature=0){if(this.state==='finished'){dt=clamp(dt,0,.05);this.time+=dt;for(let c of this.cars.slice(1)){if(c.finish!==null)continue;c.v+=(40+c.id*.65-c.v)*dt;c.d=Math.min(this.length*3,c.d+c.v*dt);if(c.d>=this.length*3){c.finish=this.time;this.order.push(c.id)}}return}if(this.state!=='racing')return;dt=clamp(dt,0,.05);this.time+=dt;let p=this.player,oldRank=this.rank,oldLap=this.lap;
 this.slip=this.cars.slice(1).some(c=>c.d>p.d&&c.d-p.d<24&&Math.abs(c.l-p.l)<1.5);
 if(!input.boost)this.boostLocked=false;
 if(input.boost&&this.energy<=.05)this.boostLocked=true;
 this.boosting=!!input.boost&&!this.boostLocked&&this.energy>0&&p.finish===null;
 this.energy=clamp(this.energy+dt*(this.boosting?-25:!input.boost?(this.slip?14:9):0),0,100);
 if(this.boosting&&this.energy===0)this.boostLocked=true;
 let pressed=input.throttle!==false||!!input.boost;this.throttleGrace=pressed?.6:Math.max(0,this.throttleGrace-dt);let throttle=pressed||this.throttleGrace>0;
 let steer=(input.right?1:0)-(input.left?1:0),target=this.boosting?53:this.slip?45:42.5;
 target-=Math.min(5,Math.abs(curvature)*190);if(!throttle)target=12;if(input.brake)target=10;
 p.v+=(target-p.v)*Math.min(1,dt*(this.boosting?1.9:throttle?1.7:.65));p.l=clamp(p.l+steer*dt*(4.4+p.v*.03)-curvature*p.v*p.v*dt*.04,-5.1,5.1);if(Math.abs(p.l)>4.95)p.v=Math.max(18,p.v-dt*18);
 for(const c of this.cars){c.cooldown=Math.max(0,c.cooldown-dt);if(c.finish!==null)continue;if(c.id){let desired=38+c.id*.65+2*Math.sin(this.time*.32+c.id);let ahead=this.cars.find(o=>o!==c&&o.d>c.d&&o.d-c.d<13&&Math.abs(o.l-c.l)<1.8);let lane=ahead?(ahead.l>0?-3.4:3.4):Math.sin(this.time*.14+c.id*2)*3.6;c.l+=clamp(lane-c.l,-dt*2.3,dt*2.3);if(ahead&&Math.abs(ahead.l-c.l)<1.8)desired=Math.min(desired,ahead.v-1);c.v+=(desired-c.v)*dt*1.2}
 let before=c.d;c.d=Math.min(this.length*3,c.d+c.v*dt);if(c.d>=this.length*3){c.finish=this.time-dt+(this.length*3-before)/Math.max(c.v,.01);this.order.push(c.id)}}
 for(const c of this.cars.slice(1)){if(p.finish===null&&c.finish===null&&Math.abs(c.d-p.d)<2.8&&Math.abs(c.l-p.l)<1.45&&!p.cooldown&&!c.cooldown){p.v*=.68;c.v*=.85;p.cooldown=c.cooldown=1.3;p.l=clamp(p.l+(p.l>=c.l?1:-1)*.8,-5.1,5.1);this.hits++;this.say('接触！ ラインを変えよう')}}
 this.lap=Math.min(3,1+Math.floor(p.d/this.length));if(this.rank<oldRank){this.passes+=oldRank-this.rank;this.say('OVERTAKE +'+(oldRank-this.rank))}if(this.lap>oldLap)this.say(this.lap===3?'FINAL LAP':'LAP '+this.lap);
 if(p.finish!==null){this.boosting=false;this.state='finished';this.finalRank=this.rank}if(this.time>this.messageUntil)this.message=''}
}
export function clock(t){let cs=Math.floor(t*100);return `${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`}
