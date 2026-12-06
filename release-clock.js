(function(root){
  'use strict';
  const RELEASE_AT=0; // Released immediately at the owner's request.
  function serverTime(headers){
    const date=Date.parse(headers.get('date')||'');
    if(!Number.isFinite(date))throw new Error('Server time unavailable');
    const age=Number(headers.get('age')||0);
    return date+(Number.isFinite(age)&&age>=0?age*1000:0);
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={RELEASE_AT,serverTime,isReleased:time=>time>=RELEASE_AT};return;}
  const script=document.currentScript;
  const base=new URL('.',script.src);
  const target=new URL('releases/2026-12-06/',base);
  const localPreview=['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('preview');
  let checking;
  function check(){
    if(RELEASE_AT===0||localPreview)return Promise.resolve(true);
    if(!checking)checking=(async()=>{
      try{
        const nonce=crypto.getRandomValues(new Uint32Array(1))[0];
        const url=new URL('release-clock.txt?check='+nonce,base);
        const response=await fetch(url,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw Error('Clock request failed');
        return serverTime(response.headers)>=RELEASE_AT;
      }catch{return false;}finally{checking=null;}
    })();
    return checking;
  }
  root.EXReleaseClock={
    async whenReleased(callback){
      if(await check())return callback();
      location.replace(base.href);
    },
    check,
    releaseAt:RELEASE_AT
  };
  if(script.hasAttribute('data-release-target')){
    const enter=()=>{target.search=location.search;target.hash=location.hash;location.replace(target.href);};
    const trySwitch=async()=>{if(await check())enter();};
    trySwitch();
    // Keep an already-open title page ready without interrupting an active game.
    const interval=setInterval(async()=>{
      if(!(await check()))return;
      clearInterval(interval);
      const start=document.getElementById('start');
      if(start&&getComputedStyle(start).display==='none'){
        const button=document.createElement('button');
        button.textContent='アップデート公開！ 新しいゲームへ';
        button.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;background:#ffdf36;color:#14111e;padding:12px;border-radius:8px;border:2px solid #fff;font-weight:bold';
        button.onclick=enter;document.body.append(button);
      }else enter();
    },15000);
    addEventListener('pageshow',trySwitch);
  }
})(typeof window!=='undefined'?window:globalThis);
