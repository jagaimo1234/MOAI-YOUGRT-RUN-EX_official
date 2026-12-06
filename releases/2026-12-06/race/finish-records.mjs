const ENDPOINT='https://yogurt-ex-race-records.vercel.app/api/records';
const STORAGE_KEY='yogurt-ex-finish-outbox-v1';
export function createFinishCollector(race,{onFinish,getMode=()=> 'play',uuid=()=>crypto.randomUUID()}){
 let runId=null,mode='play',seen=new Set();const originalStart=race.start,originalStep=race.step;
 race.start=function(...args){const result=originalStart.apply(this,args);runId=uuid();mode=getMode();seen=new Set();return result;};
 race.step=function(...args){const result=originalStep.apply(this,args);if(!runId)return result;for(const car of this.cars){if(car.finish===null||!Number.isFinite(car.finish)||seen.has(car.id))continue;seen.add(car.id);const rank=1+this.cars.filter(c=>c.id!==car.id&&c.finish!==null&&(c.finish<car.finish||c.finish===car.finish&&c.id<car.id)).length;onFinish({version:1,runId,racer:car.id,timeMs:Math.round(car.finish*1000),rank,mode,course:'story',laps:3,test:false});}return result;};
 return ()=>{race.start=originalStart;race.step=originalStep;};
}
export function createFinishOutbox({storage,fetcher=fetch,endpoint=ENDPOINT,schedule=setTimeout,cancel=clearTimeout}){
 let pending=[];try{const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'[]');if(Array.isArray(saved))pending=saved.filter(r=>r&&typeof r.runId==='string'&&Number.isInteger(r.racer)&&Number.isInteger(r.timeMs)).slice(-200);}catch{}
 let timer=null,sending=false,retry=1000;
 const save=()=>{try{storage?.setItem(STORAGE_KEY,JSON.stringify(pending));}catch{}};
 function later(delay){if(timer!==null)return;timer=schedule(()=>{timer=null;void flush();},delay);}
 async function flush(){if(sending||!pending.length)return;if(timer!==null){cancel(timer);timer=null;}sending=true;try{while(pending.length){const item=pending[0];let response;try{response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item),keepalive:true,signal:AbortSignal.timeout(12000)});}catch{break;}if(!response.ok&&response.status!==400&&response.status!==413)break;pending.shift();save();retry=1000;}}finally{sending=false;if(pending.length){later(retry);retry=Math.min(60000,retry*2);}}}
 function add(record){if(pending.some(r=>r.runId===record.runId&&r.racer===record.racer))return;pending.push(record);if(pending.length>200)pending.shift();save();later(250);}
 if(pending.length)later(1000);
 return {add,flush,get pending(){return pending.length}};
}
export function installFinishRecorder(race,{isSpectating=()=>false,enabled=true}={}){
 if(!enabled||!['jagaimo1234.github.io','moai-cup-creator-room.vercel.app'].includes(location.hostname))return;
 let storage;try{storage=localStorage;}catch{}
 const outbox=createFinishOutbox({storage});
 createFinishCollector(race,{onFinish:record=>outbox.add(record),getMode:()=>isSpectating()?'watch':'play'});
 addEventListener('online',()=>void outbox.flush());addEventListener('pagehide',()=>void outbox.flush());
}
