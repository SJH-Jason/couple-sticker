(function(){
  'use strict';
  const C=window.StickerCore, cfg=window.STICKER_CONFIG;
  const KEY='couple-sticker-v01:state', TKEY='couple-sticker-v01:token'; let token='', mode='local';
  const savedToken=()=>{try{return localStorage.getItem(TKEY)||''}catch{return''}};
  const localRead=()=>{const raw=localStorage.getItem(KEY);return raw?C.validate(JSON.parse(raw)):C.initial()};
  const localWrite=s=>localStorage.setItem(KEY,JSON.stringify(s));
  const url=()=>{const {owner,repo,path}=cfg.github;return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`};
  const headers=()=>({Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'});
  const encode=s=>{let out='';for(const b of new TextEncoder().encode(s))out+=String.fromCharCode(b);return btoa(out)};
  const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
  async function ghRead(){
    const r=await fetch(url()+'?ref='+encodeURIComponent(cfg.github.branch),{headers:headers(),cache:'no-store'});
    if(!r.ok)throw Error(`GitHub 讀取失敗 (${r.status})，請確認資料庫、card.json 及權杖`);
    const f=await r.json();let content=f.content; if(!content){const {owner,repo}=cfg.github;const b=await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(f.sha)}`,{headers:headers(),cache:'no-store'});if(!b.ok)throw Error('GitHub blob 讀取失敗 ('+b.status+')');content=(await b.json()).content;}return {state:C.validate(JSON.parse(decode(content))),sha:f.sha};
  }
  async function read(){if(mode==='github')return (await ghRead()).state;return localRead()}
  async function update(a){
    if(mode==='local'){
      const run=()=>{const next=C.apply(localRead(),a);localWrite(next);return next};
      return navigator.locks? navigator.locks.request(KEY,run):run();
    }
    for(let i=0;i<4;i++){
      const {state,sha}=await ghRead(), next=C.apply(state,a);if(next===state)return state;
      const r=await fetch(url(),{method:'PUT',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({message:`${a.actor}: ${a.type} ${a.code||a.slot!==undefined&&a.slot+1||''}`,content:encode(JSON.stringify(next)),sha,branch:cfg.github.branch})});
      if(r.ok)return next;if(r.status===409){continue;}throw Error(`GitHub 儲存失敗 (${r.status})`);
    }throw Error('同時更新衝突，請再試一次');
  }
  async function connect(t,remember){const old=token;token=t.trim();if(!token)throw Error('請輸入權杖');try{const {state}=await ghRead();mode='github';try{if(remember)localStorage.setItem(TKEY,token);else localStorage.removeItem(TKEY)}catch{}return state}catch(e){token=old;throw e}}
  window.StickerStore={read,update,connect,mode:()=>mode,disconnect:()=>{token='';mode='local';try{localStorage.removeItem(TKEY)}catch{}return localRead()},key:KEY,savedToken,hasSaved:()=>Boolean(savedToken())};
})();
