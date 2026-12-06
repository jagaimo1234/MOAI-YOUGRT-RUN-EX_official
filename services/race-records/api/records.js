import {put,list,get} from '@vercel/blob';
import {timingSafeEqual} from 'node:crypto';
const ORIGINS=new Set(['https://jagaimo1234.github.io','https://moai-cup-creator-room.vercel.app']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validate(body){
 if(body?.kind==='main-playtime'){
  const duration=value=>value===null||Number.isInteger(value)&&value>=0&&value<=body.timeMs;
  if(body.version!==1||!UUID.test(body.runId)||!Number.isInteger(body.sequence)||body.sequence<1||body.sequence>1000000||!Number.isInteger(body.timeMs)||body.timeMs<0||body.timeMs>86400000||!duration(body.normalClearMs)||!duration(body.uraClearMs)||!Number.isInteger(body.stage)||body.stage<0||body.stage>4||!Number.isInteger(body.startStage)||body.startStage<0||body.startStage>4||!['normal','ura'].includes(body.world)||!['mark1','mark2'].includes(body.character)||!['start','stage-select'].includes(body.entry)||!['playing','game-over','normal-clear','ura-clear','left','returned','restarted'].includes(body.status)||typeof body.test!=='boolean')return null;
  return {version:1,kind:'main-playtime',runId:body.runId.toLowerCase(),sequence:body.sequence,timeMs:body.timeMs,normalClearMs:body.normalClearMs,uraClearMs:body.uraClearMs,stage:body.stage,world:body.world,character:body.character,entry:body.entry,startStage:body.startStage,status:body.status,test:body.test,build:'ex-20261206-main-time1'};
 }
 if(!body||body.version!==1||!UUID.test(body.runId)||!Number.isInteger(body.racer)||body.racer<0||body.racer>8||!Number.isInteger(body.rank)||body.rank<1||body.rank>9||!Number.isInteger(body.timeMs)||body.timeMs<1000||body.timeMs>7200000||!['play','watch'].includes(body.mode)||body.course!=='story'||body.laps!==3||typeof body.test!=='boolean')return null;
 return {version:1,runId:body.runId.toLowerCase(),racer:body.racer,rank:body.rank,timeMs:body.timeMs,mode:body.mode,course:'story',laps:3,test:body.test,build:'ex-20261206-records1'};
}
export function authorized(request){const expected=Buffer.from(process.env.RECORDS_ADMIN_KEY||''),given=Buffer.from((request.headers.get('authorization')||'').replace(/^Bearer /,''));return expected.length>=32&&given.length===expected.length&&timingSafeEqual(given,expected);}
export function makeHandler(storage={put,list,get}){return async request=>{
 const origin=request.headers.get('origin'),headers={'Cache-Control':'no-store','Vary':'Origin'};
 if(origin&&ORIGINS.has(origin)){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';}
 const json=(data,status=200)=>Response.json(data,{status,headers});
 if(request.method==='OPTIONS')return new Response(null,{status:origin&&ORIGINS.has(origin)?204:403,headers});
 if(request.method==='POST'){
  if(!origin||!ORIGINS.has(origin))return json({error:'Origin not allowed'},403);
  if(Number(request.headers.get('content-length'))>4096)return json({error:'Too large'},413);
  let body;try{const text=await request.text();if(text.length>4096)return json({error:'Too large'},413);body=JSON.parse(text);}catch{return json({error:'Invalid JSON'},400)}
  const record=validate(body);if(!record)return json({error:'Invalid finish'},400);
  const pathname=record.kind==='main-playtime'?`${record.test?'tests/main-playtime':'main-playtime'}/${record.runId}/${String(1000000-record.sequence).padStart(7,'0')}.json`:`${record.test?'tests':'finishes'}/${record.runId}/${record.racer}.json`;
  try{await storage.put(pathname,JSON.stringify({...record,receivedAt:new Date().toISOString()}),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});return json({ok:true},201)}catch(error){try{const existing=await storage.get(pathname,{access:'private',useCache:false});if(existing?.statusCode===200){await new Response(existing.stream).text();return json({ok:true,duplicate:true});}}catch{}console.error('Finish storage failed',error?.name);return json({error:'Please retry'},503)}
 }
 if(request.method==='GET'){
  if(!authorized(request))return json({error:'管理キーを入力してください'},401);
  try{const url=new URL(request.url),cursor=url.searchParams.get('cursor')||undefined,isMain=url.searchParams.get('dataset')==='main',prefix=isMain?(url.searchParams.get('test')==='1'?'tests/main-playtime/':'main-playtime/'):(url.searchParams.get('test')==='1'?'tests/':'finishes/');const page=await storage.list({prefix,limit:100,cursor});const records=[];for(let i=0;i<page.blobs.length;i+=10){const batch=await Promise.all(page.blobs.slice(i,i+10).map(async b=>{const result=await storage.get(b.pathname,{access:'private',useCache:false});if(!result||result.statusCode!==200)throw Error('Missing stored finish');return JSON.parse(await new Response(result.stream).text())}));records.push(...batch)}return json({records,cursor:page.hasMore?page.cursor:null});}catch(error){console.error('Finish read failed',error?.name);return json({error:'記録を読み込めませんでした。再度お試しください'},503)}
 }
 return json({error:'Method not allowed'},405);
};}
export default {fetch:makeHandler()};
