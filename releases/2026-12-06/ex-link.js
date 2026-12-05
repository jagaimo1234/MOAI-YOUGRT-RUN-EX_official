/* Local prototype only. This file is not deployed to the released game. */
(function () {
  'use strict';
  function validResult(data) {
    return !!data && data.type === 'yogurt-run-ex:special-race-result' && data.version === 1 &&
      data.mode === 'yogurt-ex' && Number.isInteger(data.rank) && data.rank >= 1 && data.rank <= 9 &&
      typeof data.win === 'boolean' && data.win === (data.rank === 1) &&
      Number.isFinite(data.time) && data.time >= 0;
  }
  if (typeof module !== 'undefined') module.exports = {validResult};
  if (typeof document === 'undefined') return;
  const style = document.createElement('style');
  style.textContent = `#ex-link{position:fixed;inset:0;z-index:10000;background:#11101ceF;color:#fff;font-family:monospace;display:flex;align-items:center;justify-content:center;padding:16px}#ex-link[hidden]{display:none}#ex-link .talk{border:3px solid #eee;border-radius:8px;background:#19182b;padding:24px;width:min(540px,100%);box-shadow:0 0 0 5px #080811}#ex-link h2{font-size:17px;color:#ffe45c}#ex-link p{line-height:1.9;font-size:17px;white-space:pre-line}#ex-link button{font:700 16px monospace;padding:13px 18px;margin:6px;border:2px solid #fff;background:#302a4b;color:#fff;border-radius:6px;touch-action:manipulation}#ex-link button:focus-visible{outline:3px solid #ffe45c}#ex-link .choices{display:flex;flex-wrap:wrap;gap:10px}#ex-link .race-wrap{position:absolute;inset:0;background:#111}#ex-link iframe{border:0;width:100%;height:100%;display:block}#ex-race-bar{position:absolute;bottom:0;left:0;right:0;background:#141122ef;padding:3px;text-align:center;font:12px monospace}#ex-race-bar button{padding:8px;font-size:12px}#ex-race-loading{position:absolute;top:40%;left:10%;right:10%;text-align:center;pointer-events:none;background:#171526;padding:16px}#ex-dev-launch{position:fixed;bottom:6px;left:6px;z-index:9000;font:11px monospace;background:#31294b;color:#fff;padding:8px;border:1px dashed #ffe45c}`;
  document.head.append(style);
  const dialogueStyle = document.createElement('link');
  dialogueStyle.rel = 'stylesheet'; dialogueStyle.href = './dialogue.css';
  document.head.append(dialogueStyle);
  const panel = document.createElement('section');
  panel.id = 'ex-link'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '作者との会話と特別レース');
  document.body.append(panel);
  const dialogueMusic=new Audio('./after-the-battle-8bit.wav');
  dialogueMusic.id='ex-dialogue-audio';dialogueMusic.hidden=true;document.body.append(dialogueMusic);dialogueMusic.loop=true;dialogueMusic.preload='auto';dialogueMusic.volume=.28;
  let musicWanted=true,musicScene=false;
  const versusAudio=new Audio('./versus-cue-8bit.wav');versusAudio.id='ex-versus-audio';versusAudio.hidden=true;versusAudio.preload='auto';versusAudio.volume=.35;document.body.append(versusAudio);
  let announcerTimer=null;if('speechSynthesis' in window)window.speechSynthesis.getVoices();
  function stopVersusAudio(){clearTimeout(announcerTimer);versusAudio.pause();versusAudio.currentTime=0;if('speechSynthesis' in window)window.speechSynthesis.cancel();}
  function playVersusAudio(){
    stopVersusAudio();if(!musicWanted||!gameSoundOn())return;
    versusAudio.play().catch(()=>{});
    // Japanese voice availability varies by device; the musical cue always works independently.
    if('speechSynthesis' in window&&'SpeechSynthesisUtterance' in window){
      const voices=window.speechSynthesis.getVoices(),voice=voices.find(v=>v.lang.startsWith('ja'));
      if(voice){const line=new SpeechSynthesisUtterance('マークツー！ バーサス、作者、八人！');line.voice=voice;line.lang='ja-JP';line.rate=1.25;line.pitch=.8;line.volume=.8;announcerTimer=setTimeout(()=>window.speechSynthesis.speak(line),350);}
    }
  }
  const gameSoundOn=()=>document.getElementById('mute')?.getAttribute('aria-pressed')!=='false';
  function stopDialogueMusic(){musicScene=false;dialogueMusic.pause();dialogueMusic.currentTime=0;}
  function syncDialogueMusic(){
    const play=musicScene&&musicWanted&&gameSoundOn()&&!document.hidden;
    if(play)dialogueMusic.play().catch(()=>{});else dialogueMusic.pause();
    const button=panel.querySelector('.dialogue-music');
    if(button)button.textContent=play?'♪ 音ON':'♪ 音OFF';
  }
  document.getElementById('mute')?.addEventListener('click',()=>queueMicrotask(syncDialogueMusic));
  document.addEventListener('visibilitychange',syncDialogueMusic);
  let done = null, frame = null, latest = null, previousFocus = null, resumeButton = null;
  let typingTimer = null;
  function stopTyping() {clearInterval(typingTimer);typingTimer=null;}
  function clearFrame() { if (frame) frame.remove(); frame = null; latest = null; }
  function credits() {
    stopVersusAudio();
    stopDialogueMusic();
    stopTyping();
    clearFrame(); panel.hidden = true; panel.replaceChildren();
    if (document.getElementById('ex-dev-launch')) document.getElementById('ex-dev-launch').hidden = false;
    const callback = done; done = null; if (callback) callback();
    if (previousFocus?.isConnected) previousFocus.focus();
  }
  let beforeBattlePortrait = false;
  function talk(text, choices) {
    stopTyping();
    panel.replaceChildren();
    const card = document.createElement('div'); card.className = 'talk';
    const portrait = document.createElement('div'); portrait.className = 'author-portrait';
    const image = document.createElement('img'); image.src = beforeBattlePortrait ? './author-before-battle.png' : './author-after-battle.png';
    image.alt = beforeBattlePortrait ? '戦いを前に、モアイを抱えて余裕の笑顔を見せる作者' : '戦いを終え、傷だらけでもモアイを抱えて笑う作者'; portrait.append(image);
    const musicButton=document.createElement('button');musicButton.className='dialogue-music';musicButton.setAttribute('aria-label','会話BGMの切り替え');
    musicButton.onclick=event=>{event.stopPropagation();musicWanted=dialogueMusic.paused;if(musicWanted&&!gameSoundOn())document.getElementById('mute')?.click();syncDialogueMusic();};portrait.append(musicButton);
    const box = document.createElement('div'); box.className = 'dialogue-box';
    const title = document.createElement('h2'); title.textContent = 'さくしゃ';
    const copy = document.createElement('p');
    const accessible = document.createElement('span');accessible.className='dialogue-sr';accessible.textContent=text;
    const visible = document.createElement('span');visible.setAttribute('aria-hidden','true');
    copy.append(accessible,visible);
    const letters=Array.from(text);let shown=0;
    const reveal=()=>{stopTyping();visible.textContent=text;card.classList.remove('typing');};
    typingTimer=setInterval(()=>{shown++;visible.textContent=letters.slice(0,shown).join('');if(shown>=letters.length)reveal();},32);
    card.classList.add('typing');portrait.onclick=copy.onclick=reveal;
    const row = document.createElement('div'); row.className = 'choices';
    for (const [label, action] of choices) {
      const button = document.createElement('button'); button.textContent = label;
      button.onclick = () => {stopTyping();action();}; row.append(button);
    }
    const hint=document.createElement('small');hint.className='dialogue-hint';hint.textContent='画面をタップで全文表示';
    box.append(title, copy, row, hint);card.append(portrait,box); panel.append(card); row.firstElementChild?.focus();
    musicScene=true;syncDialogueMusic();
  }
  function resultTalk() {
    const result = latest; clearFrame();
    if (result?.win) talk('また負けちまったか！\nヨーグルト、なかなかやるな。\n遊びに来てくれて、ありがとな。', [['つづきへ', credits]]);
    else talk(result ? '今回は俺たちの勝ちだな！\nもう一度、走っていくか？' : 'またいつでも遊びに来いよ。\n続きに戻ろうか。', [['もう一度走る', launchRace], ['エンドロールへ', credits]]);
  }
  function showVersus() {
    stopDialogueMusic();
    playVersusAudio();
    stopTyping();panel.replaceChildren();
    const scene=document.createElement('div');scene.className='ex-versus';
    scene.setAttribute('aria-label','モアイロボMk2 対 作者8人。作者の部屋で特別レース開始');
    const heading=document.createElement('header');heading.className='versus-heading';
    heading.innerHTML='<small>YOGURT RUN EX</small><strong>FINAL CHALLENGE</strong>';
    const arena=document.createElement('div');arena.className='versus-arena';
    const hero=document.createElement('div');hero.className='versus-hero';
    const robot=document.createElement('img');robot.src='./moai_robo_mark2.png';robot.alt='モアイロボMk2';
    const heroName=document.createElement('span');heroName.textContent='MARK II';hero.append(robot,heroName);
    const opponents=document.createElement('div');opponents.className='versus-authors';
    for(let i=0;i<8;i++){const tile=document.createElement('div');tile.className='versus-author';tile.style.setProperty('--i',i);const image=document.createElement('img');image.src='./boss_author.png';image.alt='作者 '+(i+1);const number=document.createElement('small');number.textContent=String(i+1).padStart(2,'0');tile.append(image,number);opponents.append(tile);}
    const vs=document.createElement('strong');vs.className='versus-mark';vs.textContent='VS';
    arena.append(hero,opponents,vs);
    const caption=document.createElement('div');caption.className='versus-caption';caption.innerHTML='<strong>モアイロボ Mk2 <em>VS</em> 作者8人</strong><span>作者の部屋 ─ 特別レース</span>';
    const skip=document.createElement('button');skip.className='versus-skip';skip.textContent='スキップ';
    let completed=false;const proceed=()=>{if(completed)return;completed=true;clearTimeout(timer);launchRace();};
    const timer=setTimeout(proceed,4400);skip.onclick=proceed;
    scene.append(heading,arena,caption,skip);panel.append(scene);skip.focus();
  }
  function launchRace() {
    stopVersusAudio();
    stopDialogueMusic();
    stopTyping();
    clearFrame(); panel.replaceChildren();
    const wrap = document.createElement('div'); wrap.className = 'race-wrap';
    const loading = document.createElement('div'); loading.id = 'ex-race-loading';
    loading.textContent = '作者の部屋を準備中… 初回は3Dモデルの読み込みに時間がかかります。';
    frame = document.createElement('iframe'); frame.title = '作者の部屋・特別バトルレース';
    frame.allow = 'fullscreen; autoplay'; frame.style.height = 'calc(100% - 54px)'; frame.src = './race/?mode=yogurt-ex&course=story&exlink=1&sound='+(musicWanted&&gameSoundOn()?'1':'0');
    if (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('preview')) frame.src += '&preview=1';
    frame.onload = () => loading.remove();
    const bar = document.createElement('div'); bar.id = 'ex-race-bar';
    resumeButton = document.createElement('button'); resumeButton.textContent = 'レースをやめて作者と話す';
    resumeButton.onclick = () => {
      if (latest) resultTalk();
      else talk('レースを切り上げて戻るか？', [['レースに戻る', () => {panel.replaceChildren(wrap); frame?.focus();}], ['戻る', resultTalk]]);
    };
    bar.append(resumeButton); wrap.append(frame, loading, bar); panel.append(wrap); frame.focus();
  }
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin || !validResult(event.data)) return;
    latest = {...event.data}; resumeButton.textContent = latest.win ? '勝利！ 作者と話してつづきへ' : '結果を見て作者と話す';
  });
  // Keep keyboard focus inside the active overlay without intercepting iframe game controls.
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const targets = [...panel.querySelectorAll('button,iframe')];
    if (!targets.length) return;
    if (event.shiftKey && document.activeElement === targets[0]) {event.preventDefault();targets.at(-1).focus();}
    else if (!event.shiftKey && document.activeElement === targets.at(-1)) {event.preventDefault();targets[0].focus();}
  });
  window.YogurtEXLink = {
    beforeBattle(onComplete) {
      if (!panel.hidden) return;
      previousFocus = document.activeElement; done = onComplete; panel.hidden = false;
      beforeBattlePortrait = true;
      const last = () => talk('だいじょうぶ。おれ、さくしゃだから。\nたぶん、つよいよ。', [['たたかう', credits], ['たたかう', credits]]);
      const second = () => talk('さぞ、つかれただろう。\nでも、ここからが ほんばんだよ。\nおれと たたかおう。', [['つづき', last]]);
      talk('よくきたね。\nしごとも、なまセロリも のりこえて。\nまってたよ。', [['つづき', second]]);
    },
    begin(onComplete) {
      beforeBattlePortrait = false;
      if (!panel.hidden) return;
      previousFocus = document.activeElement; done = onComplete; panel.hidden = false;
      if (document.getElementById('ex-dev-launch')) document.getElementById('ex-dev-launch').hidden = true;
      const accept = () => talk('よし！\nそしたら おれのへやで\nたのしいことを しよう。', [['なにするの？', () => talk('……おたのしみだよ。', [['つづき', showVersus]])]]);
      const decline = () => talk('そっか。\nほな、さようなら！\nバイバイ！', [['つづきへ', credits]]);
      talk('……まいったよ。\nおまえ、ほんとに つよいよな。\nもうちょっと てかげんしろよ（笑）。\nでもさ、よかったら\nおれのへやに あそびに こないか？', [['はい', accept], ['いいえ', decline]]);
    }
  };
  if (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('exdebug')) {
  const dev = document.createElement('button'); dev.id = 'ex-dev-launch';
  dev.textContent = '開発用：作者撃破後の接続をテスト';
  dev.onclick = () => window.previewEXLink?.(); document.body.append(dev);
  const beforeDev = document.createElement('button'); beforeDev.id='ex-before-launch';
  beforeDev.textContent='開発用：戦闘前の作者と話す';
  beforeDev.style.cssText='position:fixed;bottom:48px;left:6px;z-index:9000;font:11px monospace;background:#31294b;color:#fff;padding:8px;border:1px dashed #ffe45c';
  beforeDev.onclick=()=>window.previewEXBeforeBattle?.();document.body.append(beforeDev);
  }
})();
