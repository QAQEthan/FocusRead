// The offscreen WKWebView is hidden even during playback; simulate tab visibility.
let hidden=false;
Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true});
const ui=document.documentElement.lastElementChild.shadowRoot;
const $=id=>ui.getElementById(id), click=id=>$(id).click();
const assert=(v,msg)=>{if(!v)throw Error(msg)};
const key=(key,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{key}));
const choose=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('input'))};
assert($('ink').children.length>=3,'highlight');
choose('mode','phrase');
let phrases=0,steps=0;
while(!$('msg').textContent.includes('已读完') && steps<500){
  if(!$('msg').textContent.includes('已暂停')) phrases++;
  click('next');steps++;
}
assert(steps<500,'phrase traversal');
assert(phrases===68,'original short phrases');
assert($('stats').textContent==='0 字 · 00:00','navigation does not count');
click('stats');assert(!$('summary').hidden && $('total').textContent==='0 字 · 00:00','initial totals');click('stats');
for(let i=0;i<steps;i++)click('prev');
key('ArrowRight');const first=parseInt($('stats').textContent);
assert(first>0,'right credits completed phrase');
await new Promise(r=>setTimeout(r,1100));key('ArrowLeft');
assert(parseInt($('stats').textContent)===first && !$('stats').textContent.endsWith('00:00'),'back counts time only');
key('ArrowRight');key('ArrowUp');key('ArrowDown');
assert(parseInt($('stats').textContent)===first,'speed and reread do not duplicate');
key('ArrowRight');assert(parseInt($('stats').textContent)>first,'new phrase credited');
click('prev');click('prev');
for(let pass=0;pass<2;pass++){
  choose('mode','sentence');click('next');click('next');click('next');
  const light=() => [...$('ink').children].slice(1).filter(el=>!el.style.borderBottom).map(el=>el.style.cssText).join('|');
  const before=light(),height=$('ink').firstChild.getBoundingClientRect().height;
  choose('mode','phrase');click('next');
  assert(light()===before && height>$('ink').lastChild.getBoundingClientRect().height*2,'stable wide context');
  choose('mode','sentence');for(let i=0;i<3;i++)click('prev');click('view');
}
choose('mode','phrase');
for(const mode of ['char','word','sentence','phrase']){choose('mode',mode);click('next');key('ArrowLeft');assert($('ink').children.length>=3,mode)}
click('plus');assert($('speed').textContent.startsWith('330'),'speed');
click('next');const pos=$('msg').textContent;click('view');assert(!$('paper').hidden && $('msg').textContent===pos,'immersive');
click('view');assert($('paper').hidden,'original');choose('mode','sentence');
for(let i=0;i<30&&!$('msg').textContent.includes('代码');i++)click('next');
assert($('msg').textContent.includes('代码'),'code');
for(const kind of ['代码','表格']){
  for(let i=0;i<30&&!$('msg').textContent.includes(kind);i++)click('next');
  choose('mode','char');click('prev');for(let i=0;i<30;i++)click('plus');key(' ');
  await new Promise(r=>setTimeout(r,800));
  assert($('msg').textContent.includes(kind)&&$('play').textContent.includes('播放'),'auto pause '+kind);
  choose('mode','sentence');key(' ');assert($('play').textContent.includes('暂停'),'resume');
  if(kind==='代码')key(' ');
}
window.dispatchEvent(new WheelEvent('wheel'));assert($('play').textContent.includes('播放'),'wheel');
choose('drive','hold');key(' ');key(' ','keyup');assert($('play').textContent.includes('按住'),'hold');
choose('drive','step');key(' ');assert($('play').textContent.includes('下一步'),'step');
const counted=parseInt($('stats').textContent);assert(counted>0,'completed text');
click('prev');key(' ');assert(parseInt($('stats').textContent)===counted,'reread counted once');
choose('drive','auto');choose('mode','char');for(let i=0;i<30;i++)click('plus');
const box=$('ink').lastChild.style.left;key(' ');await new Promise(r=>setTimeout(r,310));key(' ');assert(box!==$('ink').lastChild.style.left,'timer');
const stats=()=>JSON.parse(localStorage.focusReading);
key(' ');hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert($('play').textContent.includes('播放'),'hidden pause');
const saved=stats();assert(saved.ms>250 && saved.chars>counted,'timer stats');
await new Promise(r=>setTimeout(r,1100));click('stats');assert(stats().ms===saved.ms,'paused clock');
const final=$('session').textContent;
key('Escape');assert(!ui.host.isConnected,'exit');start();
const reopened=document.documentElement.lastElementChild.shadowRoot;
assert(reopened.getElementById('session').textContent==='0 字 · 00:00' && reopened.getElementById('total').textContent===final,'local persistence');
key('Escape');
let handler,store={};
const browser={action:{onClicked:{addListener(){}}},runtime:{onMessage:{addListener(fn){handler=fn}}},storage:{local:{async get(){return {...store}},async set(v){store=v}}}};
/*BACKGROUND*/
await Promise.all([1,2,3].map(n=>handler({type:'reading',chars:n,ms:n*1000})));
assert(store.totals.chars===6 && store.totals.ms===6000,'parallel tab totals');
return `WebKit checks passed: ${phrases} text groups, ${final}, persistence, concurrent updates`;
