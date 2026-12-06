(function(root){
 'use strict';
 const ENDPOINT='https://yogurt-ex-race-records.vercel.app/api/records',KEY='yogurt-ex-main-playtime-outbox-v1';
 function createClock({read,emit,uuid=()=>crypto.randomUUID(),now=()=>performance.now()}){
  let run=null,last=null,previousActive=false,sequence=0,lastReport=0,visible=true;
  function tick(time=now(),shown=visible){visible=shown;if(!run)return;const data=read();if(last!==null&&previousActive)run.timeMs+=Math.min(1000,Math.max(0,time-last));last=time;previousActive=visible&&data.state==='PLAY';if(run.timeMs-lastReport>=30000)report('playing');}
  function report(status){if(!run)return;const data=read();lastReport=run.timeMs;emit({version:1,kind:'main-playtime',runId:run.runId,sequence:++sequence,timeMs:Math.round(run.timeMs),normalClearMs:run.normalClearMs,uraClearMs:run.uraClearMs,stage:data.stageIndex,world:data.isUraMode?'ura':'normal',character:data.selectedChar==='mark1'?'mark1':'mark2',entry:run.entry,startStage:run.startStage,status, test:false});}
  function start({entry='start',startStage=0}={},time=now()){if(run)end('restarted',time);run={runId:uuid(),timeMs:0,normalClearMs:null,uraClearMs:null,entry,startStage};sequence=0;lastReport=0;last=time;previousActive=visible&&read().state==='PLAY';report('playing');}
  function checkpoint(status='playing',time=now(),shown=visible){tick(time,shown);report(status);}
  function clear(world,time=now()){tick(time);if(!run)return;previousActive=false;const field=world==='ura'?'uraClearMs':'normalClearMs';if(run[field]===null)run[field]=Math.round(run.timeMs);report(world==='ura'?'ura-clear':'normal-clear');}
  function end(status='returned',time=now()){tick(time);if(!run)return;report(run.uraClearMs!==null?'ura-clear':status);run=null;last=null;previousActive=false;}
  return {start,tick,checkpoint,clear,end,get activeMs(){return run?.timeMs??0}};
 }
 function createOutbox({storage,fetcher=fetch,schedule=setTimeout,cancel=clearTimeout}){
  let pending=[];try{const data=JSON.parse(storage?.getItem(KEY)||'[]');if(Array.isArray(data))pending=data.filter(r=>r?.kind==='main-playtime'&&typeof r.runId==='string'&&Number.isInteger(r.sequence)).slice(-100);}catch{}
  let timer=null,sending=false,retry=1000;const save=()=>{try{storage?.setItem(KEY,JSON.stringify(pending));}catch{}};
  function later(ms){if(timer!==null)return;timer=schedule(()=>{timer=null;void flush()},ms);}
  function add(item){const index=pending.findIndex(r=>r.runId===item.runId);if(index<0)pending.push(item);else if(pending[index].sequence<item.sequence)pending[index]=item;if(pending.length>100)pending.shift();save();later(250);}
  async function flush(){if(sending||!pending.length)return;if(timer!==null){cancel(timer);timer=null} sending=true;try{while(pending.length){const item=pending[0];let response;try{response=await fetcher(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item),keepalive:true,signal:AbortSignal.timeout(12000)})}catch{break}if(!response.ok&&![400,413].includes(response.status))break;const index=pending.findIndex(r=>r.runId===item.runId&&r.sequence===item.sequence);if(index>=0)pending.splice(index,1);save();retry=1000;}}finally{sending=false;if(pending.length){later(retry);retry=Math.min(60000,retry*2)}}}
  if(pending.length)later(1000);return {add,flush,get pending(){return pending.length}};
 }
 function install({read,enabled=true}){
  const noop={start(){},tick(){},checkpoint(){},clear(){},end(){}};
  if(!enabled||location.hostname!=='jagaimo1234.github.io')return noop;
  let storage;try{storage=localStorage}catch{}const outbox=createOutbox({storage}),clock=createClock({read,emit:r=>outbox.add(r)});let focused=document.hasFocus();
  const shown=()=>!document.hidden&&focused;
  addEventListener('blur',()=>{focused=false;clock.checkpoint('playing',performance.now(),false)});
  addEventListener('focus',()=>{focused=true;clock.tick(performance.now(),shown())});
  document.addEventListener('visibilitychange',()=>{clock.checkpoint(document.hidden?'left':'playing',performance.now(),shown());void outbox.flush()});
  addEventListener('pagehide',()=>{clock.checkpoint('left',performance.now(),false);void outbox.flush()});
  addEventListener('pageshow',()=>{focused=document.hasFocus();clock.tick(performance.now(),shown())});
  addEventListener('online',()=>void outbox.flush());
  return {start:options=>clock.start(options),tick:time=>clock.tick(time,shown()),checkpoint:status=>clock.checkpoint(status),clear:world=>clock.clear(world),end:status=>clock.end(status)};
 }
 const api={createClock,createOutbox,install};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.YogurtMainPlaytime=api;
})(typeof window!=='undefined'?window:globalThis);
