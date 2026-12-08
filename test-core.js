const assert=require('node:assert/strict'),C=require('./core.js');let s=C.initial(),seq=0;
const action=(type,actor,fields)=>({type,actor,id:String(++seq),at:'2026-12-08T00:00:00Z',...fields});
assert.throws(()=>C.apply(s,action('next','receiver',{card:1})));assert.throws(()=>C.apply(s,action('send','receiver',{code:'B',quantity:1})));
for(let card=1;card<=99;card++){
  let a=action('send','sender',{code:'B',quantity:30});s=C.apply(s,a);assert.equal(C.apply(s,a),s);
  for(let i=0;i<30;i++){
    const sticker=s.available[0].id;let a=action('place','receiver',{sticker,card,slot:i});s=C.apply(s,a);assert.equal(C.apply(s,a),s);
    if(i===0){assert.throws(()=>C.apply(s,action('place','receiver',{sticker,card,slot:1})));assert.throws(()=>C.apply(s,action('place','receiver',{sticker:s.available[0].id,card,slot:0})));}
  }
  assert(s.cards.at(-1).completed_at);if(card<99)s=C.apply(s,action('next','receiver',{card}));
}
assert.equal(s.current,99);assert.equal(s.cards.flatMap(c=>c.slots).length,2970);assert.throws(()=>C.apply(s,action('next','receiver',{card:99})));assert.throws(()=>C.apply(s,action('send','sender',{code:'B',quantity:1})));
// redeem: history card (#1) and current (#99); gates, dedup, role, idempotency
assert.throws(()=>C.apply(s,action('redeem','sender',{card:1})),/此角色/);
assert.throws(()=>C.apply(s,action('redeem','receiver',{card:100})),/找不到/);
let r1=C.apply(s,action('redeem','receiver',{card:1}));assert(r1.cards[0].redeemed_at);
assert.throws(()=>C.apply(r1,action('redeem','receiver',{card:1})),/已兌換/);
let r99=C.apply(r1,action('redeem','receiver',{card:99}));assert(r99.cards[98].redeemed_at);
const dup=action('redeem','receiver',{card:50});const d1=C.apply(r99,dup);assert.equal(C.apply(d1,dup),d1);
C.validate(r99);
let f=C.initial();assert.throws(()=>C.apply(f,action('redeem','receiver',{card:1})),/集滿/);
console.log('PASS: 99 cards / 2,970 slots, duplicate actions, used stickers, occupied slots, role checks, completion gates, redeem (history+current, gates, dedup, idempotency)');
