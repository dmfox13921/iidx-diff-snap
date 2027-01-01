import {ChartMatcher,norm,types} from './matcher-v17.js';
import {Lane,digit,templates,rowsFromBlocks,pixels,detectRows,makeAtlas,atlasText,narrowEleven} from './vision-v17.js';
const $=id=>document.getElementById(id), video=$('video'), photo=$('photo'), ctx=photo.getContext('2d',{alpha:false});
const settings={platform:'AC',mode:'SP',gauge:'NORMAL'},modeGauge={SP:'NORMAL',DP:'NORMAL'};
let matcher,ts,worker,workerTask,stream,scanMode='list',cameraMeta='',busy=false,last=null,logText='촬영 결과 없음',ready=false;
const status=t=>$('status').textContent=t;
function setBusy(v){busy=v;$('busy').hidden=!v;for(const b of document.querySelectorAll('.segment button,#start,#snap1,#snap2'))b.disabled=v;$('file').disabled=v}
for(const group of ['platform','mode','gauge'])$(group).addEventListener('click',e=>{let b=e.target.closest('button');if(!b||busy)return;const val=b.dataset.value;if(group==='mode'){modeGauge[settings.mode]=settings.gauge;settings.mode=val;settings.gauge=modeGauge[val]}else settings[group]=val;sync();if(last)render(last)});
function sync(){for(const k of ['platform','mode','gauge'])for(const b of $(k).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.value===settings[k]));$('gauge').querySelector('[data-value="EX HARD"]').hidden=settings.mode!=='DP';$('snj').textContent=settings.platform==='INF'&&settings.mode==='DP'?'SNJ@KMZS (AC 기준)':'SNJ@KMZS';updateGuide()}
function roi(){if(scanMode==='list')return [.005,.015,.995,.985];return settings.platform==='INF'?[.575,.055,.997,.908]:[.575,.155,.997,.935]}
// Keep preview and captured pixels geometrically identical regardless of screen rotation.
const CAPTURE_MAX=3072;
const ratio=()=>scanMode==='list'?.96:16/9;
function captureRect(w,h,aspect=ratio()){const width=Math.min(w,h*aspect),height=width/aspect;return {x:(w-width)/2,y:(h-height)/2,width,height}}
function updateGuide(){const a=roi(),stage=$('stage'),fw=stage.clientWidth,fh=stage.clientHeight;if(!fw||!fh)return;const aspect=ratio(),reserve=Math.min(62,Math.max(0,fh*.25)),width=Math.max(1,Math.min(fw-4,(fh-reserve-4)*aspect)),height=width/aspect,top=Math.max(reserve+height/2,fh/2);Object.assign($('viewfinder').style,{width:width+'px',height:height+'px',top:Math.min(fh-height/2,top)+'px'});Object.assign($('songGuide').style,{left:a[0]*100+'%',top:a[1]*100+'%',width:(a[2]-a[0])*100+'%',height:(a[3]-a[1])*100+'%'});$('numberGuide').hidden=scanMode!=='list';$('frameHint').textContent='가까이서 곡 목록을 촬영하세요'}
addEventListener('resize',updateGuide);video.addEventListener('loadedmetadata',updateGuide);video.addEventListener('resize',()=>{updateGuide();if(stream&&!busy)status(previewStatus())});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(updateGuide).observe($('stage'));
const abs=s=>new URL(s,location.href).href;
function previewStatus(){const r=captureRect(video.videoWidth||1,video.videoHeight||1);return '가까이서 곡 목록을 촬영하세요'+' · 카메라 '+video.videoWidth+'×'+video.videoHeight+' · 프레임 '+Math.round(r.width)+'×'+Math.round(r.height)}
async function improveTrack(track){try{const caps=track.getCapabilities?.()||{},actual=track.getSettings?.()||{};const width=Math.min(4096,caps.width?.max||actual.width||1920),height=Math.min(4096,caps.height?.max||actual.height||1920);const cons={width:{ideal:width},height:{ideal:height},frameRate:{ideal:15,max:30}};if(caps.resizeMode?.includes('none'))cons.resizeMode={ideal:'none'};if((actual.width||0)*(actual.height||0)<width*height*.80)await track.applyConstraints(cons);if(caps.focusMode?.includes('continuous'))try{await track.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch{}}catch{}}

async function init(){
 try {let [data,raw]=await Promise.all([fetch(abs('charts.json')).then(r=>{if(!r.ok)throw Error('DB 다운로드 실패');return r.json()}),fetch(abs('digit-shapes.tsv')).then(r=>{if(!r.ok)throw Error('숫자 템플릿 로딩 실패');return r.text()})]);matcher=new ChartMatcher(data);ts=templates(raw);ready=true;status('DB 준비 완료 · OCR 엔진 준비 중…');await getWorker();status('촬영 준비 완료 · 기기 내 분석');}
 catch(e){status('준비 실패: '+String(e.message||e)+' · 연결 후 새로고침하세요.')}
}
async function getWorker(){if(worker)return worker;if(workerTask)return workerTask;workerTask=(async()=>{try{worker=await Tesseract.createWorker(['eng','jpn'],1,{workerPath:abs('worker.min.js'),corePath:abs('./'),langPath:abs('./'),workerBlobURL:false,cacheMethod:'none',logger:m=>{if(!last||busy){const p=Math.round((m.progress||0)*100);if(m.status==='recognizing text')status('OCR 분석 중… '+p+'%');else status('OCR 준비 중… '+p+'%')}}});await worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});return worker}catch(e){workerTask=null;worker=null;throw e}})();return workerTask}
async function start(){if(busy)return;stop();scanMode='list';last=null;logText='촬영 결과 없음';photo.width=photo.height=1;photo.hidden=true;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('이 브라우저에서 카메라 연결을 지원하지 않습니다');stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:3840},frameRate:{ideal:15,max:30},resizeMode:{ideal:'none'}}});video.srcObject=stream;$('intro').hidden=true;$('viewfinder').hidden=false;await video.play();await improveTrack(stream.getVideoTracks()[0]);updateGuide();$('shutters').hidden=false;$('start').textContent='카메라 다시 시작';status(previewStatus())}catch(e){stop();$('intro').hidden=false;status('카메라를 열 수 없습니다. 권한을 허용하거나 사진 분석을 이용하세요.');}}
function stop(){if(stream){for(const t of stream.getTracks())t.stop();stream=null}video.srcObject=null;$('viewfinder').hidden=true;$('shutters').hidden=true}
function makeCanvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function copyImage(img,w,h){let s=Math.min(1,CAPTURE_MAX/Math.max(w,h)),c=makeCanvas(Math.round(w*s),Math.round(h*s));c.getContext('2d',{alpha:false}).drawImage(img,0,0,c.width,c.height);return c}
function captureImage(img,w,h,previewAspect=null){let sx=0,sy=0,sw=w,sh=h;if(previewAspect){const p=captureRect(w,h,previewAspect);sx=p.x;sy=p.y;sw=p.width;sh=p.height}const r=captureRect(sw,sh),scale=Math.min(1,CAPTURE_MAX/Math.max(r.width,r.height)),c=makeCanvas(Math.round(r.width*scale),Math.round(r.height*scale));let cc=c.getContext('2d',{alpha:false});cc.imageSmoothingQuality='high';cc.drawImage(img,sx+r.x,sy+r.y,r.width,r.height,0,0,c.width,c.height);return c}
async function stillCapture(track,vw,vh){if(typeof ImageCapture==='undefined')return null;let capture=new ImageCapture(track),options={};try{const p=await capture.getPhotoCapabilities();if(p.imageWidth?.max&&p.imageHeight?.max){const scale=Math.min(1,4096/Math.max(p.imageWidth.max,p.imageHeight.max));options={imageWidth:Math.round(p.imageWidth.max*scale),imageHeight:Math.round(p.imageHeight.max*scale)}}}catch{}
 let blob;try{blob=await capture.takePhoto(options)}catch{blob=await capture.takePhoto()}let bmp=await createImageBitmap(blob,{imageOrientation:'from-image'});try{const w=bmp.width,h=bmp.height;if((w>h)!==(vw>vh))return null;return captureImage(bmp,w,h,vw/vh)}finally{bmp.close()}}
async function snap(){if(busy||!video.videoWidth||!video.videoHeight)return;const vw=video.videoWidth,vh=video.videoHeight,track=stream?.getVideoTracks()[0],fallback=captureImage(video,vw,vh);let c=fallback,mode='영상 프레임';setBusy(true);status('고해상도 촬영 중…');
 try{if(track&&Math.max(fallback.width,fallback.height)<2350){let result=await Promise.race([stillCapture(track,vw,vh),new Promise(resolve=>setTimeout(()=>resolve(null),1900))]);if(result&&result.width*result.height>fallback.width*fallback.height*1.15){c=result;mode='고해상도 사진';fallback.width=fallback.height=1}else if(result){result.width=result.height=1}}}catch{}
 cameraMeta=mode+' · 입력 '+vw+'×'+vh;stop();setBusy(false);analyze(c)}
$('start').onclick=start;$('snap1').onclick=$('snap2').onclick=snap;
$('file').addEventListener('change',async e=>{if(!e.target.files?.length||busy)return;let f=e.target.files[0],url=URL.createObjectURL(f);try{let i=new Image();i.src=url;await i.decode();scanMode=i.naturalWidth/i.naturalHeight>=1.40?'full':'list';let c=copyImage(i,i.naturalWidth,i.naturalHeight);cameraMeta='사진 파일 '+i.naturalWidth+'×'+i.naturalHeight;stop();analyze(c)}catch(e){status('사진 열기 실패. JPG 또는 PNG를 사용해 주세요.')}finally{URL.revokeObjectURL(url);$('file').value=''}});
function showBase(base){photo.width=base.width;photo.height=base.height;ctx.drawImage(base,0,0);$('intro').hidden=true;photo.hidden=false;$('start').textContent='카메라 다시 시작'}
function neighbor(values,i,valid){let a,b;for(let j=i-1;j>=0&&j>=i-3;j--)if(valid(values[j])){a=values[j];break}for(let j=i+1;j<values.length&&j<=i+3;j++)if(valid(values[j])){b=values[j];break}return a!==undefined&&a===b?a:null}
async function analyze(base){if(busy)return;setBusy(true);last=null;showBase(base);const begun=performance.now();try{
 if(!ready)throw Error('DB 준비가 끝나지 않았습니다');
 const a=roi(),left=Math.floor(a[0]*base.width),top=Math.floor(a[1]*base.height),rw=Math.floor(a[2]*base.width)-left,rh=Math.floor(a[3]*base.height)-top;
 const m=settings.mode,p=m==='SP'&&settings.platform==='INF'?'inf':'ac',wk=await getWorker();
 const levelVotes=rs=>rs.map(r=>r.level||matcher.exact(r.text,m,r.color,0,p).chart?.level||0);
 const matchFor=(r,i,rs)=>{let exact=levelVotes(rs);return resolveRow(r,m,p,neighbor(exact,i,v=>v>=8)||dominantLevel(exact)||0)};
 const hits=rs=>rs.filter((r,i)=>r.level>0&&r.level<8||matchFor(r,i,rs)).length;
 async function pass(target,alternate=false){
  const s=Math.min(3.2,target/rw,2250/Math.max(rw,rh)),w=Math.round(rw*s),h=Math.round(rh*s),crop=makeCanvas(w,h),cc=crop.getContext('2d',{willReadFrequently:true});
  cc.imageSmoothingQuality='high';cc.drawImage(base,left,top,rw,rh,0,0,w,h);
  let src=cc.getImageData(0,0,w,h),px=pixels(src.data),lane=new Lane(w,h,px,settings.platform==='INF',scanMode==='list'?.20:null);let detected=detectRows(lane),useAtlas=lane.trusted&&detected.length>=4&&!(scanMode==='list'&&alternate),atlas=useAtlas?makeAtlas(lane,detected,alternate):null,ocr=makeCanvas(atlas?.w||w,atlas?.h||h),oc=ocr.getContext('2d');
  oc.putImageData(new ImageData(atlas?.data||lane.isolate(true),ocr.width,ocr.height),0,0);await wk.setParameters({tessedit_pageseg_mode:useAtlas?'6':scanMode==='list'&&target===1100?'6':'11',preserve_interword_spaces:'1'});const res=await wk.recognize(ocr,{}, {blocks:true,text:true});let rows=useAtlas?atlasText(res.data.blocks,detected,atlas.slot):rowsFromBlocks(res.data.blocks,w);
  const colors=rows.map(r=>lane.color(r.y,r.h));rows.forEach((r,i)=>{r.color=colors[i]||neighbor(colors,i,v=>types.includes(v))||'';r.level=digit(lane,r.y,r.color,ts);r.numX=lane.center(r.y);r.inferredColor=!colors[i]&&!!r.color;r.shape11=narrowEleven(lane,r.y,r.color)});
  const votes=levelVotes(rows).filter(Boolean);if(votes.filter(v=>v===11).length>=3&&votes.filter(v=>v===11).length>=votes.length*.78)for(const r of rows){if(!r.level&&r.shape11===11){const e=matcher.exact(r.text,m,r.color,0,p).chart;if(!e||e.level===11)r.level=11}}
  crop.width=crop.height=ocr.width=ocr.height=1;
  const pitch=estimatePitch(detected.length>=5?detected:rows,w);return {rows,scale:s,pitch,roiWidth:w,diag:lane.diag+' · ROI '+w+'×'+h,text:res.data.text,expected:Math.max(rows.length,detected.length),hits:hits(rows)}
 }
 let best=await pass(1350),extraLog='';
 // A second scale is beneficial only if initial matching is poor; interpolation and dark/pink digits vary by camera.
 if(best.hits<Math.max(5,best.expected*.55)){
   status('미인식 곡 보조 분석 중…');const alt=await pass(1100,true);
   if(alt.hits>best.hits){extraLog='\n\n[첫 분석]\n'+best.text;best=alt}else extraLog='\n\n[보조 분석]\n'+alt.text;
 }
 last={base,rows:best.rows,scale:best.scale,pitch:best.pitch,roiWidth:best.roiWidth,left,top,time:performance.now()-begun,diag:best.diag+' · '+cameraMeta,text:best.text+extraLog};render(last);
}catch(e){status('분석 실패: '+String(e.message||e));logText=String(e.stack||e)}finally{setBusy(false)}}
function estimatePitch(rows,w){const y=rows.map(r=>r.y).sort((a,b)=>a-b),gaps=y.slice(1).map((v,i)=>v-y[i]).filter(v=>v>w*.025&&v<w*.13).sort((a,b)=>a-b);return gaps.length?gaps[Math.floor(gaps.length*.5)]:w*.065}
function dominantLevel(v){let a=v.filter(n=>n>=8);if(a.length<3)return 0;for(let l=8;l<=12;l++)if(a.filter(n=>n===l).length>=Math.max(3,a.length*.83))return l;return 0}
function resolveRow(r,m,p,context){if(!norm(r.text))return null;let f=matcher.match(r.text,m,r.color,r.level,context,p);if(!f&&(r.level>=8||context>=8)){let lv=r.level||context;f=matcher.atLevel(r.text,m,lv,p);if(!f){const candidates=types.filter(t=>t!==r.color).map(t=>matcher.match(r.text,m,t,lv,0,p)).filter(x=>x?.chart);if(candidates.length===1)f={chart:candidates[0].chart,fuzzy:true}}}if(f&&r.inferredColor&&!r.level&&!context)f=null;return f}
function render(data){showBase(data.base);let m=settings.mode,p=m==='SP'&&settings.platform==='INF'?'inf':'ac',g=settings.gauge,count=0,unknown=0,excluded=0;
 const exactLv=data.rows.map(r=>{if(r.level>0)return r.level>=8?r.level:0;if(!r.color)return 0;return matcher.exact(r.text,m,r.color,0,p).chart?.level||0});
 let notes=[];
 for(let [i,r] of data.rows.entries()){if(r.level>0&&r.level<8){excluded++;notes.push(r.level+' | '+r.text+' (제외)');continue}const context=neighbor(exactLv,i,v=>v>=8)||dominantLevel(exactLv)||0;let f=resolveRow(r,m,p,context);if(!f?.chart||matcher.rating(f.chart,g)==null){unknown++;notes.push((r.level||'?')+' ['+(r.color||'?')+'] | '+r.text);continue}
 let c=f.chart,value=matcher.rating(c,g),star=matcher.star(c,g),fuzzy=f.fuzzy||r.inferredColor||!r.color;if(settings.platform==='INF'&&m==='DP'&&fuzzy&&r.level!==c.level){unknown++;notes.push('? | '+r.text+' (INF DP 미확정)');continue}
 const label=(fuzzy?'~':'')+value.toFixed(m==='DP'?1:2),x=data.left+(r.numX/data.scale)-Math.max(photo.width*.012,(data.roiWidth/data.scale)*.034),y=data.top+r.y/data.scale;
 let size=Math.round(Math.max(photo.width*(scanMode==='list'?.021:.014),Math.min(photo.width*(scanMode==='list'?.038:.031),data.pitch/data.scale*.57)));
 const st=star!==null?'★'+star.toFixed(1):null;
 function sizes(){ctx.font='bold '+size+'px system-ui,sans-serif';let pad=Math.max(8,size*.31);return {width:ctx.measureText(label).width+pad,starWidth:st?ctx.measureText(st).width+pad:0,gap:Math.max(5,size*.13),height:size*1.28}}
 let dims=sizes();if(st&&x<dims.width+dims.starWidth+dims.gap+4){size=Math.max(Math.round(photo.width*.011),Math.floor(size*x/(dims.width+dims.starWidth+dims.gap+4)));dims=sizes()}
 let {width,starWidth,gap,height}=dims;
 const rect=(xx,text,w,bg,fg)=>{ctx.fillStyle='#032334';ctx.fillRect(xx-2,y-height/2-2,w+4,height+4);ctx.fillStyle=bg;ctx.fillRect(xx,y-height/2,w,height);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,xx+w/2,y+1)};
 let bx=Math.max(0,x-width);rect(bx,label,width,fuzzy?'#ffbd23':'#d9cd9d','#032334');if(st&&bx-starWidth-gap>=0)rect(bx-starWidth-gap,st,starWidth,'#62d1ee','#032334');
 count++;notes.push((r.level||'?')+' ['+(r.color||'?')+'] | '+r.text+' => '+c.type+c.level+' '+c.title+' | '+label+(star!==null?' · ★'+star.toFixed(1):''))}
 let sum=settings.platform+' '+m+' '+g+' · 표시 '+count+' / 미확인 '+unknown+' / 제외 '+excluded+' · '+Math.round(data.time)+'ms';status(sum+' · 촬영 '+data.base.width+'×'+data.base.height+(settings.platform==='INF'&&m==='DP'?' · AC 참고값':''));logText='IIDX Diff Snap Web v1.7 (β) · DB 2027.01.01\n'+sum+'\n'+data.diag+' · 촬영 '+data.base.width+'×'+data.base.height+'\n\n'+notes.join('\n')+'\n\n[OCR 원본]\n'+data.text;
}
$('log').onclick=()=>{$('logText').textContent=logText;$('copyStatus').textContent='';$('logDialog').showModal()};$('closeLog').onclick=()=>$('logDialog').close();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(logText);$('copyStatus').textContent='복사 완료'}catch{$('copyStatus').textContent='텍스트를 선택하여 복사해 주세요.'}};
addEventListener('pagehide',()=>{stop();if(worker){worker.terminate();worker=null;workerTask=null}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){stop();$('intro').hidden=false;status('카메라가 일시 중단되었습니다. 다시 시작해 주세요.')}});
// Wait for the first offline bundle before invoking OCR; avoids parallel downloads.
async function boot(){
 if('serviceWorker' in navigator){
  try{
   const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
   const next=reg.installing||reg.waiting;
   if(next&&next.state!=='activated'&&next.state!=='redundant')await new Promise(resolve=>{const check=()=>{if(next.state==='activated'||next.state==='redundant'){next.removeEventListener('statechange',check);resolve()}};next.addEventListener('statechange',check);check()});
   if(!navigator.serviceWorker.controller&&reg.active)await new Promise(resolve=>{const finish=()=>{navigator.serviceWorker.removeEventListener('controllerchange',finish);resolve()};navigator.serviceWorker.addEventListener('controllerchange',finish,{once:true});setTimeout(finish,1500)});
   const cache=await caches.open('iidx-diff-snap-web-1.7-20270102');
   if(await cache.match(abs('index.html'))&&await cache.match(abs('eng.traineddata.gz'))&&await cache.match(abs('jpn.traineddata.gz')))document.documentElement.dataset.offline='ready';
   else document.documentElement.dataset.offline='unavailable';
  }catch{document.documentElement.dataset.offline='unavailable'}
 }
 await init();
 if(worker&&document.documentElement.dataset.offline==='ready'&&!busy&&!last)status('촬영 준비 완료 · 오프라인 사용 준비 완료');
}
sync();boot();
