const D=require('better-sqlite3'),db=new D(process.env.DB_PATH||'haq.db');
db.exec(`CREATE TABLE IF NOT EXISTS questions(id INTEGER PRIMARY KEY AUTOINCREMENT,cat TEXT,type TEXT,diff TEXT,q TEXT UNIQUE,opts TEXT,a INTEGER,exp TEXT,src TEXT DEFAULT '',url TEXT DEFAULT '',status TEXT DEFAULT 'needs_review',active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS stats(pk TEXT PRIMARY KEY,name TEXT,games INT DEFAULT 0,wins INT DEFAULT 0,answered INT DEFAULT 0,correct INT DEFAULT 0,fastest INT,best_score INT DEFAULT 0);
CREATE TABLE IF NOT EXISTS ach(pk TEXT,badge TEXT,n INT DEFAULT 0,PRIMARY KEY(pk,badge));`);
if(!db.prepare('SELECT COUNT(*) c FROM questions').get().c){const ins=db.prepare('INSERT OR IGNORE INTO questions(cat,type,diff,q,opts,a,exp,src,url,status) VALUES(?,?,?,?,?,?,?,?,?,?)');
 db.transaction(()=>require('./bank.js').forEach(x=>ins.run(x.cat,x.type,x.diff,x.q,JSON.stringify(x.opts),x.a,x.exp,x.src,x.url,x.status)))()}
const row=r=>({...r,opts:JSON.parse(r.opts)});
module.exports={
 active:()=>db.prepare('SELECT * FROM questions WHERE active=1').all().map(row),
 all:()=>db.prepare('SELECT * FROM questions ORDER BY id DESC').all().map(row),
 add:q=>db.prepare('INSERT INTO questions(cat,type,diff,q,opts,a,exp,src,url,status) VALUES(?,?,?,?,?,?,?,?,?,?)').run(q.cat,q.opts.length===2?'tf':'mcq',q.diff,q.q,JSON.stringify(q.opts),q.a,q.exp,q.src||'',q.url||'',q.status||'needs_review').lastInsertRowid,
 toggle:id=>db.prepare('UPDATE questions SET active=1-active WHERE id=?').run(id),
 del:id=>db.prepare('DELETE FROM questions WHERE id=?').run(id),
 record(p,won,score,badges){if(!p.pk)return;db.prepare('INSERT OR IGNORE INTO stats(pk,name) VALUES(?,?)').run(p.pk,p.name);
  db.prepare('UPDATE stats SET name=?,games=games+1,wins=wins+?,answered=answered+?,correct=correct+?,fastest=MIN(COALESCE(fastest,1e9),?),best_score=MAX(best_score,?) WHERE pk=?').run(p.name,won?1:0,p.st.answered,p.st.correct,p.st.fastest<1e9?p.st.fastest:null,score,p.pk);
  badges.forEach(b=>db.prepare('INSERT INTO ach(pk,badge,n) VALUES(?,?,1) ON CONFLICT(pk,badge) DO UPDATE SET n=n+1').run(p.pk,b))},
 stats:pk=>({s:db.prepare('SELECT * FROM stats WHERE pk=?').get(pk)||null,b:db.prepare('SELECT badge,n FROM ach WHERE pk=?').all(pk)})};
