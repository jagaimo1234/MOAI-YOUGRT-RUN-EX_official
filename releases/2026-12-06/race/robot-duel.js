// Gray and red target each other. Racers are caught in occasional ricochets.
export function fireRobotDuel({T,actors,attacker,target,race,scene,model}){
 if(!target?.flight)return false;
 const from=attacker.actor.position.clone().add(new T.Vector3(0,5,0));
 const to=target.actor.position.clone().add(new T.Vector3(0,5,0));
 let mesh=null;if(scene&&model){mesh=model.clone(true);mesh.scale.multiplyScalar(1.35);mesh.position.copy(from);const streak=new T.Mesh(new T.ConeGeometry(.22,3.5,5),new T.MeshBasicMaterial({color:attacker.isRed?0xff6d71:0x78edff,transparent:true,opacity:.8,depthWrite:false}));streak.rotation.x=Math.PI/2;streak.position.z=-1.5;streak.userData.duelStreak=true;mesh.add(streak);scene.add(mesh);}
 (actors.duelShots??=[]).push({from,to,target,age:0,duration:.7,mesh});
 return true;
}
export function tickRobotDuels({T,actors,race,battle,scene}){
 const reset=actors.duelTime===undefined||race.time<actors.duelTime||actors.some(r=>!r.flight);
 if(reset){for(const shot of actors.duelShots??[])if(shot.mesh){scene?.remove(shot.mesh);shot.mesh.traverse(o=>{if(o.userData.duelStreak){o.geometry.dispose();o.material.dispose();}});}for(const flash of actors.duelFlashes??[]){scene?.remove(flash.mesh);flash.mesh.geometry.dispose();flash.mesh.material.dispose();}actors.duelFlashes=[];actors.duelShots=[];actors.duelSequence=0;}
 const dt=race.state==='racing'?Math.max(0,Math.min(.05,race.time-(actors.duelTime??race.time))):0;actors.duelTime=race.time;
 for(const shot of actors.duelShots){shot.age+=dt;const t=Math.min(1,shot.age/shot.duration);
   if(shot.mesh){shot.to.copy(shot.target.actor.position);shot.to.y+=5;shot.mesh.position.lerpVectors(shot.from,shot.to,t);shot.mesh.position.y+=Math.sin(t*Math.PI)*2;shot.mesh.rotation.x+=dt*13;}
   if(t===1){const target=shot.target.flight;if(target){target.stunnedUntil=race.time+.65;target.duelHits=(target.duelHits??0)+1;
     if(scene&&T){const mesh=new T.Mesh(new T.IcosahedronGeometry(1.4,0),new T.MeshBasicMaterial({color:0xffe699,transparent:true,opacity:.8,depthWrite:false}));mesh.position.copy(shot.to);scene.add(mesh);(actors.duelFlashes??=[]).push({mesh,age:0});}
     // Only some exchanges spill onto the road, leaving clear lanes to escape.
     if(++actors.duelSequence%4===0&&Math.abs(target.lane)<14){battle.spawn('air',-2,target.d+12,Math.max(-3.6,Math.min(3.6,target.lane)),-30);race.say('ロボ同士の撃ち合い！ 流れ弾に注意！');}}
     if(shot.mesh){scene?.remove(shot.mesh);shot.mesh.traverse(o=>{if(o.userData.duelStreak){o.geometry.dispose();o.material.dispose();}});}
   }
 }
 actors.duelShots=actors.duelShots.filter(s=>s.age<s.duration);
 for(const flash of actors.duelFlashes??[]){flash.age+=dt;flash.mesh.scale.setScalar(1+flash.age*10);flash.mesh.material.opacity=Math.max(0,.8*(1-flash.age/.3));if(flash.age>=.3){scene?.remove(flash.mesh);flash.mesh.geometry.dispose();flash.mesh.material.dispose();}}
 actors.duelFlashes=(actors.duelFlashes??[]).filter(f=>f.age<.3);
}
