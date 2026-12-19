process.env.DB_PATH=':memory:';process.env.ADMIN_PASSWORD='t';const {srv}=require('./server'),ioc=require('socket.io-client'),DB=require('./db.js');let f=0;
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);c||f++};const U='http://localhost:3000';
const C=()=>ioc(U),em=(s,e,d)=>new Promise(r=>s.emit(e,d,r)),w=(s,e)=>new Promise(r=>s.once(e,r)),z=t=>new Promise(r=>setTimeout(r,t));
const J=(p,m,b,pw)=>fetch(U+p,{method:m,headers:{'x-admin':pw,'Content-Type':'application/json'},body:b&&JSON.stringify(b)});
(async()=>{const Q={cat:'اختبار',diff:'easy',q:'سؤال إداري؟',opts:['أ','ب'],a:1,exp:'ش'};
 ok((await J('/api/q','POST',Q,'bad')).status===401,'admin rejects wrong password');
 ok((await J('/api/q','POST',Q,'t')).status===201,'admin adds question');ok((await J('/api/q','POST',Q,'t')).status===409,'duplicate rejected');
 ok((await J('/api/q','POST',{...Q,q:'x',a:5},'t')).status===400,'invalid answer index rejected');
 const n=DB.all().length;ok(n===46,'DB seeded + added ('+n+')');
 const h=C(),a=C();const c=await em(h,'create',{name:'H',pk:'pkH'});await em(a,'join',{code:c.code,name:'A',pk:'pkA'});
 let q=await w(a,'question').constructor&&null;const qp=w(a,'question');h.emit('start');let cur=await qp;
 for(let i=0;i<10;i++){const Qx=DB.all().find(x=>x.q===cur.q);const nx=i<9?w(a,'question'):w(a,'ended');a.emit('answer',{choice:Qx.a});h.emit('answer',{choice:Qx.a});await w(a,'reveal');h.emit('next');cur=await nx}
 await z(200);const s=await (await fetch(U+'/api/stats?pk=pkA')).json();
 ok(s.s&&s.s.games===1&&s.s.correct===10&&s.s.answered===10,'stats saved to DB after match');
 ok(s.b.some(x=>x.badge==='الموسوعة')&&s.b.some(x=>x.badge==='الصاروخ'),'achievements awarded: '+s.b.map(x=>x.badge).join(','));
 console.log(f?'FAILED':'ALL PASSED');process.exit(f?1:0)})();
