import * as T from './vendor/three.module.js';import {storyCoursePoints} from './story-route.mjs';
const curve=new T.CatmullRomCurve3(storyCoursePoints.map(p=>new T.Vector3(...p)),true,'centripetal'),road=[],up=new T.Vector3(0,1,0);
for(let i=0;i<9000;i++){const t=i/9000,p=curve.getPointAt(t);if(p.y<70||p.y>95||p.z<240||p.z>335||p.x<115||p.x>190)continue;const right=new T.Vector3().crossVectors(curve.getTangentAt(t),up).normalize();for(const side of [-6.8,-3,0,3,6.8]){const v=p.clone().addScaledVector(right,side);road.push([v.x,v.z]);}}
let out=[];
for(const side of [-1,1]){
 let layers=[];
 for(const z of [260,277,294,311]){let candidates=[];for(let offset=0;offset<=9;offset++)for(let dz=-23;dz<=12;dz++){const x=150+side*(14+offset),zz=z+dz;if(road.some(([px,pz])=>Math.abs(px-x)<6.3&&Math.abs(pz-zz)<6.8))continue;candidates.push({x,z:zz,cost:offset*offset+dz*dz});}layers.push(candidates);}
 for(let i=0;i<4;i++)for(const c of layers[i]){c.total=c.cost;c.previous=null;if(i){c.total=Infinity;for(const p of layers[i-1])if(c.z-p.z>=13.5&&p.total+c.cost<c.total){c.total=p.total+c.cost;c.previous=p;}}}
 let end=layers[3].sort((a,b)=>a.total-b.total)[0];if(!end||!Number.isFinite(end.total))throw Error('No row '+side);let row=[];for(let i=3;i>=0;i--){row.unshift({x:end.x,z:end.z,side});end=end.previous;}out.push(...row);
}
console.log(JSON.stringify(out,null,2));
