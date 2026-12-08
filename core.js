(function(root){
  'use strict';
  const MAX=99, SIZE=30, codes='BCDEFGHIJKLMN';
  const blank=()=>Array(SIZE).fill('A');
  const initial=()=>({version:1,revision:0,current:1,cards:[{number:1,slots:blank(),completed_at:null,redeemed_at:null}],available:[],history:[]});
  const copy=x=>JSON.parse(JSON.stringify(x));
  function validate(s){
    if(!s||s.version!==1||!Number.isInteger(s.revision)||s.revision<0||!Number.isInteger(s.current)||s.current<1||s.current>MAX||!Array.isArray(s.cards)||s.cards.length!==s.current||!Array.isArray(s.available)||!Array.isArray(s.history))throw Error('資料格式錯誤');
    if(s.cards.some((c,i)=>c.number!==i+1||!Array.isArray(c.slots)||c.slots.length!==SIZE||c.slots.some(x=>typeof x!=='string'||x.length!==1||!('A'+codes).includes(x))||(i<s.cards.length-1&&(!c.completed_at||c.slots.includes('A')))||(!c.slots.includes('A')&&!c.completed_at)||(c.slots.includes('A')&&c.completed_at)||('redeemed_at'in c&&c.redeemed_at!=null&&!c.completed_at)))throw Error('集點卡格式錯誤');
    if(s.available.some(x=>!x||typeof x.id!=='string'||typeof x.code!=='string'||x.code.length!==1||!codes.includes(x.code))||new Set(s.available.map(x=>x.id)).size!==s.available.length)throw Error('貼紙格式錯誤');
    return s;
  }
  function apply(prev,a){
    validate(prev);
    if(!a||typeof a.id!=='string'||!a.id||typeof a.at!=='string'||!a.at)throw Error('操作格式錯誤');
    if(prev.history.some(h=>h.id===a.id))return prev;
    const s=copy(prev), c=s.cards.at(-1), h={id:a.id,at:a.at,actor:a.actor,type:a.type,card:c.number};
    if(a.type==='send'&&a.actor==='sender'){
      if(typeof a.code!=='string'||a.code.length!==1||!codes.includes(a.code)||!Number.isInteger(a.quantity)||a.quantity<1||a.quantity>30)throw Error('貼紙代碼或數量錯誤');
      if(s.current===MAX&&!c.slots.includes('A'))throw Error('99 張卡已完成');
      const remaining=(MAX-s.current)*SIZE+c.slots.filter(x=>x==='A').length; if(s.available.length+a.quantity>remaining)throw Error('派發數量超過剩餘可集點數');
      for(let i=0;i<a.quantity;i++)s.available.push({id:a.id+':'+i,code:a.code});
      Object.assign(h,{code:a.code,quantity:a.quantity});
    }else if(a.type==='place'&&a.actor==='receiver'){
      if(a.card!==s.current)throw Error('這張卡已變更，請重新選擇');
      if(!Number.isInteger(a.slot)||a.slot<0||a.slot>=SIZE||c.slots[a.slot]!=='A')throw Error('該位置不是空白格');
      const idx=s.available.findIndex(x=>x.id===a.sticker); if(idx<0)throw Error('這張貼紙已使用或不存在');
      const [item]=s.available.splice(idx,1); c.slots[a.slot]=item.code;
      Object.assign(h,{code:item.code,slot:a.slot+1,sticker:item.id});
      if(!c.slots.includes('A'))c.completed_at=a.at;
    }else if(a.type==='next'&&a.actor==='receiver'){
      if(a.card!==s.current)throw Error('已換卡，請重新整理');
      if(c.slots.includes('A'))throw Error('必須先貼滿 30 格');
      if(s.current>=MAX)throw Error('已完成全部 99 張卡');
      s.current++;s.cards.push({number:s.current,slots:blank(),completed_at:null,redeemed_at:null});
      h.next=s.current;
    }else if(a.type==='redeem'&&a.actor==='receiver'){
      if(!Number.isInteger(a.card)||a.card<1||a.card>s.cards.length)throw Error('找不到這張卡');
      const target=s.cards[a.card-1];
      if(!target.completed_at)throw Error('必須先集滿 30 格才能兌換');
      if(target.redeemed_at)throw Error('這張卡已兌換過');
      target.redeemed_at=a.at;
      h.card=a.card;
    }else throw Error('此角色無法執行此動作');
    s.revision++;s.history.push(h);return validate(s);
  }
  const api={MAX,SIZE,codes,initial,validate,apply};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StickerCore=api;
})(globalThis);
