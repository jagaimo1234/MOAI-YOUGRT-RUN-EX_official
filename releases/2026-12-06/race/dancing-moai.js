// Procedural dance uses the model's own bones; every instance has a separate skeleton.
export function animateDancingMoai(T,dancers,time){
 const xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1);
 for(const [i,dancer] of dancers.entries()){
   const {g,base,angle,height}=dancer,rig=g.userData.rig;
   const beat=time*132/60*Math.PI*2+i*.8,step=Math.sin(beat),sway=Math.sin(beat*.5);
   const phrase=Math.floor(time*132/60/8+i)%3;
   const pose=(name,x=0,z=0)=>{const entry=rig[name];if(entry)entry.bone.quaternion.copy(entry.rest).multiply(new T.Quaternion().setFromAxisAngle(xAxis,x)).multiply(new T.Quaternion().setFromAxisAngle(zAxis,z));};
   // Spine/head nod, opposing shoulder swings, and small alternating steps.
   pose('Bone_003',.025*Math.sin(beat),sway*.09);
   pose('Bone_016',.10*Math.sin(beat+.3),-sway*.055);
   pose('Bone_021',phrase===1?-.25:.12*Math.sin(beat),-.22-(phrase===2?.28:.12)*(.5+.5*sway));
   pose('Bone_026',phrase===1?-.25:-.12*Math.sin(beat),.22+(phrase===2?.28:.12)*(.5-.5*sway));
   pose('Bone_020',.15+.12*Math.sin(beat+.5));pose('Bone_025',.15-.12*Math.sin(beat+.5));
   const stride=dancer.planted?.055:.20;pose('Bone_008',step*stride);pose('Bone_013',-step*stride);
   pose('Bone_007',Math.max(0,-step)*(dancer.planted?.06:.22));pose('Bone_012',Math.max(0,step)*(dancer.planted?.06:.22));
   g.position.copy(base);g.position.y+=Math.abs(step)*(dancer.planted?.15:.45)*height/40;g.position.x+=sway*(dancer.planted?.2:.7);
   g.rotation.y=angle+sway*(phrase===2?.17:.07);
 }
}
