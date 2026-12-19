const express=require('express'),http=require('http'),{Server}=require('socket.io'),QR=require('qrcode'),crypto=require('crypto');
const DB=require('./db.js'),ADMIN=process.env.ADMIN_PASSWORD||crypto.randomBytes(4).toString('hex');
const newSt=()=>({answered:0,correct:0,fastest:1e9,steals:0,blocks:0,cards:0});
const pick=()=>DB.active().sort(()=>Math.random()-.5).slice(0,10);
const app=express(),srv=http.createServer(app),io=new Server(srv,{cors:{origin:'*'}});
app.use(express.static('public'));app.use(express.json());
app.get('/api/stats',(q,r)=>r.json(DB.stats(String(q.query.pk||''))));
const auth=(q,r,n)=>q.get('x-admin')===ADMIN?n():r.status(401).json({err:'كلمة مرور خاطئة'});
app.get('/api/q',auth,(q,r)=>r.json(DB.all()));
app.post('/api/q',auth,(q,r)=>{const b=q.body||{},o=b.opts;if(!b.q||!b.cat||!b.exp||!Array.isArray(o)||o.length<2||o.length>4||o.some(x=>!x)||!Number.isInteger(b.a)||b.a<0||b.a>=o.length||!['easy','medium','hard','expert'].includes(b.diff))return r.status(400).json({err:'بيانات غير صالحة'});
 try{r.status(201).json({id:DB.add(b)})}catch(e){r.status(409).json({err:'السؤال مكرر'})}});
app.post('/api/q/:id/toggle',auth,(q,r)=>{DB.toggle(+q.params.id);r.json({ok:1})});
app.delete('/api/q/:id',auth,(q,r)=>{DB.del(+q.params.id);r.json({ok:1})});
const BASE=Number(process.env.PORT)||3000, PTS={easy:100,medium:200,hard:300,expert:500};
const rooms={}, MAXP=4, QTIME=20;
const code=()=>{let c;do{c=Math.random().toString(36).slice(2,6).toUpperCase()}while(rooms[c]||/[01OI]/.test(c));return c};
const pub=r=>({code:r.code,state:r.state,qIndex:r.qIndex,total:r.qs.length,players:Object.values(r.players).map(p=>({id:p.id,name:p.name,avatar:p.avatar,score:p.score,online:p.online,answered:p.ans!=null,host:p.id===r.host}))});
function emitRoom(r){io.to(r.code).emit('room',pub(r))}
function hostLog(r,t){r.log.push({t:Date.now(),m:t});io.to(r.code+':host').emit('log',r.log.slice(-50))}
function sendQ(r){const q=r.qs[r.qIndex];io.to(r.code).emit('question',{i:r.qIndex,q:q.q,opts:q.opts,type:q.type,diff:q.diff,cat:q.cat,points:PTS[q.diff],endsAt:r.endsAt,serverNow:Date.now()})}
function finish(r){const ps=Object.values(r.players).sort((a,b)=>b.score-a.score),ms=Math.max(0,...ps.map(p=>p.st.steals));
 return ps.map((p,i)=>{const b=[];if(p.st.answered>=5&&p.st.correct/p.st.answered>=.8)b.push('الموسوعة');if(p.st.fastest<3000)b.push('الصاروخ');
  if(p.st.steals>0&&p.st.steals===ms)b.push('ملك الخداع');if(p.st.blocks>0)b.push('الناجي');if(p.st.cards>=3)b.push('العقل المدبر');
  DB.record(p,i===0&&p.score>0,p.score,b);return{id:p.id,name:p.name,avatar:p.avatar,score:p.score,badges:b}})}
function startQ(r){const q=r.qs[r.qIndex];r.state='question';r.qStart=Date.now();r.endsAt=r.qStart+(r.time||QTIME)*1000;
 Object.values(r.players).forEach(p=>{p.ans=null;p.use={};if(p.sock)io.to(p.sock).emit('cards',p.cards)});sendQ(r);emitRoom(r);clearTimeout(r.timer);r.timer=setTimeout(()=>reveal(r),r.endsAt-Date.now())}
function reveal(r){if(r.state!=='question')return;clearTimeout(r.timer);const q=r.qs[r.qIndex];r.state='reveal';
 const res={};const ps=Object.values(r.players);
 for(const p of ps){const a=p.ans;const ok=a&&a.choice===q.a;res[p.id]={ok:!!ok,gain:0,note:''};if(a)p.st.answered++;if(ok){p.st.correct++;p.st.fastest=Math.min(p.st.fastest,a.t-r.qStart)}
  if(ok){const speed=1-(a.t-r.qStart)/((r.endsAt-r.qStart)||1);let g=PTS[q.diff]+Math.round(PTS[q.diff]*0.5*Math.max(0,speed));if(p.use.x2)g*=2;res[p.id].gain=g}
  else if(p.use.x2){res[p.id].gain=-50;res[p.id].note='خسرت 50 بسبب المضاعفة'}}
 for(const p of ps){if(!res[p.id].ok||!p.use.steal)continue;
  const t=ps.filter(x=>x.id!==p.id&&x.score>0).sort((a,b)=>b.score-a.score)[0];
  if(!t){res[p.id].note='لا أحد تسرقه';continue}
  if(t.use.shield){t.st.blocks++;res[p.id].note='سرقتك صدّتها حماية '+t.name;res[t.id].note='حمايتك صدّت سرقة '+p.name;continue}
  const amt=Math.min(100,t.score);p.st.steals++;res[p.id].gain+=amt;res[t.id].gain-=amt;res[p.id].note='سرقت '+amt+' من '+t.name;res[t.id].note=p.name+' سرق منك '+amt}
 for(const p of ps){p.score=Math.max(0,p.score+res[p.id].gain)}
 io.to(r.code).emit('reveal',{correct:q.a,exp:q.exp,src:q.src,results:res});
 io.to(r.code+':host').emit('answers',Object.values(r.players).map(p=>({id:p.id,name:p.name,choice:p.ans&&p.ans.choice,ms:p.ans&&p.ans.t-r.qStart})));
 hostLog(r,'كُشفت الإجابة');emitRoom(r)}
io.on('connection',s=>{
 let r=null,pid=null;
 const bind=(room,p)=>{r=room;pid=p.id;p.sock=s.id;p.online=true;s.join(r.code);if(p.id===r.host)s.join(r.code+':host')};
 s.on('create',async({name,avatar,pk},cb)=>{const c=code(),id=crypto.randomUUID(),token=crypto.randomUUID();
  const room=rooms[c]={code:c,host:id,state:'lobby',qIndex:-1,qs:pick(),players:{},log:[]};
  room.players[id]={id,token,name:String(name||'مضيف').slice(0,14),avatar:avatar||'😎',score:0,online:true,cards:{x2:1,shield:1,steal:1},use:{},st:newSt(),pk:String(pk||'').slice(0,60)};
  bind(room,room.players[id]);const url=(process.env.PUBLIC_URL||s.handshake.headers.origin||'')+'/?room='+c;
  cb({ok:true,code:c,id,token,url,qr:await QR.toDataURL(url||'?room='+c)});emitRoom(room)});
 s.on('join',({code:c,name,avatar,token,pk},cb)=>{const room=rooms[String(c||'').toUpperCase()];if(!room)return cb({ok:false,err:'الغرفة غير موجودة'});
  let p=Object.values(room.players).find(x=>token&&x.token===token);
  if(!p){if(Object.keys(room.players).length>=MAXP)return cb({ok:false,err:'الغرفة ممتلئة (4 لاعبين)'});
   if(room.state!=='lobby')return cb({ok:false,err:'المباراة بدأت'});
   const id=crypto.randomUUID();p=room.players[id]={id,token:crypto.randomUUID(),name:String(name||'لاعب').slice(0,14),avatar:avatar||'🙂',score:0,online:true,cards:{x2:1,shield:1,steal:1},use:{},st:newSt(),pk:String(pk||'').slice(0,60)}}
  bind(room,p);cb({ok:true,code:room.code,id:p.id,token:p.token,isHost:p.id===room.host});hostLog(room,p.name+' انضم');emitRoom(room);
  if(room.state==='question')sendQ(room)});
 s.on('tv',({code:c},cb)=>{const room=rooms[String(c||'').toUpperCase()];if(!room)return cb({ok:false});s.join(room.code);cb({ok:true});s.emit('room',pub(room));if(room.state==='question')sendQ(room)});
 s.on('start',()=>{if(!r||pid!==r.host||r.state!=='lobby'&&r.state!=='ended')return;
  Object.values(r.players).forEach(p=>{p.score=0;p.st=newSt();p.cards={x2:1,shield:1,steal:1}});r.qs=pick();r.qIndex=0;hostLog(r,'بدأت المباراة');startQ(r)});
 s.on('answer',({choice})=>{if(!r||r.state!=='question')return;const p=r.players[pid];if(!p||p.ans)return;
  if(!Number.isInteger(choice)||choice<0||choice>=r.qs[r.qIndex].opts.length||Date.now()>r.endsAt)return;
  p.ans={choice,t:Date.now()};hostLog(r,p.name+' أجاب');emitRoom(r);
  if(Object.values(r.players).filter(x=>x.online).every(x=>x.ans))reveal(r)});
 s.on('card',({type})=>{if(!r||r.state!=='question')return;const p=r.players[pid];if(!p||!['x2','shield','steal'].includes(type)||p.use[type]||!(p.cards[type]>0))return;p.use[type]=true;p.cards[type]--;p.st.cards++;s.emit('cards',p.cards);hostLog(r,p.name+' استخدم بطاقة '+type)});
 s.on('next',()=>{if(!r||pid!==r.host||r.state!=='reveal')return;
  if(r.qIndex+1>=r.qs.length){r.state='ended';io.to(r.code).emit('ended',finish(r));return emitRoom(r)}
  r.qIndex++;startQ(r)});
 s.on('host',({act,v})=>{if(!r||pid!==r.host)return;
  if(act==='reveal')reveal(r);
  if(act==='extend'&&r.state==='question'){r.endsAt+=10000;clearTimeout(r.timer);r.timer=setTimeout(()=>reveal(r),r.endsAt-Date.now());sendQ(r)}
  if(act==='kick'&&v!==r.host&&r.players[v]){io.to(r.players[v].sock).emit('kicked');delete r.players[v];emitRoom(r)}
  if(act==='adjust'&&r.players[v.id]&&Number.isFinite(v.delta)){r.players[v.id].score+=Math.max(-1000,Math.min(1000,v.delta));emitRoom(r)}});
 s.on('disconnect',()=>{if(!r)return;const p=r.players[pid];if(p&&p.sock===s.id){p.online=false;hostLog(r,p.name+' انقطع');emitRoom(r)}});
});
srv.listen(BASE,()=>console.log('http://localhost:'+BASE+'  admin: /admin.html  password: '+ADMIN));
module.exports={srv};
