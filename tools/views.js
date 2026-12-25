const{X,view}=require(process.argv[2]+'/data.js');const o={};for(const x of X)o[x.id]=view(x);
require('fs').writeFileSync('views.json',JSON.stringify(o));console.log(X.length,X.filter(x=>x.big).length,Math.round(X.reduce((n,x)=>n+[...x.b,...x.s,...x.q,...x.e].join('').length,0)/X.length)+'자 평균');
let T=new Set;for(const v of Object.values(o)){const z=Math.max(0,Math.floor(Math.log2(800/256/v.w))),n=2**z;for(let a=Math.floor(v.x*n);a<=Math.floor((v.x+v.w)*n);a++)for(let b=Math.floor(v.y*n);b<=Math.floor((v.y+v.h)*n);b++)if(b>=0&&b<n)T.add([z,(a%n+n)%n,b].join('/'))}
require('fs').writeFileSync('tiles.txt',[...T].join('\n'));console.log('타일',T.size)
