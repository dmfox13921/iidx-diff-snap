/* Offline chart matching. DB arrays: title,mode,chart,level,easy,normal,hard,platforms,aliases,ereter */
const types=['N','H','A','L'];
const normCase=s=>String(s||'').normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');
const norm=s=>normCase(s).toLowerCase();
function lev(a,b){const u=Array.from(a),v=Array.from(b);let p=Array.from({length:v.length+1},(_,i)=>i),c=p.slice();for(let i=1;i<=u.length;i++){c[0]=i;for(let j=1;j<=v.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(u[i-1]!==v[j-1]));[p,c]=[c,p]}return p[v.length]}
class ChartMatcher{
 constructor(data){this.charts=data.charts.map((r,i)=>({id:i,title:r[0],mode:r[1],type:r[2],level:r[3],ratings:[r[4],r[5],r[6]],platforms:r[7],aliases:[...new Set(r[8].map(norm).filter(Boolean))],cases:new Set(r[8].map(normCase)),stars:r[9]}));this.index=new Map();this.buckets=new Map();for(const c of this.charts)for(const p of c.platforms)for(const lv of [0,c.level]){let k=this.key(c.mode,c.type,lv,p);if(!this.index.has(k)){this.index.set(k,new Map());this.buckets.set(k,[])}this.buckets.get(k).push(c);const ix=this.index.get(k);for(const a of c.aliases){if(!ix.has(a))ix.set(a,[]);ix.get(a).push(c)}}}
 key(m,t,l,p){return [m,t,l,p].join('|')}
 exact(text,m,t,l,p,cased=true){if(!norm(text))return{chart:null,ambiguous:false};const cs=this.index.get(this.key(m,t,l,p))?.get(norm(text))||[];if(cs.length===1)return {chart:cs[0],fuzzy:false};if(cs.length>1&&cased){const cc=cs.filter(c=>c.cases.has(normCase(text)));if(cc.length===1)return {chart:cc[0],fuzzy:false}}return {chart:null,ambiguous:cs.length>1}}
 atLevel(title,m,l,p){let hits=[];for(const t of types){const a=this.exact(title,m,t,l,p);if(a.ambiguous)return null;if(a.chart)hits.push(a.chart)}return hits.length===1?{chart:hits[0],fuzzy:true}:null}
 match(title,m,type,level,ctx,p){if(!norm(title))return null;if(level>0&&level<8)return null;if(!types.includes(type)){return level>=8?this.atLevel(title,m,level,p):null}
 const k=level>=8?level:0;let e=this.exact(title,m,type,k,p);if(e.chart)return e;if(e.ambiguous)return null;
 const pieces=title.trim().split(/\s+/);for(let j=1;j<=2&&pieces.length>j;j++){let shortened=pieces.slice(0,-j).join(' ');if(norm(shortened).length<5)continue;let h=this.exact(shortened,m,type,k,p);if(h.chart)return {chart:h.chart,fuzzy:true};}
 const all=this.exact(title,m,type,0,p);if(all.chart){if(level&&all.chart.level!==level)return null;return all}
 const evidence=k||ctx||0;const n=norm(title);if(n.length<4)return null;
 const cs=this.buckets.get(this.key(m,type,evidence,p))||[];let best=-1,second=-1,winner=null;
 for(const c of cs){let score=-1;for(const a of c.aliases){const max=Math.max(a.length,n.length);if(Math.abs(a.length-n.length)>Math.max(1,Math.floor(max*.20)))continue;score=Math.max(score,1-lev(n,a)/max)}if(score>best){second=best;best=score;winner=c}else second=Math.max(second,score)}
 const min=evidence?(n.length===4&&/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+$/u.test(n)?.75:.80):.90;
 if(!winner||best<min||second>=0&&best-second<(evidence?(n.length<=4?.20:.10):.15)){
  // An occluded or decorated long title may lose its ending. Only accept a unique, long initial phrase when an official level is available.
  if(evidence){const first=norm(pieces[0]||''),prefixes=[n,first].filter(x=>x.length>=6);let candidates=cs.filter(c=>c.aliases.some(a=>prefixes.some(p=>a.startsWith(p)&&p.length>=Math.min(9,Math.ceil(a.length*.52)))));if(candidates.length===1)return{chart:candidates[0],fuzzy:true};
   const stem=norm(pieces.slice(0,2).join(' '));if(stem.length>=8){let ranking=cs.map(c=>({chart:c,s:Math.max(...c.aliases.map(a=>{if(a.length<stem.length+1)return 0;let b=0;for(let len=Math.max(8,stem.length-1);len<=stem.length+1;len++)b=Math.max(b,1-lev(stem,a.slice(0,len))/Math.max(stem.length,len));return b}))})).sort((a,b)=>b.s-a.s);if(ranking[0]?.s>=.83&&ranking[0].s-(ranking[1]?.s||0)>=.13)return {chart:ranking[0].chart,fuzzy:true}}
   }
  return null
 }
 return {chart:winner,fuzzy:true};
 }
 rating(c,g){return c.mode==='DP'?c.ratings[1]:c.ratings[g==='EASY'?0:g==='HARD'?2:1]}
 star(c,g){return c.mode==='DP'&&c.level===12&&c.stars&&g!=='NORMAL'?c.stars[g==='EASY'?0:g==='HARD'?1:2]:null}
}
export {ChartMatcher,norm,normCase,types};
