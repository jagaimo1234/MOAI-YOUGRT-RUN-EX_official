import {fireRobotDuel,tickRobotDuels} from './robot-duel.js';
// Local EX: independent flight / attack / landing choreography for both Mk2 variants.
export function animateRobotFleet({T,actors,race,battle,frame,at,place,length,scene,bottleModel}){
 tickRobotDuels({T,actors,race,battle,scene});
 const random=(a,b)=>a+Math.random()*(b-a),smooth=t=>t*t*(3-2*t);
 for(const [index,r] of actors.entries()){
  const {actor,ring}=r;let dt=Math.max(0,Math.min(.05,race.time-(r.flight?.lastTime??race.time)));
  if(!r.flight||race.time<r.flight.lastTime){r.flight={phase:'cruise',timer:0,duration:4+index*2,lastTime:race.time,d:race.player.d+100+index*40,lane:(index%2?1:-1)*22,height:25,side:index%2?1:-1,shots:0};dt=0;}
  const s=r.flight;s.lastTime=race.time;let opponent=actors.filter(other=>other!==r&&!!other.isRed!==!!r.isRed&&other.flight).sort((a,b)=>Math.abs(a.flight.d-s.d)-Math.abs(b.flight.d-s.d))[0];
  actor.visible=['racing','finished','paused'].includes(race.state);ring.visible=false;if(!actor.visible)continue;
  const active=race.state==='racing';if(!active)dt=0;
  const enter=(phase,duration)=>{s.phase=phase;s.timer=0;s.duration=duration;s.fromD=s.d;s.fromLane=s.lane;s.fromHeight=s.height;};
  const pair=r.isRed||r===actors.find(a=>!a.isRed);const featured=pair&&race.time>=3&&(race.time-3)%20<9;
  if(featured){opponent=r.isRed?actors.find(a=>!a.isRed):actors.find(a=>a.isRed);if(opponent?.flight){s.enemy=opponent;if(s.phase!=='showdown'){enter('showdown',9);s.nextDuelShot=race.time+.8+(r.isRed?.45:0);}}}
  else if(s.phase==='showdown'){
    s.shots=0;
    // Alternate the landing robot each encounter, keeping the other airborne.
    const redLands=Math.floor(Math.max(0,race.time-3)/20)%2===0;
    if(!!r.isRed===redLands){s.landingD=race.player.d+random(95,125);s.landingLane=(r.isRed?1:-1)*random(2.6,3.4);enter('descend',2.2);}
    else enter('cruise',random(3,5));
  }
  s.timer+=dt;let t=Math.min(1,s.timer/s.duration),phase=s.phase;
  if(phase==='showdown'){
    // A readable encounter follows the pack briefly instead of disappearing behind it.
    const targetD=race.player.d+52+(r.isRed?6:0),targetLane=(r.isRed?1:-1)*(7.5+Math.sin(race.time*2)*1.2);
    s.d+=(targetD-s.d)*Math.min(1,dt*5);s.lane+=(targetLane-s.lane)*Math.min(1,dt*5);s.height+=(7+Math.sin(race.time*3+index)*1.2-s.height)*Math.min(1,dt*5);
    if(active&&race.time>=s.nextDuelShot&&opponent?.flight){fireRobotDuel({T,actors,attacker:r,target:opponent,race,scene,model:bottleModel});s.nextDuelShot=race.time+1.25;}
  }else if(phase==='cruise'){
    let desired=opponent?opponent.flight.d+(r.isRed?-18:22):race.player.d+95;desired=Math.max(race.player.d+60,Math.min(race.player.d+170,desired));
    s.d+=(desired-s.d)*Math.min(1,dt*1.5);s.lane=30*Math.sin(s.timer*.9+s.side*1.5);s.height=23+Math.sin(s.timer*1.8+index)*5;
    if(t===1&&active){if(opponent&&s.shots<3&&Math.random()<.75){s.enemy=opponent;s.aimLane=opponent.flight.lane;enter('aim',1.25);}else{s.landingD=opponent?Math.max(race.player.d+80,opponent.flight.d+random(-25,25)):race.player.d+random(125,175);s.landingLane=(Math.random()<.5?-1:1)*random(2.2,3.3);enter('descend',2.8);}}
  }else if(phase==='aim'){
    s.height+=(Math.max(15,s.enemy?.flight?.height??24)-s.height)*Math.min(1,dt*2);s.lane+=(s.aimLane-s.lane)*Math.min(1,dt*3);
    if(s.enemy?.flight){ring.position.copy(at(s.enemy.flight.d,s.enemy.flight.lane,s.enemy.flight.height+.2));}ring.visible=!!s.enemy;ring.scale.setScalar(.6+.2*Math.sin(race.time*15));
    if(t===1&&active){fireRobotDuel({T,actors,attacker:r,target:s.enemy,race,scene,model:bottleModel});s.shots++;enter('cruise',random(2,4));}
  }else if(phase==='descend'){
    s.d=T.MathUtils.lerp(s.fromD,s.landingD,smooth(t));s.lane=T.MathUtils.lerp(s.fromLane,s.landingLane,smooth(t));s.height=s.fromHeight*(1-t)**2;
    ring.position.copy(at(s.landingD,s.landingLane,.15));ring.visible=true;ring.scale.setScalar(.85+.2*Math.sin(race.time*12));
    if(t===1&&active){s.walkDirection=opponent?(opponent.flight.d>s.d?1:-1):(Math.random()<.5?-1:1);s.walkSpeed=random(4,8);enter('landed',random(4,8));let slope=frame(s.d).f.y,downhill=slope>0?-1:1;for(let j=0;j<3;j++)battle.spawn('empty',-2,s.d+downhill*(4+j*7),Math.max(-4,Math.min(4,s.lane+(j-1)*.8)),downhill*(22+j*6));battle.spawn('pickup',-2,s.d+14,-s.lane);race.say((r.isRed?'RED MARK II':'MARK II')+' 着地！');}
  }else if(phase==='landed'){
    s.d+=dt*s.walkDirection*s.walkSpeed;s.height=Math.abs(Math.sin(race.time*6+index))*.2;
    if(active&&(t===1||s.d<race.player.d-65))enter('ascend',2.2);
  }else if(phase==='ascend'){
    s.height=42*t*t;s.lane=s.fromLane+s.side*25*smooth(t);s.d=s.fromD+t*28;
    if(t===1&&active){s.side*=-1;s.shots=0;enter('cruise',random(4,8));}
  }
  place(actor,s.d,s.lane);actor.position.y+=s.height;
  let direction=(phase==='aim'||phase==='showdown')&&s.enemy?.flight?at(s.enemy.flight.d,s.enemy.flight.lane).sub(actor.position):frame(s.d).f.clone().multiplyScalar(phase==='landed'?s.walkDirection:1);
  actor.rotation.set(phase==='cruise'?.12:0,Math.atan2(direction.x,direction.z),phase==='cruise'?Math.cos(s.timer*.9+s.side*1.5)*-.28:phase==='ascend'?s.side*-.2:0);
  if(s.stunnedUntil>race.time){actor.rotation.z+=Math.sin(race.time*35)*.2;actor.position.y+=Math.sin(race.time*25)*1.1;}
  ring.material.color.setHex(r.isRed?0xff5877:0x67f3ff);ring.material.opacity=.6+.2*Math.sin(race.time*12);
  if(!r.exhaust){r.exhaust=new T.Mesh(new T.ConeGeometry(1.2,5,8),new T.MeshBasicMaterial({color:r.isRed?0xff5877:0x67f3ff,transparent:true,opacity:.65,depthWrite:false}));r.exhaust.rotation.z=Math.PI;actor.add(r.exhaust);}
  r.exhaust.visible=phase!=='landed';r.exhaust.scale.y=(phase==='ascend'?1.6:.8)+.25*Math.sin(race.time*36+index);
  const rig=actor.userData.rig,step=Math.sin(race.time*6+index*2),ground=phase==='landed';
  function pose(name,angle,axis='x'){let entry=rig[name];if(entry){entry.bone.quaternion.copy(entry.rest).multiply(new T.Quaternion().setFromAxisAngle(axis==='x'?new T.Vector3(1,0,0):new T.Vector3(0,0,1),angle));}}
  pose('Bone_015',ground?step*.38:-.35);pose('Bone_019',ground?-step*.38:.12);pose('Bone_014',ground?Math.max(0,-step)*.5:.55);pose('Bone_018',ground?Math.max(0,step)*.5:.25);
  // Keep the shoulders near their authored resting pose; aim forward, not into the chest.
  const aiming=phase==='aim'||phase==='showdown';
  pose('Bone_007',ground?-step*.20:aiming?.06:-.10,'z');
  pose('Bone_011',ground?step*.20:aiming?-.06:.10,'z');
  if(aiming)for(const name of ['Bone_007','Bone_011']){const entry=rig[name];if(entry)entry.bone.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.24));}
  if(active&&phase==='landed')for(const car of race.cars){let delta=((car.d-s.d+length/2)%length+length)%length-length/2;if(car.finish===null&&Math.abs(delta)<2.5&&Math.abs(car.l-s.lane)<1.65&&!car.cooldown){car.v=Math.min(car.v,23);car.cooldown=1.4;car.slowUntil=battle.time+.8;if(car.id){car.fallUntil=battle.time+1.2;battle.events.push({car:car.id,d:car.d,l:car.l,text:'うわー！',time:battle.time});}else race.say('ロボが歩いてくる！ 反対側へ！');}}
 }
}
