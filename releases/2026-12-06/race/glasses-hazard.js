export function animateGlassesStand({T,hazard,race,battle,dt,frame,at}){
 if(!hazard||!['racing','finished'].includes(race.state))return;
 const {g}=hazard;let s=hazard.motion;
 if(!s)s=hazard.motion={phase:'walk',time:0,duration:5,d:hazard.d-22,direction:1,lane:-14};
 s.time+=dt;const beat=Math.sin(s.time*6),t=Math.min(1,s.time/s.duration);
 const pose=(name,x=0,z=0)=>{let entry=g.userData.rig[name];if(entry)entry.bone.quaternion.copy(entry.rest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),x)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),z));};
 if(s.phase==='walk'){s.d+=dt*5*s.direction;if(Math.abs(s.d-hazard.d)>32)s.direction*=-1;s.lane+=(-14-s.lane)*Math.min(1,dt*3);}
 else s.lane+=((s.phase==='recover'?-14:-8.5)-s.lane)*Math.min(1,dt*2.5);
 const swing=s.phase==='swing'?Math.sin(t*Math.PI):0,windup=s.phase==='windup'?Math.sin(t*Math.PI/2):0;
 pose('Bone_006',s.phase==='walk'?beat*.21:0);pose('Bone_011',s.phase==='walk'?-beat*.21:0);pose('Bone_005',s.phase==='walk'?Math.max(0,-beat)*.25:0);pose('Bone_010',s.phase==='walk'?Math.max(0,beat)*.25:0);
 pose('Bone_028',-.20*windup+.5*swing,.16*windup-.36*swing);pose('Bone_027',.15*swing);pose('Bone_024',0,.10*Math.sin(s.time*5)*swing);
 pose('Bone_023',s.phase==='walk'?-beat*.12:0);pose('Bone_014',0,swing*.06);
 g.position.copy(at(s.d,s.lane,-2));if(s.phase==='walk')g.position.y+=Math.abs(beat)*.3;
 let f=frame(s.d).f;g.rotation.y=Math.atan2(f.x,f.z);g.updateMatrixWorld(true);
 if(s.phase==='windup'&&Math.abs(race.player.d-s.d)<65)race.say('メガネを振りかぶっている！ 反対側へ！');
 if(s.phase==='swing'&&race.state==='racing'){
  const contacts=[];
  for(const {mesh,indices} of hazard.glasses){mesh.skeleton?.update();for(const index of indices){let point=mesh.getVertexPosition(index,new T.Vector3());contacts.push(mesh.localToWorld(point));}}
  for(const car of race.cars){if(car.finish!==null||car.cooldown>0)continue;const point=at(car.d,car.l,2);if(contacts.some(p=>Math.abs(p.y-point.y)<2.8&&Math.hypot(p.x-point.x,p.z-point.z)<1.6)){car.v=Math.min(car.v,24);car.cooldown=1.5;car.slowUntil=(battle?.time??race.time)+.9;if(car.id&&battle){car.fallUntil=battle.time+1;battle.events.push({car:car.id,d:car.d,l:car.l,text:'うわー！',time:battle.time});}else race.say('メガネに接触！');}}
 }
 if(t===1){const next={walk:['windup',1.6],windup:['swing',1.5],swing:['recover',1.8],recover:['walk',5+Math.random()*4]}[s.phase];s.phase=next[0];s.duration=next[1];s.time=0;}
}

export function collectGlassesVertices(g){
 const glasses=[];g.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const joints=mesh.geometry.getAttribute('skinIndex'),weights=mesh.geometry.getAttribute('skinWeight'),indices=[];
 for(let i=0;i<joints.count;i++){let dominant=0;for(let k=1;k<4;k++)if(weights.array[i*4+k]>weights.array[i*4+dominant])dominant=k;const bone=mesh.skeleton.bones[joints.array[i*4+dominant]];if(bone?.name==='Bone_024')indices.push(i);}
 if(indices.length)glasses.push({mesh,indices:indices.filter((_,i)=>i%Math.max(1,Math.floor(indices.length/64))===0)});
 });return glasses;
}
