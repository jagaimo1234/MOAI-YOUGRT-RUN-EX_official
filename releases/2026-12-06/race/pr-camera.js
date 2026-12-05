// Private local filming tools, activated only with ?pr=1.
export function setupPRCamera({getPose,applyPose}){
 const point=([x,y,z])=>({x:x-201.25,y,z:z-201.25});
 const builtins=[
 ['部屋全景・斜め上',[465,310,510],[190,78,200]],
 ['デスク・観客席',[255,112,320],[160,80,285]],
 ['3Dプリンター前',[190,104,398],[150,84,370]],
 ['ペン立ての並木道',[150,84,236],[150,81,295]],
 ['在庫棚・天空コーナー',[225,214,100],[130,184,22]],
 ['ベッド脇・作者を眺める',[275,96,190],[320,58,65]],
 ['床のコーナー・低い視点',[300,18,215],[280,7,245]],
 ].map(([name,position,target],i)=>({id:'preset-'+i,name,position:point(position),target:point(target),fov:48}));
 const key='moai-ex-pr-cameras-v1';let saved=[];try{saved=JSON.parse(localStorage.getItem(key)||'[]').filter(valid);}catch{}
 function valid(p){return p&&typeof p.name==='string'&&p.position&&p.target&&['x','y','z'].every(k=>Number.isFinite(p.position[k])&&Number.isFinite(p.target[k]))&&Number.isFinite(p.fov)&&p.fov>=20&&p.fov<=100;}
 const panel=document.createElement('section');panel.id='prCameraPanel';panel.setAttribute('aria-label','PR固定カメラ');
 const title=document.createElement('strong');title.textContent='PR撮影用 · 固定カメラ';
 const select=document.createElement('select');select.setAttribute('aria-label','撮影アングル');
 const status=document.createElement('small');status.setAttribute('role','status');status.textContent='構図を調整して保存できます。保存先はこのブラウザーです。';
 function persist(){try{localStorage.setItem(key,JSON.stringify(saved));return true;}catch{status.textContent='保存できません。書き出しで構図を残してください。';return false;}}
 function options(id=''){select.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='撮影アングルを選ぶ';select.append(first);for(const p of [...builtins,...saved]){const option=document.createElement('option');option.value=p.id;option.textContent=(p.id.startsWith('saved-')?'★ ':'')+p.name;select.append(option);}select.value=id;}
 select.onchange=()=>{const p=[...builtins,...saved].find(p=>p.id===select.value);if(p){applyPose(p);status.textContent=p.name+' · 固定中。ドラッグで構図を調整できます。';}};
 function button(text,click){const b=document.createElement('button');b.textContent=text;b.onclick=click;return b;}
 const save=button('今の構図を保存',()=>{const name=prompt('このアングルの名前','お気に入りの構図');if(!name?.trim())return;const pose=getPose();saved.push({...pose,id:'saved-'+Date.now(),name:name.trim().slice(0,60)});persist();options(saved.at(-1).id);status.textContent='保存しました。再読み込み後も選べます。';});
 const remove=button('保存構図を削除',()=>{if(!select.value.startsWith('saved-')){status.textContent='削除する保存構図（★）を選んでください。';return;}saved=saved.filter(p=>p.id!==select.value);persist();options();});
 const clean=button('UIを隠す',()=>document.body.classList.add('pr-clean'));
 const restore=button('撮影UIに戻る',()=>document.body.classList.remove('pr-clean'));restore.id='prCameraRestore';restore.title='Escまたはここをタップで撮影UIへ戻る';document.body.append(restore);
 addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('pr-clean');});
 const exportButton=button('構図を書き出す',()=>{const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));link.href=url;link.download='moai-pr-cameras.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 const file=document.createElement('input');file.type='file';file.accept='.json';file.hidden=true;file.onchange=async()=>{try{const data=JSON.parse(await file.files[0].text());if(!Array.isArray(data)||data.length>100||!data.every(valid))throw Error();saved.push(...data.map((p,i)=>({...p,id:'saved-'+Date.now()+'-'+i,name:p.name.slice(0,60)})));persist();options();status.textContent='構図を読み込みました。';}catch{status.textContent='構図ファイルを読み込めませんでした。';}file.value='';};
 panel.append(title,select,save,remove,clean,exportButton,button('構図を読み込む',()=>file.click()),file,status);document.body.append(panel);options();
 const style=document.createElement('style');style.textContent='#prCameraPanel{position:fixed;bottom:12px;left:12px;right:12px;max-width:760px;margin:auto;z-index:80;display:flex;align-items:center;flex-wrap:wrap;gap:6px;background:#171a2aee;color:white;border:1px solid #8fffe0;border-radius:10px;padding:10px;font:12px sans-serif}#prCameraPanel strong,#prCameraPanel small{width:100%}#prCameraPanel select{max-width:100%;background:#29263e;color:white;padding:9px;border-radius:5px}#prCameraPanel button{width:auto;min-height:36px;padding:7px 10px;font:12px sans-serif}#prCameraPanel small{color:#bbb}#prCameraRestore{display:none;position:fixed;top:8px;right:8px;z-index:100;min-height:36px;font-size:11px;background:#1118;opacity:.22}.pr-clean #game>:not(#view):not(#vignette):not(#crt){visibility:hidden!important}.pr-clean #prCameraPanel{display:none}.pr-clean #prCameraRestore{display:block;animation:pr-restore-fade 2s forwards}@keyframes pr-restore-fade{0%,55%{opacity:.7}100%{opacity:0}}.pr-clean #prCameraRestore:hover{animation:none;opacity:1}';document.head.append(style);
}
