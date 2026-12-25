// 자료 검사: node check.js. 이야기의 꼴, 시대와 지역의 고르기, 뽑기, 번호를 확인한다.
const fs=require('fs'),rd=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),{X,pick,view}=require('./data.js');
let bad=0;const err=(w,m)=>{bad++;console.log(w,m)},ids=new Set,titles=new Set;
for(const x of X){const e=m=>err(x.id,m);
 if(ids.has(x.id))e('이름표 중복');ids.add(x.id);if(titles.has(x.title))e('제목 중복');titles.add(x.title);
 if(!/^[a-z0-9]+$/.test(x.id)||!'wk'.includes(x.k)||!Number.isFinite(x.y))e('머리 줄');
 for(const f of['tag','when','where','title'])if(!x[f])e(f+' 없음');
 if(!x.s.length)e('이야기 없음');if(!x.q.length)e('왜 없음');if(!x.b.length)e('그 전 없음');if(!x.e.length)e('그 뒤 없음');
 for(const p of[...x.b,...x.s,...x.q,...x.e,x.note||''])if(!/[.?]["”]?$/.test(p))e('문단 끝: '+p.slice(-12));
 if(!x.map?.p.some(p=>!p.t)||x.map.p.some(p=>!p.n||!(Math.abs(p.a)<=70)||!(p.o>=-200&&p.o<=180)))e('위치');
 else{const v=view(x);if(!(v.km>=x.map.w*.99&&v.km<13000))e('지도 폭 '+v.km);if(x.k=='k'&&x.id!='gold'&&x.map.p.some(p=>p.a<30||p.a>50||p.o<112||p.o>142))e('국사 지도의 곳이 너무 멀다')}
 if(x.map?.r.some(r=>r.length<2))e('길');
 if(!fs.existsSync(`${__dirname}/img/m-${x.id}.webp`))e('지도 바탕 없음');
 if(!x.era?.name||!/[.]$/.test(x.era.text||'')||x.era.text.length>130)e('시기 설명');
 if(/[—–]/.test(JSON.stringify(x)))e('긴 줄표')}
{const{PIC}=require('./pics.js');for(const x of X){const p=PIC[x.id];if(!p||!p.t||!p.by||!p.lic||!p.f||!(p.w>200)||!fs.existsSync(`${__dirname}/img/${x.id}.webp`))err(x.id,'그림')}
 for(const id in PIC)if(!ids.has(id))err(id,'이야기 없는 그림')}
for(const[k,d]of Object.entries(new Function(rd('map.js')+';return LAND')()))if(!/^(M(-?(\d+(\.\d+)?|\.\d+) -?(\d+(\.\d+)?|\.\d+)L?)+Z)+$/.test(d)||/-0?[ LZ]/.test(d))err('map.js',k+' 길');
const cnt=(xs,f)=>xs.reduce((o,x)=>(o[f(x)]=(o[f(x)]||0)+1,o),{});
for(const[k,name]of[['w','세계사'],['k','국사']]){const p=X.filter(x=>x.k==k),c=cnt(p,x=>x.tag);console.log(name,p.length+'편',JSON.stringify(c));
 if(p.length<25)err(name,'25편이 안 됨');if(p.filter(x=>x.big).length<20)err(name,'큰 사건이 20편이 안 됨');if(Object.values(c).some(n=>n>p.length*.36))err(name,'한쪽으로 치우침')}
// 뽑기: 다 돌기 전에는 되풀이가 없고, 새로 돌 때도 방금 본 것이 바로 나오지 않는다
for(const pool of[X,X.filter(x=>x.k=='w')])for(let t=0;t<200;t++){let seen=[],o=[];for(let i=0;i<pool.length*3;i++){const r=pick(seen,pool);seen=r.seen;o.push(r.x.id)}
 if(new Set(o.slice(0,pool.length)).size!=pool.length){err('뽑기','다 돌기 전에 되풀이');break}
 if(o.some((id,i)=>{const j=o.indexOf(id,i+1);return j>0&&j-i<=Math.floor(pool.length/3)-1})){err('뽑기','너무 빨리 되풀이');break}}
// 큰 사건 먼저: 처음 스무 편 가운데 큰 사건이 뚜렷이 많아야 한다
{let n=0;for(let t=0;t<300;t++){let s=[];for(let i=0;i<20;i++){const r=pick(s,X);s=r.seen;n+=r.x.big}}n/=6000;if(n<.7||n>.9)err('뽑기','큰 사건의 몫 '+n)}
{const n=rd('sw.js').match(/N = (\d+)/)[1],v=[...rd('index.html').matchAll(/\?v=(\d+)/g)];if(!v.length||v.some(m=>m[1]!=n))err('sw.js','index.html의 ?v= 번호와 다름');
 if(/["'`]daily-/.test(rd('sw.js')+rd('index.html')))err('이름','daily- 접두어는 런처가 지운다');
 for(const m of rd('sw.js').matchAll(/"\.\/([\w.-]+)"/g))if(!fs.existsSync(__dirname+'/'+m[1]))err('sw.js','없는 파일 '+m[1])}
console.log(`${X.length}편 검사, 문제 ${bad}개`);process.exit(bad?1:0);
