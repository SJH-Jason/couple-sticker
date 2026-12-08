(()=>{
'use strict';
const C=window.StickerCore, S=window.StickerStore, cfg=window.STICKER_CONFIG, role=document.body.dataset.role, $=id=>document.getElementById(id);
let state=C.initial(), view=1, selectedCode='B', selectedId=null, busy=false, drag=null, loaded=false, refreshing=false;
const uid=()=>globalThis.crypto?.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const info=code=>cfg.stickers[code]||[code,''];
function img(code){const n=el('img');n.src=info(code)[1];n.alt=info(code)[0];n.draggable=false;return n}
function note(msg='',error=false){$('notice').textContent=msg;$('notice').classList.toggle('error',error)}
function accept(s,follow=false){const old=state.current;state=s;if(!loaded||follow||view===old)view=s.current;view=Math.min(view,s.current);loaded=true;if(selectedId&&!state.available.some(x=>x.id===selectedId))selectedId=null;render()}
function render(){
  const card=state.cards[view-1], n=card.slots.filter(x=>x!=='A').length, active=view===state.current;
  $('cardTitle').textContent=cfg.title;$('cardNumber').innerHTML=`${String(view).padStart(2,'0')} <small>/ ${C.MAX}</small>`;
  $('progressText').textContent=`${n} / ${C.SIZE} 點`;$('completedCount').textContent=`已完成 ${state.cards.filter(c=>c.completed_at).length} 張`;$('progressFill').style.width=`${100*n/C.SIZE}%`;
  $('viewLabel').textContent=active?'目前集點卡':'歷史集點卡';$('prevCard').disabled=view<=1||busy;$('nextView').disabled=view>=state.current||busy;
  $('nextCard').hidden=!(role==='receiver'&&active&&n===C.SIZE&&state.current<C.MAX);$('nextCard').disabled=busy;
  const redeemed=Boolean(card.redeemed_at);if($('redeemedStamp'))$('redeemedStamp').hidden=!redeemed;
  if($('redeemBtn')){$('redeemBtn').hidden=!(role==='receiver'&&Boolean(card.completed_at)&&!redeemed);$('redeemBtn').disabled=busy}
  $('finalMessage').hidden=!(state.current===C.MAX&&state.cards.at(-1).completed_at);
  $('slots').replaceChildren();card.slots.forEach((code,i)=>{const filled=code!=='A';const b=el('button','slot'+(filled?' filled':''));b.type='button';b.dataset.slot=i;b.setAttribute('aria-label',`第 ${i+1} 格 ${filled?info(code)[0]:'空白'}`);if(filled)b.append(img(code));else b.textContent=String(i+1).padStart(2,'0');b.disabled=busy||role!=='receiver'||!active||filled;if(!filled&&selectedId&&active&&!busy)b.classList.add('highlight');b.addEventListener('click',()=>{if(selectedId)place(selectedId,i)});$('slots').append(b)});
  if(role==='sender'){
    $('palette').replaceChildren();for(const code of C.codes){const b=el('button',code===selectedCode?'selected':'');b.type='button';b.disabled=busy;b.setAttribute('aria-pressed',String(code===selectedCode));b.append(img(code),el('span','',`${code} · ${info(code)[0]}`));b.onclick=()=>{selectedCode=code;render()};$('palette').append(b)}$('sendBtn').disabled=busy||Boolean(state.current===C.MAX&&state.cards.at(-1).completed_at);
  }else{
    $('trayCount').textContent=state.available.length;$('tray').replaceChildren();
    if(!state.available.length)$('tray').append(el('p','tray-empty','還沒有新的貼紙，等下一份小心意 ♡'));
    for(const item of state.available){const b=el('button','sticker'+(selectedId===item.id?' selected':''));b.type='button';b.disabled=busy||!active||n===C.SIZE;b.setAttribute('aria-label',`${info(item.code)[0]} 貼紙 ${item.code}`);b.setAttribute('aria-pressed',String(selectedId===item.id));b.dataset.id=item.id;b.append(img(item.code));b.addEventListener('pointerdown',e=>startDrag(e,item,b));b.addEventListener('click',e=>{if(e.detail===0){selectedId=selectedId===item.id?null:item.id;render()}});$('tray').append(b)}
  }
  const all=state.cards.flatMap(c=>c.slots).filter(c=>c!=='A');$('totalCount').textContent=`累積 ${all.length} 點 · 待貼 ${state.available.length} 張`;$('summary').replaceChildren();for(const code of C.codes){const count=all.filter(c=>c===code).length;if(count){const s=el('span');s.append(img(code),document.createTextNode(`${code} × ${count}`));$('summary').append(s)}}if(!all.length)$('summary').append(el('p','small muted','第一枚貼紙，等待你們一起收藏。'));
  $('history').replaceChildren();for(const h of state.history.slice(-20).reverse()){const row=el('div'), who=h.actor==='sender'?'男友':'女友';const text=h.type==='send'?`${who}派發 ${h.code} × ${h.quantity}`:h.type==='place'?`${who}貼上 ${h.code} · 第 ${h.card} 張第 ${h.slot} 格`:h.type==='redeem'?`${who}兌換第 ${h.card} 張的禮物／願望 🎁`:`${who}開啟第 ${h.next} 張卡`;const time=el('time','',new Date(h.at).toLocaleString('zh-TW',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}));row.append(el('span','',text),time);$('history').append(row)}if(!state.history.length)$('history').append(el('p','small muted','尚無紀錄'));
  $('syncStatus').textContent=S.mode()==='local'?'本機試玩 · 未跨裝置同步':'GitHub 已連線 · 每 20 秒同步';$('refresh').disabled=busy;
}
async function act(type,fields){if(busy||!loaded)return false;busy=true;render();try{const next=await S.update({id:uid(),at:new Date().toISOString(),actor:role,type,...fields});accept(next,type==='next');return true}catch(e){note(e.message||'操作失敗',true);try{accept(await S.read())}catch{}return false}finally{busy=false;render()}}
async function refresh(){if(busy||drag||refreshing)return;refreshing=true;const mode=S.mode();try{const next=await S.read();if(mode===S.mode()&&!busy&&!drag&&(!loaded||next.revision>state.revision))accept(next)}catch(e){note(e.message,true)}finally{refreshing=false}}
function burst(x,y,large=false){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<(large?22:8);i++){const a=i*2.4,r=35+Math.random()*(large?160:55),p=el('span','particle',i%3?'♡':'✦');p.style.left=x+'px';p.style.top=y+'px';p.style.setProperty('--dx',Math.cos(a)*r+'px');p.style.setProperty('--dy',Math.sin(a)*r+'px');$('particles').append(p);setTimeout(()=>p.remove(),800)}}
async function place(id,i){if(role!=='receiver'||view!==state.current||busy)return;const box=$('slots').children[i]?.getBoundingClientRect();const ok=await act('place',{sticker:id,card:view,slot:i});if(ok){selectedId=null;render();$('slots').children[i]?.classList.add('pop');if(box)burst(box.x+box.width/2,box.y+box.height/2,Boolean(state.cards.at(-1).completed_at));note(state.cards.at(-1).completed_at?'集滿 30 點啦！♡':'貼紙已收藏 ♡')}}
function target(x,y){const n=document.elementFromPoint(x,y)?.closest('.slot');return n&&!n.disabled?n:null}
function startDrag(e,item,b){if(busy||drag||e.button!==0||b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);drag={id:e.pointerId,item,b,x:e.clientX,y:e.clientY,ghost:null,hover:null,moved:false};
  const move=ev=>{if(!drag||ev.pointerId!==drag.id)return;ev.preventDefault();if(!drag.moved&&Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)>7){drag.moved=true;drag.ghost=img(item.code);drag.ghost.className='ghost';document.body.append(drag.ghost);b.classList.add('dragging')}if(!drag.moved)return;drag.ghost.style.left=ev.clientX+'px';drag.ghost.style.top=ev.clientY+'px';drag.hover?.classList.remove('target');drag.hover=target(ev.clientX,ev.clientY);drag.hover?.classList.add('target')};
  const finish=ev=>{if(!drag||ev.pointerId!==drag.id)return;const d=drag;drag=null;const t=ev.type==='pointerup'&&d.moved?target(ev.clientX,ev.clientY):null;d.ghost?.remove();d.hover?.classList.remove('target');b.classList.remove('dragging');b.removeEventListener('pointermove',move);b.removeEventListener('pointerup',finish);b.removeEventListener('pointercancel',finish);b.removeEventListener('lostpointercapture',finish);if(ev.type==='pointerup'){if(t){place(item.id,Number(t.dataset.slot))}else if(!d.moved){selectedId=selectedId===item.id?null:item.id;render()}}};
  b.addEventListener('pointermove',move);b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('lostpointercapture',finish);
}
$('prevCard').onclick=()=>{view--;selectedId=null;render()};$('nextView').onclick=()=>{view++;selectedId=null;render()};$('refresh').onclick=async()=>{await refresh()};
$('nextCard').onclick=async()=>{if(await act('next',{card:state.current})){note(`第 ${state.current} 張卡開始囉！`);burst(innerWidth/2,innerHeight/2,true)}};
if($('redeemBtn'))$('redeemBtn').onclick=async()=>{if(await act('redeem',{card:view})){note('已兌換，蓋上可愛章啦！♡');burst(innerWidth/2,innerHeight/2,true)}};
if(role==='sender')$('sendBtn').onclick=async()=>{const quantity=Number($('quantity').value);if(await act('send',{code:selectedCode,quantity})){note(`已派發 ${info(selectedCode)[0]} × ${quantity} ♡`);burst(innerWidth/2,innerHeight*.7)}};
$('settingsBtn').onclick=()=>{$('settingsError').textContent='';if($('rememberToken'))$('rememberToken').checked=S.hasSaved();$('settings').showModal()};$('closeSettings').onclick=()=>{$('token').value='';$('settings').close()};$('settings').addEventListener('close',()=>{$('token').value=''});
$('settingsForm').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;render();try{const remember=Boolean($('rememberToken')&&$('rememberToken').checked);const s=await S.connect($('token').value,remember);accept(s,true);$('token').value='';$('settings').close();note('已連接 GitHub 私有資料庫')}catch(err){$('settingsError').textContent=err.message}finally{busy=false;render()}};
$('localMode').onclick=()=>{if(busy)return;try{accept(S.disconnect(),true);$('settings').close();note('已切回本機試玩，雲端資料未變更')}catch(e){$('settingsError').textContent=e.message}};
window.addEventListener('storage',e=>{if(e.key===S.key&&S.mode()==='local')refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});setInterval(()=>{if(!document.hidden&&S.mode()!=='local')refresh()},20000);
(async()=>{try{const saved=S.savedToken();if(saved){try{accept(await S.connect(saved,true),true);note('已用記住的金鑰連線 ♡');return}catch{note('記住的金鑰已失效，請重新連接',true)}}accept(await S.read(),true)}catch(e){note(e.message,true);render()}})();
})();
