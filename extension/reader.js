(async () => {
  if (globalThis.focusReadExit) return globalThis.focusReadExit();
  const ext = typeof browser !== 'undefined' && browser.storage?.local;
  const opt = {mode:'phrase', speed:300, shade:36, color:'#ffb51f', drive:'auto'};
  try { Object.assign(opt, ext ? (await ext.get('prefs')).prefs : JSON.parse(localStorage.focusPrefs || '{}')); } catch {}
  function save(){try {if(ext) ext.set({prefs:opt}); else localStorage.focusPrefs=JSON.stringify(opt)} catch {}}
  const candidates = [...document.querySelectorAll('#js_content,#content_views,.markdown-body,.RichText,.entry-content,.theme-doc-markdown,article,[role=main],main,.post-content,.article-content')];
  const score = el => el.innerText.trim().length / (el.matches('main,[role=main]') ? 2 : 1);
  const root = candidates.filter(el=>el.offsetWidth && score(el)>40).sort((a,b)=>score(b)-score(a))[0] || document.body;
  const skip = 'script,style,noscript,nav,aside,footer,button,input,textarea,select,form,dialog,[hidden],[aria-hidden=true],[contenteditable=true],.toc,.comments,.advertisement,[role=navigation]';
  const special = 'pre,figure,table,svg,canvas,video,math,img,.katex-display';
  const blocks = [];
  let current;
  function scan(el){
    if(el.matches(skip)) return;
    const css = getComputedStyle(el);
    if(css.display==='none'||css.visibility==='hidden') return;
    if(el.matches(special)){
      const box=el.getBoundingClientRect();
      if(box.width>55 && box.height>18){
        blocks.push({el,kind:el.matches('pre')?'代码':el.matches('table')?'表格':'图示',text:el.innerText||el.textContent||el.alt||''}); current=null;
      }
      return;
    }
    const boundary=!['inline','contents','inline-block'].includes(css.display);
    if(boundary) current=null;
    for(const n of el.childNodes){
      if(n.nodeType===1){if(n.tagName==='BR') current=null; else scan(n)}
      if(n.nodeType!==3 || (!current && !n.data.trim())) continue;
      if(!current){current={el:n.parentElement,text:'',nodes:[]}; blocks.push(current)}
      current.nodes.push({node:n,start:current.text.length}); current.text+=n.data;
    }
    if(boundary) current=null;
  }
  scan(root);
  if(!blocks.length){alert('没有找到可读正文，请在文章加载完成后重试。');return}
  const host=document.createElement('div');
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;display:block!important';
  const ui=host.attachShadow({mode:'open'});
  ui.innerHTML=`<style>
    *{box-sizing:border-box} [hidden]{display:none!important}
    #paper,#ink{position:absolute;inset:0;overflow:hidden}#paper{background:#f8f7f1;overflow:auto;pointer-events:auto;overscroll-behavior:contain;color:#20332f;font:19px/2 system-ui;scroll-padding:90px 0 170px}
    article{max-width:760px;margin:auto;padding:9vh 26px 55vh;overflow-wrap:anywhere}article>*{margin:0 0 1.15em;white-space:pre-wrap}article h2{line-height:1.5;margin-top:1em}pre{font:15px/1.7 monospace;background:#193331;color:#edf7f4;padding:20px;border-radius:14px}img{max-width:100%}table{border-collapse:collapse;font-size:15px}td,th{padding:8px;border:1px solid #aabbaf}
    #ink i{position:absolute;border-radius:4px}#dock{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);width:max-content;max-width:96vw;pointer-events:auto;color:white;font:14px/1.5 system-ui;filter:drop-shadow(0 7px 18px #09251f38)}
    #row,#extra{display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap;background:#142f2c;border-radius:21px;padding:10px 13px;overflow:hidden;position:relative}#extra{margin-bottom:6px;padding:14px;gap:14px}label{display:flex;gap:6px;align-items:center}
    button,select{appearance:none;font:inherit;color:inherit;background:transparent;border:none;border-radius:10px;padding:7px 9px;cursor:pointer}select{background:#284340}option{color:#152e2a;background:white}button:hover{background:#ffffff24}#play{background:#a0eed2;color:#14332c;font-weight:700;min-width:72px}input{accent-color:#97e2c9;width:92px}input[type=color]{width:31px;border:none;background:none}#msg{width:fit-content;margin:0 auto 7px;background:#142f2ceF;padding:5px 13px;border-radius:15px;font-size:12px;color:#e5f5ee}#line{position:absolute;height:3px;background:#89eac9;bottom:0;left:0}#speed{font-size:13px;font-variant-numeric:tabular-nums}#view{color:#a6f2d6}
    #summary{margin:0 auto 7px;padding:16px 20px;background:#fcfff9;color:#183c35;border-radius:18px;width:340px;max-width:94vw;font-variant-numeric:tabular-nums}
    #summary div{display:flex;justify-content:space-between;margin:7px 0}#summary small{display:block;color:#526d65;border-top:1px solid #dde7de;padding-top:9px}#stats{font-size:12px;color:#aff2d4;font-variant-numeric:tabular-nums;background:#254841}
    </style><section id="paper" hidden><article></article></section><div id="ink"></div>
    <div id="dock"><div id="msg"></div><section id="summary" hidden><b>阅读统计</b><div>本次跟读<strong id="session"></strong></div><div>本地累计<strong id="total"></strong></div><small>→ 计入刚读完的文字，← 回看不加字。重读不重复计字。手动跟读每步最多计时 30 秒，切到后台即停。</small></section><div id="extra" hidden>
    <label>推进<select id="drive"><option value="auto">自动 ▾</option><option value="hold">按住空格</option><option value="step">手动单步</option></select></label>
    <label>周围变暗<input id="shade" type="range" min="0" max="80"></label><label>高亮<input type="color" id="color"></label><button id="again">↺ 重读本句</button></div>
    <div id="row"><button id="view"></button><button id="stats" title="查看阅读统计" aria-expanded="false"></button><button id="prev" title="上一个（←）">◀</button><button id="play"></button><button id="next" title="下一个（→）">▶</button>
    <select id="mode" aria-label="阅读单位"><option value="char">逐字 ▾</option><option value="word">逐词 ▾</option><option value="phrase">意群 ▾</option><option value="sentence">逐句 ▾</option></select>
    <button id="minus" title="减速">−</button><span id="speed"></span><button id="plus" title="加速">＋</button><button id="more" title="设置">设置</button><button id="close" title="退出（Esc）">✕</button><div id="line"></div></div></div>`;
  document.documentElement.append(host);
  const $=id=>ui.getElementById(id), paper=$('paper'), ink=$('ink');
  const sentence=new Intl.Segmenter('zh',{granularity:'sentence'}), word=new Intl.Segmenter('zh',{granularity:'word'}), glyph=new Intl.Segmenter('zh');
  const latin=/[A-Za-z0-9]+(?:[./_+#:-][A-Za-z0-9]+)*(?:\(\))?/g;
  function tokens(s){
    if(opt.mode==='sentence') return [[0,s.length]];
    const out=[];
    function add(a,z){
      const v=s.slice(a,z), last=out.at(-1);
      if(last && /^[\s\p{P}]+$/u.test(v)) last[1]=z;
      else if(v.trim()) out.push([a,z]);
    }
    if(opt.mode==='char'){for(const g of glyph.segment(s)) add(g.index,g.index+g.segment.length);return out}
    let pos=0;
    function gap(end){for(const g of word.segment(s.slice(pos,end))) add(pos+g.index,pos+g.index+g.segment.length)}
    for(const m of s.matchAll(latin)){gap(m.index);add(m.index,m.index+m[0].length);pos=m.index+m[0].length} gap(s.length);
    if(opt.mode==='word')return out;
    const groups=[];let size=0;
    for(const [a,z] of out){
      const n=cost(s.slice(a,z)), prev=groups.at(-1);
      if(!prev || size+n>9 || size>=7 || /[，。；：、,;:!?！？]\s*$/.test(s.slice(prev[0],prev[1]))){groups.push([a,z]);size=n}
      else {prev[1]=z;size+=n}
    }
    return groups;
  }
  function cost(s){return (s.match(latin)||[]).length*2+(s.replace(latin,'').match(/[^\s\p{P}]/gu)||[]).length}
  let units=[], index=0, playing=false, timer, frame, immersive=false, finished=false;
  const session={chars:0,ms:0}, sent={chars:0,ms:0};
  let base=null, since=null, manualUntil=null, failed=false, revision=0;
  function elapsed(now){return since===null?0:Math.max(0,Math.min(now,manualUntil??Infinity)-since)}
  function format(chars,ms){
    const seconds=Math.floor(ms/1000), pad=n=>String(n).padStart(2,'0');
    const hours=seconds>=3600?Math.floor(seconds/3600)+':':'';
    return `${chars.toLocaleString()} 字 · ${hours}${pad(Math.floor(seconds/60)%60)}:${pad(seconds%60)}`;
  }
  function renderStats(){
    const ms=session.ms+elapsed(performance.now());
    $('stats').textContent=$('session').textContent=format(session.chars,ms);
    $('total').textContent=failed?'存储不可用':base?format(base.chars+session.chars,base.ms+ms):'读取中…';
  }
  async function flush(refresh=false){
    const chars=session.chars-sent.chars,ms=session.ms-sent.ms;
    if(!refresh&&!chars&&!ms)return;
    const id=++revision,snapshot={...session};Object.assign(sent,snapshot);
    try{
      let total;
      if(ext) total=await browser.runtime.sendMessage({type:'reading',chars,ms});
      else {
        total=JSON.parse(localStorage.focusReading||'{"chars":0,"ms":0}');
        total.chars+=chars;total.ms+=ms;localStorage.focusReading=JSON.stringify(total);
      }
      if(id===revision)base={chars:total.chars-snapshot.chars,ms:total.ms-snapshot.ms};
    }catch{sent.chars-=chars;sent.ms-=ms;failed=true}
    renderStats();
  }
  function clock(active,deadline=null){
    const now=performance.now();
    session.ms+=elapsed(now);
    manualUntil=deadline;
    since=active?now:null;
    if(!active||session.ms-sent.ms>=5000)flush();
    renderStats();
  }
  function credit(){
    const {b,a,z}=units[index];if(b.kind||finished)return;
    b.seen??=new Uint8Array(b.text.length);
    for(const match of b.text.slice(a,z).matchAll(/[\p{L}\p{N}]/gu)){
      const pos=a+match.index;
      if(!b.seen[pos]){b.seen[pos]=1;session.chars++}
    }
  }
  function step(dir=1){
    if(document.hidden)return stop();
    if(dir>0)credit();
    advance(false,dir,true);
  }
  const ticker=setInterval(()=>{
    if(since===null)return;
    if(document.hidden || (manualUntil!==null && performance.now()>=manualUntil))return stop();
    clock(true,manualUntil);
  },1000);
  flush(true);
  function split(){
    const old=units[index];units=[];
    let previous=null;
    for(const b of blocks){
      if(b.kind){previous=null;units.push({b,a:0,z:0});continue}
      for(const {segment:s,index:l} of sentence.segment(b.text)){
        if(!s.trim())continue;
        const line={b,l,r:l+s.length,previous};
        if(previous)previous.next=line;
        previous=line;
        for(const [a,z] of tokens(s)) units.push({b,a:a+l,z:z+l,l,line});
      }
    }
    index=old?Math.max(0,units.findIndex(u=>u.b===old.b && (u.b.kind||u.z>old.a))):0;
  }
  function buildPaper(){
    for(const b of blocks){
      const h=b.el.closest('h1,h2,h3,h4,h5,h6');
      let el=document.createElement(h?'h2':b.kind?'pre':'p');
      el.textContent=b.text;
      if(b.kind==='表格'){
        el=document.createElement('table');
        for(const row of b.el.rows){const tr=el.insertRow();for(const cell of row.cells) tr.insertCell().textContent=cell.innerText}
      }
      if(b.kind==='图示'){
        const img=b.el.matches('img')?b.el:b.el.querySelector('img');
        if(img?.currentSrc && /^(https?:|data:image\/|blob:|file:)/i.test(img.currentSrc)){el=document.createElement('img');el.src=img.currentSrc;el.alt=img.alt}
        else el.textContent='图示 · 请切回原网页查看';
      }
      paper.firstElementChild.append(el);b.copy=el;
    }
  }
  function nodes(b){return immersive?[{node:b.copy.firstChild,start:0}]:b.nodes}
  function range(b,a,z){
    const list=nodes(b), start=list.findLast(t=>t.start<=a),end=list.findLast(t=>t.start<z)||start;
    if(!start.node.isConnected || end.node.length<z-end.start) throw Error('changed');
    const r=new Range();r.setStart(start.node,a-start.start);r.setEnd(end.node,z-end.start);return r;
  }
  function rect(box,style){
    const el=document.createElement('i');el.style.cssText=`left:${box.left-2}px;top:${box.top-2}px;width:${box.width+4}px;height:${box.height+4}px;${style}`;ink.append(el);
  }
  function draw(follow=false){
    const {b,a,z,line}=units[index];ink.replaceChildren();
    try{
      const focus=b.kind?(immersive?b.copy:b.el):range(b,a,z);
      let box=focus.getBoundingClientRect();
      if(follow && (box.top<innerHeight*.18 || box.bottom>innerHeight*.68)){
        let sc=immersive?paper:b.el.parentElement;
        while(sc && sc!==paper && !(sc.scrollHeight>sc.clientHeight && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc=sc.parentElement;
        (sc||window).scrollBy({top:box.top-innerHeight*(b.kind ? .21 : .39),behavior:'instant'});box=focus.getBoundingClientRect();
      }
      if(box.bottom<0||box.top>innerHeight)return;
      // Keep the light context stable as the dark cue moves within a sentence.
      const context=b.kind?[focus]:[line.previous,line,line.next].filter(Boolean).map(t=>range(t.b,t.l,t.r));
      const boxes=context.map(t=>t.getBoundingClientRect());
      const left=Math.min(...boxes.map(q=>q.left)),top=Math.min(...boxes.map(q=>q.top));
      const area={left,top,width:Math.max(...boxes.map(q=>q.right))-left,height:Math.max(...boxes.map(q=>q.bottom))-top};
      rect(area,`box-shadow:0 0 0 200vmax rgba(7,17,20,${opt.shade/100});outline:5px solid transparent`);
      if(b.kind) rect(area,`outline:3px solid ${opt.color}`);
      else {
        for(const part of context)for(const q of part.getClientRects())rect(q,`background:${opt.color}32`);
        for(const q of focus.getClientRects())rect(q,`background:${opt.color}80;border-bottom:2px solid ${opt.color}`);
      }
    } catch {stop();$('msg').textContent='正文已变化，请退出后重新开启'}
  }
  function update(){
    const u=units[index], pct=Math.round((index+1)*100/units.length);
    $('line').style.width=pct+'%';$('view').textContent=immersive?'← 原网页':'沉浸阅读';
    $('speed').textContent=opt.speed+' 字/分';
    $('play').textContent=finished?'重读':playing?'Ⅱ 暂停':opt.drive==='step'?'下一步':opt.drive==='hold'?'按住 ▶':'▶ 播放';
    $('msg').textContent=pct+'%  ·  '+(finished?'已读完':u.b.kind?u.b.kind+' · 已暂停，继续时进入下文':playing?'跟读中 · 空格暂停':opt.drive==='hold'?'按住空格跟读，松开暂停':opt.drive==='step'?'空格前进 · ← 回退':'空格播放 · 点击正文定位 · R 重读本句');
  }
  function stop(){clearTimeout(timer);playing=false;clock(false);update()}
  function show(){
    clearTimeout(timer);const {b,a,z}=units[index];if(b.kind) playing=false;
    const deadline=playing||b.kind?null:manualUntil;
    clock(playing||deadline!==null,deadline);update();draw(true);
    if(playing){
      const s=b.text.slice(a,z).trim(), delay=60000*Math.max(1,cost(s))/opt.speed;
      timer=setTimeout(()=>{if(document.hidden)return stop();credit();advance(true)},delay+(/[。！？.!?]$/.test(s)?400:/[，,;；:：]$/.test(s)?180:0));
    }
  }
  function advance(run=false,dir=1,manual=false){
    if(index+dir>=units.length){finished=true;stop();return}
    if(!run){clock(false);if(manual)manualUntil=performance.now()+30000}
    index=Math.max(0,index+dir);finished=false;playing=run;show();
  }
  function play(){
    if(playing)return stop();
    if(finished){index=0;finished=false;if(opt.drive==='step'){manualUntil=performance.now()+30000;show();return}}
    else if(opt.drive==='step')return step();
    else if(units[index].b.kind)return advance(true);
    playing=true;show();
  }
  function again(){const u=units[index];while(index && units[index-1].b===u.b && units[index-1].l===u.l) index--;finished=false;show()}
  function speed(delta){opt.speed=Math.min(1200,Math.max(60,opt.speed+delta));save();show()}
  function toggle(){
    if(!blocks[0].copy) buildPaper();
    immersive=!immersive;paper.hidden=!immersive;show();
  }
  const events=new AbortController();
  function on(el,type,fn){el.addEventListener(type,fn,{capture:true,signal:events.signal})}
  function exit(){clearInterval(ticker);clock(false);clearTimeout(timer);cancelAnimationFrame(frame);events.abort();host.remove();delete globalThis.focusReadExit}
  globalThis.focusReadExit=exit;
  split();if(!units.length){exit();return}
  $('stats').onclick=()=>{
    $('stats').blur();$('summary').hidden=!$('summary').hidden;
    $('stats').setAttribute('aria-expanded',String(!$('summary').hidden));
    if(!$('summary').hidden)flush(true);
  };
  for(const k of ['drive','mode','shade','color']){
    $(k).value=opt[k];$(k).oninput=e=>{
      opt[k]=e.target.value;if(k==='mode')split();if(k==='drive')stop();save();show();
    };$(k).onchange=e=>e.target.blur();
  }
  for(const [id,fn] of Object.entries({close:exit,view:toggle,prev:()=>advance(false,-1),next:()=>advance(),again,minus:()=>speed(-30),plus:()=>speed(30),more:()=>{$('extra').hidden=!$('extra').hidden},play:()=>{if(opt.drive!=='hold')play()}})){
    $(id).onclick=e=>{e.currentTarget.blur();fn()};
  }
  $('play').onpointerdown=e=>{if(opt.drive==='hold'){e.currentTarget.setPointerCapture(e.pointerId);play()}};
  $('play').onlostpointercapture=()=>{if(opt.drive==='hold')stop()};
  on(window,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.isComposing)return;
    const target=ui.activeElement||e.target;
    if(e.key!=='Escape' && (target.isContentEditable||target.closest?.('textarea,select,input,button,[role=textbox]'))) return;
    const act={Escape:exit,' ':play,ArrowRight:()=>step(1),ArrowLeft:()=>step(-1),ArrowUp:()=>speed(30),ArrowDown:()=>speed(-30),r:again,R:again}[e.key];
    if(e.repeat && (e.key==='ArrowRight'||e.key==='ArrowLeft')){
      e.preventDefault();e.stopImmediatePropagation();advance(false,e.key==='ArrowRight'?1:-1);return;
    }
    if(act){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||e.key.startsWith('Arrow'))act()}
  });
  on(window,'keyup',e=>{if(e.key===' ' && opt.drive==='hold')stop()});
  function locate(e){
    if(e.target.closest('a,button,input,select,textarea,[contenteditable=true]')||!getSelection().isCollapsed)return;
    if((e.currentTarget===paper)!==immersive)return;
    const pos=document.caretPositionFromPoint?.(e.clientX,e.clientY,{shadowRoots:[ui]});
    const fallback=document.caretRangeFromPoint?.(e.clientX,e.clientY);
    let node=pos?.offsetNode||fallback?.startContainer,offset=pos?.offset??fallback?.startOffset;
    let block, at;
    for(const b of blocks){
      if(b.kind)continue;
      const t=nodes(b).find(v=>v.node===node);
      if(t){block=b;at=t.start+offset;break}
    }
    if(!block && immersive){
      block=blocks.find(b=>!b.kind && b.copy===e.target);if(!block)return;
      at=0;for(const u of units)if(u.b===block && [...range(block,u.a,u.z).getClientRects()].some(q=>e.clientY>=q.top&&e.clientY<=q.bottom&&e.clientX>=q.left&&e.clientX<=q.right)){at=u.a;break}
    }
    if(!block)return;
    const i=units.findIndex(u=>u.b===block && u.z>Math.min(at,block.text.trimEnd().length-1));
    if(i>=0){if(!playing)clock(false);index=i;finished=false;show()}
  }
  on(root,'click',locate);on(paper,'click',locate);
  function redraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw())}
  on(window,'scroll',redraw);on(paper,'scroll',redraw);on(window,'resize',redraw);
  on(window,'wheel',stop);on(window,'touchmove',stop);on(window,'blur',e=>{if(e.target===window)stop()});
  on(document,'visibilitychange',()=>{if(document.hidden)stop()});on(window,'pagehide',exit);
  show();
})();
