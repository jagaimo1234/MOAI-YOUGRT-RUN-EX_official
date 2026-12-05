// Local EX giant-author choreography. All positions use the room's world space.
export function updateGiantAuthor({T,motion,race,dt,frame,at,length}) {
 const {g,legs}=motion,up=new T.Vector3(0,1,0);
 const bed=new T.Vector3(365-201.25,49,60-201.25);
 const sleepQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 const upright=new T.Quaternion().setFromAxisAngle(up,Math.PI/2);
 const random=(a,b)=>a+Math.random()*(b-a),ease=t=>t*t*(3-2*t);
 let s=motion.behavior;
 if(!s){s=motion.behavior={phase:'sleep',time:0,duration:random(7,12),visits:0};g.position.copy(bed);g.quaternion.copy(sleepQ);legs.forEach(l=>l.rotation.set(0,0,0));}
 if(!['racing','finished'].includes(race.state))return;
 function transition(phase,duration,position,quaternion){s.phase=phase;s.time=0;s.duration=duration;s.from=g.position.clone();s.to=position.clone();s.qFrom=g.quaternion.clone();s.qTo=quaternion.clone();}
 function seek(){
   if(s.visits>=2&&Math.random()<.38){transition('home',random(5,8),new T.Vector3(bed.x,0,bed.z),upright);return;}
   // Prefer landmarks near the racing pack, but walk there rather than teleport.
   let candidates=[];
   for(let i=0;i<24;i++){let d=race.player.d+110+i*24,p=frame(d).p;if(p.y<95)candidates.push({d,p});}
   let pick=candidates[Math.floor(Math.random()*candidates.length)]||{d:race.player.d,p:frame(race.player.d).p};
   const face=pick.p.y>28||Math.random()<.55;
   let foot,pose,didLean=false;
   if(face){
     const head=at(pick.d,3,7),horizontal=Math.sqrt(Math.max(0,154*154-head.y*head.y));
     let best=null;
     for(let angle=0;angle<Math.PI*2;angle+=Math.PI/12){let v=new T.Vector3(head.x+Math.cos(angle)*horizontal,0,head.z+Math.sin(angle)*horizontal);if(Math.abs(v.x)>180||Math.abs(v.z)>180)continue;let score=v.distanceTo(g.position);if(!best||score<best.score)best={v,score};}
     if(best){didLean=true;foot=best.v;pose=new T.Quaternion().setFromUnitVectors(up,head.clone().sub(foot).normalize()).multiply(upright);}
   }
   if(!foot){foot=pick.p.clone();foot.y=Math.max(0,pick.p.y-3);pose=new T.Quaternion().setFromAxisAngle(up,Math.atan2(frame(pick.d).f.x,frame(pick.d).f.z));}
   s.encounter={d:pick.d,kind:didLean?'face':'straddle',pose};
   let direction=foot.clone().sub(g.position);direction.y=0;
   let heading=new T.Quaternion().setFromAxisAngle(up,Math.atan2(direction.x,direction.z));
   transition('walk',Math.max(4,g.position.distanceTo(foot)/random(19,28)),foot,heading);s.visits++;
 }
 s.time+=Math.min(dt,.05);let f=Math.min(1,s.time/s.duration);
 if(s.phase==='sleep'){
   g.position.copy(bed);g.position.y+=Math.sin(s.time*1.5)*.25;g.quaternion.copy(sleepQ);
   if(f===1)transition('rise',3.5,new T.Vector3(345-201.25,0,180-201.25),upright);
 }else{
   g.position.lerpVectors(s.from,s.to,s.phase==='walk'||s.phase==='home'?f:ease(f));g.quaternion.slerpQuaternions(s.qFrom,s.qTo,ease(Math.min(1,f*3)));
   const walking=s.phase==='walk'||s.phase==='home';
   legs.forEach((leg,i)=>{leg.rotation.set(walking?Math.sin(s.time*6)*(i?-1:1)*.34:0,0,s.phase==='pose'&&s.encounter?.kind==='straddle'?(i?-1:1)*.14:0);});
   if(walking)g.position.y+=Math.abs(Math.sin(s.time*6))*.9;
   if(f===1){
     if(s.phase==='rise'||s.phase==='recover')seek();
     else if(s.phase==='walk')transition('lean',2.5,g.position,s.encounter.pose);
     else if(s.phase==='lean')transition('pose',random(3,6),g.position,g.quaternion);
     else if(s.phase==='pose')transition('recover',2.5,g.position,upright);
     else if(s.phase==='home')transition('lie',4,bed,sleepQ);
     else if(s.phase==='lie'){s.phase='sleep';s.time=0;s.duration=random(6,14);s.visits=0;}
   }
 }
 if(!['walk','lean','pose'].includes(s.phase))return;
 g.updateMatrixWorld(true);
 const contacts=s.encounter?.kind==='face'&&['lean','pose'].includes(s.phase)?[g.localToWorld(new T.Vector3(0,154,0))]:[-14,14].map(x=>g.localToWorld(new T.Vector3(x,1,0)));
 for(const c of race.cars){if(c.finish!==null||c.cooldown>0)continue;let p=at(c.d,c.l,2);if(contacts.some(point=>Math.abs(point.y-p.y)<9&&Math.hypot(point.x-p.x,point.z-p.z)<5)){c.v=Math.min(c.v,24);c.cooldown=1.3;if(c.id===0)race.say('作者が近い！ 空いている側へ！');}}
 if(s.phase==='lean'&&s.encounter){let delta=((s.encounter.d-race.player.d+length/2)%length+length)%length-length/2;if(delta>0&&delta<90)race.say(s.encounter.kind==='face'?'作者が顔を近づけてくる！':'作者がコースをまたぐぞ！');}
}
