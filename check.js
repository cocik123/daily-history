// 자료 검사: node check.js. 이야기의 꼴, 한자와 읽는 법의 짝, 시대와 지역의 고르기, 뽑기, 번호를 확인한다.
const fs=require('fs'),rd=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),{X,pick,romaji}=require('./data.js');
let bad=0;const err=(w,m)=>{bad++;console.log(w,m)},ids=new Set,titles=new Set;
for(const x of X){const e=m=>err(x.id,m);
 if(ids.has(x.id))e('이름표 중복');ids.add(x.id);if(titles.has(x.title))e('제목 중복');titles.add(x.title);
 if(!/^[a-z0-9]+$/.test(x.id)||!'wk'.includes(x.k)||!Number.isFinite(x.y))e('머리 줄');
 for(const f of['tag','when','where','title'])if(!x[f])e(f+' 없음');
 if(!x.s.length)e('이야기 없음');if(!x.q.length)e('왜 없음');
 for(const p of[...x.s,...x.q])if(!/[.?]["”]?$/.test(p))e('문단 끝: '+p.slice(-12));
 const w=x.w;if(!w||!w.note){e('말 한 줄');continue}
 if([...w.h].length!=[...w.kr].length||[...w.h].length!=w.g.length)e('한자와 소리와 풀이의 수');
 if(!/^[\u4e00-\u9fff]+$/.test(w.h)||!/^[가-힣]+$/.test(w.kr))e('한자말');
 // 풀이의 끝 글자는 그 글자의 소리다. 두음 법칙(량=양, 련=연, 례=예…)만 다를 수 있다
 w.g.forEach((g,i)=>{const a=g.at(-1),b=w.kr[i],c=s=>{const n=s.charCodeAt(0)-44032;return[Math.floor(n/588),n%588]},[p,q]=c(a),[r,t]=c(b);if(q!=t||(p!=r&&!([5,2].includes(p)&&[11,2].includes(r))))e(`풀이 "${g}"와 소리 "${b}"`)});
 if(!/^[A-Za-z ]+$/.test(w.en)||!/^[가-힣 ]+$/.test(w.ens))e('영어');
 if(!/^[ぁ-んァ-ヶー]+$/.test(w.kana)||romaji(w.kana).includes('?'))e('가나 '+w.kana);
 if(/[—–]/.test(JSON.stringify(x)))e('긴 줄표')}
const cnt=(xs,f)=>xs.reduce((o,x)=>(o[f(x)]=(o[f(x)]||0)+1,o),{});
for(const[k,name]of[['w','세계사'],['k','국사']]){const p=X.filter(x=>x.k==k),c=cnt(p,x=>x.tag);console.log(name,p.length+'편',JSON.stringify(c));
 if(p.length<25)err(name,'25편이 안 됨');if(Object.values(c).some(n=>n>p.length/3))err(name,'한쪽으로 치우침')}
// 뽑기: 다 돌기 전에는 되풀이가 없고, 새로 돌 때도 방금 본 것이 바로 나오지 않는다
for(const pool of[X,X.filter(x=>x.k=='w')])for(let t=0;t<200;t++){let seen=[],o=[];for(let i=0;i<pool.length*3;i++){const r=pick(seen,pool);seen=r.seen;o.push(r.x.id)}
 if(new Set(o.slice(0,pool.length)).size!=pool.length){err('뽑기','다 돌기 전에 되풀이');break}
 if(o.some((id,i)=>{const j=o.indexOf(id,i+1);return j>0&&j-i<=Math.floor(pool.length/3)-1})){err('뽑기','너무 빨리 되풀이');break}}
{const n=rd('sw.js').match(/N = (\d+)/)[1],v=[...rd('index.html').matchAll(/\?v=(\d+)/g)];if(!v.length||v.some(m=>m[1]!=n))err('sw.js','index.html의 ?v= 번호와 다름');
 if(/["'`]daily-/.test(rd('sw.js')+rd('index.html')))err('이름','daily- 접두어는 런처가 지운다');
 for(const m of rd('sw.js').matchAll(/"\.\/([\w.-]+)"/g))if(!fs.existsSync(__dirname+'/'+m[1]))err('sw.js','없는 파일 '+m[1])}
console.log(`${X.length}편 검사, 문제 ${bad}개`);process.exit(bad?1:0);
