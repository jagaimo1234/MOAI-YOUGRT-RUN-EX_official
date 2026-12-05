import * as T from './vendor/three.module.js';import {storyCoursePoints} from './story-route.mjs';import fs from 'node:fs';
const before=JSON.parse(fs.readFileSync(new URL('./story-route-before-clearance.json',import.meta.url)));
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true,'centripetal');
const route=curve(storyCoursePoints),original=curve(before),up=new T.Vector3(0,1,0);
const layout=JSON.parse(fs.readFileSync(new URL('./furniture-layout.json',import.meta.url)));
const boxes=[
 ['bed body',[190,0,10],[390,45,110]],
 ['bed blanket',[206,45,11.5],[334,47.25,108.5]],
 ['bed pillow',[196,45,16],[224,48,104]],
 ['desk front',[0,69,340],[120,72.4,400]],
 ['desk printer',[120,69,340],[180,72.4,400]],
 ['desk side',[120,69,220],[180,72.4,340]],
 ['monitor base',[38.5,72,386],[81.5,75,394]],
 ['monitor pole',[58,75,388],[62,104,392]],
 ['monitor screen',[27,84,388.5],[93,124,392.5]],
 ['shelf roof',[85,177,-2.5],[175,180,42.5]],
 ['floor dancing moai',[281,0,197],[329,46,243]],
 ];
let hits=new Map();
const bytes=fs.readFileSync(new URL('./assets/characters/karaoke-moai.glb',import.meta.url));const jsonLength=bytes.readUInt32LE(12),model=JSON.parse(bytes.subarray(20,20+jsonLength)),binary=bytes.subarray(28+jsonLength),accessor=model.accessors[model.meshes[0].primitives[0].attributes.POSITION],view=model.bufferViews[accessor.bufferView],offset=(view.byteOffset||0)+(accessor.byteOffset||0),stride=view.byteStride||12;
const dancers=[['desk dancer',152,73,346,1.2],['shelf dancer',154,184,18,Math.PI]].map(([name,x,y,z,angle])=>{let vertices=[];for(let i=0;i<accessor.count;i+=4){const px=binary.readFloatLE(offset+i*stride)*40/1.7,py=binary.readFloatLE(offset+i*stride+4)*40/1.7,pz=binary.readFloatLE(offset+i*stride+8)*40/1.7;vertices.push([x+Math.cos(angle)*px+Math.sin(angle)*pz,y+py,z-Math.sin(angle)*px+Math.cos(angle)*pz]);}return {name,x,y,z,vertices};});
const sofa=layout['sofa-290-180'];
for(let i=0;i<8000;i++){
 const t=i/8000,p=route.getPointAt(t),right=new T.Vector3().crossVectors(route.getTangentAt(t),up).normalize();
 for(const dancer of dancers){if(Math.abs(p.x-dancer.x)>38||Math.abs(p.z-dancer.z)>38||p.y+5<dancer.y||p.y>dancer.y+40)continue;if(dancer.vertices.some(([x,y,z])=>y>=p.y-.5&&y<=p.y+5.5&&Math.hypot(x-p.x,z-p.z)<7.4)){if(!hits.has(dancer.name))hits.set(dancer.name,[]);if(hits.get(dancer.name).length<3)hits.get(dancer.name).push(p.toArray());}}
 for(const side of [-6.6,-3,0,3,6.6]){const sample=p.clone().addScaledVector(right,side);
 if(sofa){const dx=sample.x-(sofa.x+201.25),dz=sample.z-(sofa.z+201.25),a=sofa.r*Math.PI/180;const x=Math.cos(a)*dx-Math.sin(a)*dz,z=Math.sin(a)*dx+Math.cos(a)*dz;if(Math.abs(x)<=35&&Math.abs(z)<=42.5&&sample.y<sofa.y+95&&sample.y+4.5>sofa.y){if(!hits.has('saved sofa'))hits.set('saved sofa',[]);if(hits.get('saved sofa').length<3)hits.get('saved sofa').push(sample.toArray());}}
 for(const [name,min,max] of boxes){if(sample.y>max[1]+.15||sample.y+4.5<min[1])continue;if(sample.x>=min[0]&&sample.x<=max[0]&&sample.z>=min[2]&&sample.z<=max[2]){if(!hits.has(name))hits.set(name,[]);if(hits.get(name).length<3)hits.get(name).push(sample.toArray().map(n=>+n.toFixed(2)));}}
 }
}
let minRadius=Infinity;
for(let i=1;i<8000;i++){const p=route.getPointAt(i/8000),a=p.clone().sub(route.getPointAt((i-1)/8000)),b=route.getPointAt((i+1)/8000).sub(p);const angle=Math.abs(Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z));if(angle>1e-6)minRadius=Math.min(minRadius,Math.hypot(a.x,a.z)/angle);}
if(minRadius<7)hits.set('folded road edge',[minRadius]);
console.log('Minimum bend radius:',minRadius.toFixed(2),'road/curb half-width: 6.6');
console.log(JSON.stringify({beforeLength:original.getLength(),afterLength:route.getLength(),changePercent:(route.getLength()/original.getLength()-1)*100,hits:Object.fromEntries(hits)},null,2));
if(hits.size)process.exitCode=1;
