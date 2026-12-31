(() => {
  'use strict';
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const portrait = matchMedia('(max-aspect-ratio:6/5),(max-width:680px)');
  const quiet = matchMedia('(prefers-reduced-motion:reduce)');
  const page = document.body.dataset.page;
  // CJK glyphs may round to whole pixels on Windows at small landscape sizes.
  const caption = $('.simulation-caption');
  if(caption){
    const line=caption.parentElement;
    const fitCaption=()=>{
      const width=caption.offsetWidth;
      if(width)caption.style.transform='scaleX('+Math.min(1,line.clientWidth/width)+')';
    };
    fitCaption();
    if(window.ResizeObserver)new ResizeObserver(fitCaption).observe(line);
    else window.addEventListener('resize',fitCaption);
    document.fonts?.ready.then(fitCaption);
  }
  const visible = el => !!el?.getClientRects().length;
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const icon = name => {
    const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
    el.setAttribute('class','icon');
    el.setAttribute('aria-hidden','true');
    el.setAttribute('viewBox','0 0 24 24');
    const use = document.createElementNS(el.namespaceURI,'use');
    use.setAttribute('href','#i-'+name);
    el.appendChild(use);
    return el;
  };
  const labelOf = el => el.dataset.title || $('img',el)?.alt || el.getAttribute('aria-label') || '图片';
  const scrollStyle = () => quiet.matches?'instant':'smooth';
  const status = $('.toast');
  let clearStatus;
  function toast(words,ok=true) {
    status.replaceChildren(...(ok?[icon('Check')]:[]),document.createTextNode(words));
    status.classList.add('visible');
    clearTimeout(clearStatus);
    clearStatus=setTimeout(()=>status.classList.remove('visible'),2200);
  }

  /* Vehicle cues follow the whole project, not each photo. */
  const hint=$('.hint');
  let over=null, hoverTimer, rafTip, point, keyboard=false;
  function hideTip() {
    clearTimeout(hoverTimer); cancelAnimationFrame(rafTip);
    over?.classList.remove('showing-project','inspecting');
    hint.classList.remove('visible'); over=null;
  }
  function placeTip() {
    if(!over || !point)return;
    const w=hint.offsetWidth, h=hint.offsetHeight;
    let x=point.x+14, y=point.y+19;
    if(x+w+10>innerWidth) x=point.x-w-13;
    if(y+h+10>innerHeight) y=point.y-h-16;
    if(hint.classList.contains('project-hint')){
      const r=over.getBoundingClientRect();
      const gap=clamp(innerWidth*.01,7,20);
      x=Math.min(innerWidth-gap, r.right-gap)-w;
      y=Math.max(9,r.top+gap);
      if(x<r.left+gap)x=r.left+gap;
      if(over.id==='e-series-group'){
        const title=$('#piece-33 span').getBoundingClientRect();
        if(x<title.right+gap/2)y=title.bottom+gap*.48;
      }
      if(over.id==='orion-group'){
        const title=$('#piece-13 span').getBoundingClientRect();
        if(x<title.right+gap/2){
          const left=$('#piece-10 span').getBoundingClientRect().right;
          const between=(left+title.left-w)/2;
          if(between>left+4)x=between;
          else y=r.bottom-gap-h;
        }
      }
    }else if(over.matches('.deck [data-zoom],.works [data-zoom]')){
      const r=over.getBoundingClientRect();
      const mid=r.left+(r.width-w)/2;
      const candidates=[[mid,r.top-h-6],[mid,r.bottom+6],[r.left-w-8,r.top+(r.height-h)/2],[r.right+8,r.top+(r.height-h)/2]];
      const avoid=$$('.board .copy span,.page-bar :is(a,button),.works :is(h2,h3,span)').filter(visible).map(n=>n.getBoundingClientRect());
      const room=candidates.find(([l,t])=>l>7 && t>7 && l+w<innerWidth-7 && t+h<innerHeight-7 &&
        !avoid.some(k=>k.left<l+w+1 && k.right>l-1 && k.top<t+h+2 && k.bottom>t-2));
      [x,y]=room||[mid,r.bottom-h-9];
    }else if(keyboard){
      const r=over.getBoundingClientRect();
      x=r.left+(r.width-w)/2;
      y=r.bottom+9+h<innerHeight?r.bottom+9:r.top-h-9;
      if(y<0)y=r.top+10;
    }
    hint.style.left=Math.round(clamp(x,9,innerWidth-w-9))+'px';
    hint.style.top=Math.round(clamp(y,9,innerHeight-h-9))+'px';
  }
  function showTip(el,e,key=false) {
    if(!el || el.closest('dialog') || (el.disabled===true) || (portrait.matches&&window.parent!==window))return;
    if(!key && el.classList.contains('featured') && !e.target.closest('.feature-title'))return;
    if (over===el && keyboard===key) return;
    hideTip();over=el;keyboard=key;
    point={x:e.clientX||0,y:e.clientY||0};
    const isPhoto=el.hasAttribute('data-zoom');
    const text=el.dataset.tip || (isPhoto?'放大查看 · '+labelOf(el):'');
    if(!text){hideTip();return}
    const project=page==='ninebot' && el.matches('.deck .card-link');
    let glyph='ChevronRight';
    if(isPhoto)glyph='ZoomIn';
    if(el.hasAttribute('data-parent'))glyph='ChevronLeft';
    if(el.hasAttribute('data-video'))glyph='Play';
    if(el.hasAttribute('download'))glyph='Download';
    if(el.classList.contains('jump-menu'))glyph='Grid2x2';
    if(el.hasAttribute('data-copy'))glyph='Copy';
    if(el.getAttribute('href')?.startsWith('tel:'))glyph='Phone';
    if(el.getAttribute('href')?.startsWith('mailto:'))glyph='Mail';
    hoverTimer=setTimeout(()=>{
      if(over!==el || !visible(el))return;
      hint.classList.toggle('project-hint',project);
      if(project)el.classList.add('showing-project');
      if(isPhoto)el.classList.add('inspecting');
      const words=document.createTextNode(text);
      if(glyph==='ChevronRight')hint.replaceChildren(words,icon(glyph));
      else hint.replaceChildren(icon(glyph),words);
      placeTip();hint.classList.add('visible');
    },key?60:isPhoto?230:125);
  }
  const tipTarget=target=>target.closest?.('[data-tip],[data-zoom]');
  // Moving between pages can put a photo under a stationary pointer. Wait for intent.
  document.addEventListener('pointerout',e=>{
    if(over && (!over.contains(e.relatedTarget) || (over.classList.contains('featured') && !e.relatedTarget?.closest?.('.feature-title'))))hideTip();
  });
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!fine.matches||e.buttons)return;
    const target=tipTarget(e.target);
    if(target && (target!==over||keyboard))showTip(target,e);
    if(!over || keyboard)return;
    point={x:e.clientX,y:e.clientY};
    if(hint.classList.contains('visible')&&!hint.classList.contains('project-hint')&&!over.matches('.deck [data-zoom],.works [data-zoom]')){
      cancelAnimationFrame(rafTip);
      rafTip=requestAnimationFrame(placeTip);
    }
  },{passive:true});
  document.addEventListener('focusin',e=>{
    const el=tipTarget(e.target);
    if(el && el.matches(':focus-visible') && fine.matches)showTip(el,e,true);
  });
  document.addEventListener('focusout',()=>{if(keyboard)hideTip()});
  ['pointerdown','scroll','pointercancel','visibilitychange'].forEach(t=>document.addEventListener(t,hideTip,{capture:true,passive:true}));
  ['blur','resize','pagehide'].forEach(t=>window.addEventListener(t,hideTip));
  const updateHeader=()=>document.body.classList.toggle('has-scrolled',window.scrollY>5);
  window.addEventListener('scroll',updateHeader,{passive:true});
  updateHeader();

  const sections=$('#sections'),box=$('#lightbox'),reading=$('.reading');
  const trigger=$('.jump-menu'), frame=$('.viewport'), expand=$('.expand');
  let modal=null,source=null,pushed=false,closing=false;
  function menuPosition() {
    if(!sections || portrait.matches || !trigger || !sections.open)return;
    const r=trigger.getBoundingClientRect();
    const y=Math.max(10,Math.min(r.bottom+11,innerHeight-sections.offsetHeight-12));
    sections.style.setProperty('--popup-top',y+'px');
    sections.style.setProperty('--popup-right',Math.max(12,innerWidth-r.right)+'px');
  }
  function show(d,el,replace=false){
    hideTip();
    if(modal && modal!==d)modal.close();
    if(!modal)source=el;
    modal=d;
    document.body.classList.add('modal-open');
    trigger?.setAttribute('aria-expanded',String(d===sections));
    if(d===sections){
      $$('img[data-src]',d).forEach(i=>{i.src=i.dataset.src;i.removeAttribute('data-src')});
    }
    if(!d.open){
      if(d.showModal)d.showModal();
      else d.setAttribute('open','');
    }
    d.scrollTop=0;
    if(d===sections)menuPosition();
    if(!replace && !pushed) {
      try{
        history.pushState({...history.state,overlay:page},'');
        pushed=true;
      }catch(_){}
    }
    // Keep keyboard focus inside the native dialog.
    const close=$('.dismiss,form button',d);
    close?.focus({preventScroll:true});
  }
  function finish(){
    const d=modal;
    if(!d)return;
    modal=null;
    if(d===box)releaseMedia();
    if(d.open){
      if(d.close)d.close();else d.removeAttribute('open');
    }
    trigger?.setAttribute('aria-expanded','false');
    document.body.classList.remove('modal-open');
    if(visible(source)) source.focus({preventScroll:true});
    source=null;
    hideTip();
  }
  function dismiss(){
    if(!modal || closing)return;
    finish();
    if(pushed && history.state?.overlay===page){
      pushed=false;closing=true;
      history.back();
      setTimeout(()=>{closing=false},180);
    }
  }
  window.addEventListener('popstate',()=>{
    closing=false;pushed=false;
    if(modal)finish();
    if(history.state?.overlay===page){
      // Forward navigation should never reopen or auto-play an old media item.
      try{history.replaceState({page},'')}catch(_){}
    }
  });
  window.addEventListener('pagehide',()=>{if(modal)finish()});
  window.addEventListener('pageshow',()=>{
    updateHeader();
    hideTip();
    if(!modal&&history.state?.overlay===page){
      try{history.replaceState({page},'')}catch(_){}
      pushed=false;
    }
  });
  for(const d of $$('dialog')){
    d.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
    d.addEventListener('click',e=>{
      const rc=d.getBoundingClientRect();
      if(e.target===d && (e.clientX<rc.left || e.clientX>rc.right || e.clientY<rc.top || e.clientY>rc.bottom))dismiss();
    });
    $('.dismiss',d)?.addEventListener('click',dismiss);
    $('form[method="dialog"]',d)?.addEventListener('submit',e=>{e.preventDefault();dismiss()});
  }
  trigger?.addEventListener('click',()=>show(sections,trigger));
  $('.read')?.addEventListener('click',()=>show(reading,trigger,true));
  function setExpanded(enable){
    if(!frame || !expand)return;
    frame.classList.toggle('expanded',enable);
    expand.setAttribute('aria-pressed',String(enable));
    expand.replaceChildren(icon(enable?'Minimize2':'Maximize2'),document.createTextNode(enable?'还原版面':'放大版面'));
    $('.expand-exit')?.remove();
    if(enable){
      const exit=document.createElement('button');
      exit.className='expand-exit';exit.type='button';
      exit.append(icon('Minimize2'),document.createTextNode('还原版面'));
      exit.addEventListener('click',()=>setExpanded(false));
      frame.after(exit);
    }
    frame.scrollTo(0,0);
  }
  expand?.addEventListener('click',()=>{dismiss();setExpanded(!frame.classList.contains('expanded'))});
  const updateLayout=()=>{
    if(portrait.matches && frame?.classList.contains('expanded'))setExpanded(false);
    if(modal===sections)menuPosition();
    if(modal===box)layoutPhoto();
  };
  window.addEventListener('resize',updateLayout);
  portrait.addEventListener?.('change',updateLayout);

  function plainClick(e){return !e.defaultPrevented && e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey}
  // Save a parent's scroll position for a return via its visible back button.
  const parentLink=$('[data-parent]');
  let from=null;
  const storeKey='portfolio:last:' + location.pathname.split('/').slice(-2,-1)[0];
  try{
    const rec=JSON.parse(sessionStorage.getItem(storeKey)||'null');
    if(rec?.to===location.href && parentLink?.href===rec.from)from=rec;
    if(rec?.to===location.href && rec.restore && (!performance.getEntriesByType('navigation')[0] || performance.getEntriesByType('navigation')[0].type==='navigate')){
      requestAnimationFrame(()=>{window.scrollTo(0,rec.y);updateHeader()});
    }
    sessionStorage.removeItem(storeKey);
  }catch(_){}
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || !plainClick(e) || a.target || a.hasAttribute('download') || !/\.html$/.test(a.getAttribute('href')))return;
    if(modal===sections){
      finish();
      if(pushed){
        try{history.replaceState({page},'')}catch(_){}
        pushed=false;
        e.preventDefault();location.replace(a.href);return;
      }
    }
    if(a===parentLink && from && history.length>1){
      e.preventDefault();
      history.back();
      return;
    }
    try{
      const key=storeKey+':y:'+location.pathname;
      sessionStorage.setItem(key,String(scrollY));
      const restore=a===parentLink;
      sessionStorage.setItem(storeKey,JSON.stringify({from:location.href,to:a.href,restore,y:restore?Number(sessionStorage.getItem(storeKey+':y:'+new URL(a.href).pathname)||0):scrollY}));
    }catch(_){}
  });
  async function copyData(btn) {
    const value=btn.dataset.copy;
    let ok=false;
    try{await navigator.clipboard.writeText(value);ok=true}catch(_){
      const field=document.createElement('textarea');
      field.value=value;
      field.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
      document.body.append(field);
      field.focus({preventScroll:true});field.select();field.setSelectionRange(0,value.length);
      try{ok=document.execCommand('copy')}catch(_){}
      field.remove();btn.focus({preventScroll:true});
    }
    if(ok){
      btn.classList.add('done');btn.replaceChildren(icon('Check'));
      toast(value.includes('@')?'邮箱已复制':'手机号已复制');
      setTimeout(()=>{btn.classList.remove('done');btn.replaceChildren(icon('Copy'))},1800);
    }else{
      const text=$('a span',btn.parentElement).lastChild;
      const range=document.createRange();range.selectNodeContents(text);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      toast('已选中，请长按复制',false);
    }
  }
  $$('.copy-address').forEach(b=>b.addEventListener('click',()=>copyData(b)));

  // Only the images belonging to the active layout participate in the gallery.
  const canvas=$('.canvas'), strip=$('.strip'), next=$('.next'), prev=$('.previous');
  const plus=$('.increase'), minus=$('.decrease'), reset=$('.reset');
  const pointers=new Map();
  let items=[],index=0,img=null,scale=1,x=0,y=0,gesture=null,lastTap=null,lastMotion=null,ignoreClickUntil=0;
  function stopMotion(){lastMotion?.cancel();lastMotion=null}
  function paint(animated=false) {
    if(!img)return;
    stopMotion();
    const dx=Math.max(0,(img.offsetWidth*scale-canvas.clientWidth)/2);
    const dy=Math.max(0,(img.offsetHeight*scale-canvas.clientHeight)/2);
    x=clamp(x,-dx,dx);y=clamp(y,-dy,dy);
    img.style.transition=animated&&!quiet.matches?'transform .22s cubic-bezier(.17,.78,.28,1)':'none';
    img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
    canvas.classList.toggle('zoomed',scale>1);
    const cue=$('.gesture-tip',box);
    const wording=fine.matches
      ?(scale>1?'拖动查看 · 单击还原':'左右拖动切图 · 单击放大')
      :(scale>1?'拖动查看 · 双击还原':'左右滑动切图 · 双击放大');
    if(cue.textContent!==wording)cue.textContent=wording;
    minus.disabled=scale<=1;
    plus.disabled=scale>=5;
    reset.disabled=scale===1 && !x && !y;
  }
  function layoutPhoto(){
    if(!img || !img.naturalWidth || !box.open)return;
    const w=canvas.clientWidth-(portrait.matches?12:172);
    const h=canvas.clientHeight;
    const fitWidth=img.naturalWidth/img.naturalHeight>=w/h;
    const qr=page==='contact';
    // Avoid filling the whole monitor with an enlarged small part or a tiny icon.
    const ceiling=qr?1:Math.max(1.25,Math.min(2.1,600/Math.max(img.naturalWidth,img.naturalHeight)));
    img.classList.toggle('fit-width',fitWidth);
    img.classList.toggle('fit-height',!fitWidth);
    img.style.width=fitWidth?Math.min(Math.max(1,w),img.naturalWidth*ceiling)+'px':'auto';
    img.style.height=fitWidth?'auto':Math.min(h,img.naturalHeight*ceiling)+'px';
    paint();
  }
  function zoomBy(value,at=null,animated=true){
    if(!img)return;
    const rect=canvas.getBoundingClientRect();
    const q=clamp(value,1,5),r=q/scale;
    const ax=at?at.x-rect.left-rect.width/2:0;
    const ay=at?at.y-rect.top-rect.height/2:0;
    x=ax-(ax-x)*r;y=ay-(ay-y)*r;scale=q;
    if(scale===1){x=0;y=0}
    paint(animated);
  }
  function releaseMedia(){
    pointers.clear();gesture=null;lastTap=null;stopMotion();
    const video=$('video',canvas);
    if(video){video.pause();video.removeAttribute('src');video.load()}
    canvas.replaceChildren();strip.replaceChildren();
    canvas.classList.remove('dragging','zoomed');
    box.classList.remove('show-video','single');
    img=null;items=[];index=0;
  }
  function prepareStrip(){
    strip.replaceChildren();
    if(items.length<2)return;
    items.forEach((el,i)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.setAttribute('aria-label','第 '+(i+1)+' 张，'+labelOf(el));
      const thumb=new Image();
      thumb.alt='';thumb.src=$('img',el)?.src||el.href;thumb.draggable=false;
      btn.appendChild(thumb);
      btn.addEventListener('click',()=>display(i,Math.sign(i-index)));
      strip.appendChild(btn);
    });
  }
  function failure(el){
    const a=document.createElement('a');
    a.className='media-error';a.href=el.href;a.target='_blank';a.rel='noopener';
    a.textContent='打开原文件';
    canvas.replaceChildren(a);img=null;
  }
  function display(n,direction=0){
    if(!items.length)return;
    stopMotion();
    index=(n+items.length)%items.length;
    const el=items[index];
    x=0;y=0;scale=1;gesture=null;lastTap=null;pointers.clear();
    canvas.classList.remove('dragging','zoomed');
    const title=labelOf(el);
    $('#media-title').textContent=title;
    $('#position').textContent=(index+1)+' / '+items.length;
    box.classList.toggle('single',items.length<=1);
    if(el.hasAttribute('data-video')){
      box.classList.add('show-video');
      const video=document.createElement('video');
      video.controls=true;video.playsInline=true;video.autoplay=true;
      video.setAttribute('webkit-playsinline','');
      video.setAttribute('aria-label',title);
      video.addEventListener('error',()=>{if(video.hasAttribute('src')&&video.isConnected)failure(el)});
      video.src=el.href;canvas.replaceChildren(video);
      video.play()?.catch(()=>{ /* Native controls remain usable if autoplay is restricted. */ });
      return;
    }
    const photo=new Image();
    img=photo;
    photo.alt=title;photo.draggable=false;
    if(page==='contact')photo.classList.add('portrait-qr');
    photo.addEventListener('load',()=>{
      if(img!==photo)return;
      layoutPhoto();
      if(!quiet.matches && photo.animate && scale===1 && !pointers.size){
        const start=direction?'translate3d('+(direction*36)+'px,0,0)':'scale(.975)';
        lastMotion=photo.animate([{opacity:.56,transform:start},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:210,easing:'cubic-bezier(.22,.72,.22,1)'});
      }
    });
    photo.addEventListener('error',()=>{if(img===photo)failure(el)});
    canvas.replaceChildren(photo);photo.src=el.href;
    paint();
    for(const [i,btn] of [...strip.children].entries()){
      if(i===index)btn.setAttribute('aria-current','true');
      else btn.removeAttribute('aria-current');
    }
    const active=strip.children[index];
    if(active) {
      const left=active.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft+active.offsetWidth/2-strip.clientWidth/2;
      strip.scrollTo({left,behavior:direction?scrollStyle():'instant'});
    }
  }
  function change(step){
    if(items.length>1)display(index+step,step);
  }
  function present(el) {
    const isVideo=el.hasAttribute('data-video');
    const distinct=new Map();
    if(!isVideo)for(const link of $$('main a[data-zoom]'))if(visible(link)&&!distinct.has(link.href))distinct.set(link.href,link);
    items=isVideo?[el]:[...distinct.values()];
    index=Math.max(0,items.findIndex(a=>a.href===el.href));
    show(box,el);prepareStrip();display(index);
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('main a[data-zoom],main a[data-video]');
    if(!el || !plainClick(e) || !box)return;
    e.preventDefault();present(el);
  });
  prev?.addEventListener('click',()=>change(-1));
  next?.addEventListener('click',()=>change(1));
  plus?.addEventListener('click',()=>zoomBy(scale*1.58));
  minus?.addEventListener('click',()=>zoomBy(scale/1.58));
  reset?.addEventListener('click',()=>zoomBy(1));
  canvas?.addEventListener('wheel',e=>{
    if(!img || e.ctrlKey || e.metaKey)return;
    e.preventDefault();
    zoomBy(scale*Math.exp(-clamp(e.deltaY,-140,140)*.0027),{x:e.clientX,y:e.clientY},false);
  },{passive:false});
  const xy=e=>({x:e.clientX,y:e.clientY});
  const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function beginGesture(tapped=true){
    const [p,q]=[...pointers.values()];
    if(q){
      const m=midpoint(p,q);
      gesture={kind:'pinch',at:m,d:Math.max(1,distance(p,q)),s:scale,x,y};
      lastTap=null;
    }else if(p)gesture={kind:scale>1?'pan':'slide',at:p,x,y,t:performance.now(),tapped};
  }
  canvas?.addEventListener('pointerdown',e=>{
    if(!img || e.button!==0 || pointers.size>=2)return;
    if(e.target===canvas && e.pointerType==='mouse'&&scale===1)return;
    stopMotion();
    pointers.set(e.pointerId,xy(e));
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}
    beginGesture();
    img.style.transition='none';
  });
  canvas?.addEventListener('pointermove',e=>{
    if(!img || !pointers.has(e.pointerId) || !gesture)return;
    pointers.set(e.pointerId,xy(e));
    const [p,q]=[...pointers.values()];
    const g=gesture;
    const dx=p.x-g.at.x,dy=p.y-g.at.y;
    if(g.kind==='pinch' && q){
      const m=midpoint(p,q),rect=canvas.getBoundingClientRect();
      scale=clamp(g.s*distance(p,q)/g.d,1,5);
      const k=scale/g.s,tx=g.at.x-rect.left-rect.width/2,ty=g.at.y-rect.top-rect.height/2;
      x=m.x-g.at.x+tx-(tx-g.x)*k;
      y=m.y-g.at.y+ty-(ty-g.y)*k;
      paint();
      return;
    }
    if(Math.hypot(dx,dy)>7)g.tapped=false;
    if(g.tapped)return;
    canvas.classList.add('dragging');
    if(g.kind==='pan'){x=g.x+dx;y=g.y+dy;paint();return}
    if(!quiet.matches){
      const swipe=Math.abs(dx)>Math.abs(dy);
      const tx=swipe?dx*(items.length>1 ? .82 : .21):0;
      img.style.transform='translate3d('+tx+'px,'+(swipe?0:dy*.6)+'px,0)';
    }
  });
  function endPointer(e,cancelled=false){
    if(!pointers.has(e.pointerId) || !gesture || !img)return;
    pointers.delete(e.pointerId);
    if(pointers.size){beginGesture(false);return}
    canvas.classList.remove('dragging');
    const g=gesture;gesture=null;
    const point=xy(e),dx=point.x-g.at.x,dy=point.y-g.at.y,now=performance.now();
    if(cancelled || g.kind==='pinch'){paint(true);return}
    if(g.tapped && Math.hypot(dx,dy)<8 && now-g.t<420){
      if(e.pointerType==='mouse'){ignoreClickUntil=now+320;zoomBy(scale===1?2.2:1,point);return}
      if(lastTap && now-lastTap.t<335 && distance(lastTap,point)<32){
        zoomBy(scale===1?2.45:1,point);lastTap=null;
      }else lastTap={...point,t:now};
      return;
    }
    lastTap=null;ignoreClickUntil=now+380;
    if(g.kind==='slide' && Math.abs(dx)>Math.abs(dy)*1.25 && items.length>1 && (Math.abs(dx)>Math.min(78,canvas.clientWidth*.17)||(Math.abs(dx)>31&&now-g.t<300))){
      change(dx<0?1:-1);
    }else if(g.kind==='slide' && dy>94 && Math.abs(dx)<dy*.65){dismiss()}
    else paint(true);
  }
  canvas?.addEventListener('pointerup',e=>endPointer(e));
  canvas?.addEventListener('pointercancel',e=>endPointer(e,true));
  canvas?.addEventListener('lostpointercapture',e=>endPointer(e,true));
  canvas?.addEventListener('click',e=>{
    if(!img || e.target!==canvas || performance.now()<ignoreClickUntil)return;
    if(e.pointerType==='mouse'&&scale===1)dismiss();
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey)return;
    if(e.key==='Escape'){
      if(modal){e.preventDefault();dismiss()}
      else if(frame?.classList.contains('expanded'))setExpanded(false);
      else hideTip();
      return;
    }
    if(!modal || modal!==box || !img)return;
    const action={
      ArrowLeft:()=>change(-1),ArrowRight:()=>change(1),
      Home:()=>display(0,-1),End:()=>display(items.length-1,1),
      '+':()=>zoomBy(scale*1.5),'=':()=>zoomBy(scale*1.5),
      '-':()=>zoomBy(scale/1.5),'0':()=>zoomBy(1)
    }[e.key];
    if(typeof action==='function'){e.preventDefault();action()}
  });
})();
