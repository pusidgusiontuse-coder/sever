'use strict';
const $ = (q, root=document) => root.querySelector(q);
const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));
const icon = name => '<svg class="ico" aria-hidden="true"><use href="#'+name+'"/></svg>';
const clamp = (x, min=0, max=1) => Math.min(max,Math.max(min,x));
const wrap = (i,len) => (i%len+len)%len;
const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-height:600px)');
const motionOK = () => !reduced.matches;
const ease = 'cubic-bezier(.68,0,.2,1)';
const transition = (el,frames,options) => {
  if (!motionOK() || !el.animate) return;
  return el.animate(frames,options);
};
function noun(n,words){
  const k=n%10;
  return words[(n%100>=11 && n%100<=14)?2:k===1?0:k>=2&&k<=4?1:2];
}
function swipe(node,onMove){
  let x,y;
  node.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){x=null;return;}
    x=e.touches[0].clientX; y=e.touches[0].clientY;
  },{passive:true});
  node.addEventListener('touchend',e=>{
    if(x==null)return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>50 && Math.abs(dx)>1.65*Math.abs(dy)) onMove(dx<0?1:-1);
    x=null;
  },{passive:true});
}
const header=$('#header'), menu=$('.menu'), hero=$('.hero'), intro=$('#home');
function toggleMenu(show){
  header.classList.toggle('expanded',show);
  document.body.classList.toggle('locked',show);
  menu.setAttribute('aria-expanded',String(show));
  menu.setAttribute('aria-label',show?'Закрыть меню':'Открыть меню');
}
menu.onclick=()=>toggleMenu(!header.classList.contains('expanded'));
$$('a',header).forEach(a=>a.addEventListener('click',()=>toggleMenu(false)));
const largeWindow=matchMedia('(min-width:951px)');
if(largeWindow.addEventListener)largeWindow.addEventListener('change',()=>toggleMenu(false));
else largeWindow.addListener(()=>toggleMenu(false));

const frames=$$('.frame'), thumbs=$$('.thumbs button'), spot=$('#spot');
let slide=0,animSerial=0;
function changeSlide(index,dir=1){
  if(hero.classList.contains('intro-past'))return;
  const next=wrap(index,frames.length);
  if(slide===next)return;
  const serial=++animSerial;
  const previous=frames[slide], target=frames[next];
  slide=next;
  frames.forEach(el=>{
    el.getAnimations({subtree:true}).forEach(anim=>anim.cancel());
    el.classList.toggle('last',el===previous);
    el.classList.toggle('current',el===target);
  });
  const reveal=transition(target,[
    {clipPath:dir>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'},
    {clipPath:'inset(0 0 0 0)'}
  ],{duration:880,easing:ease});
  transition($('img',target),[{transform:'translateX('+dir*6+'%) scale(1.14)'},{transform:'translateX(0) scale(1)'}],{duration:1150,easing:'cubic-bezier(.28,.65,.2,1)'});
  transition($('img',previous),[{transform:'scale(1)'},{transform:'translateX('+(-dir*4)+'%) scale(1.1)'}],{duration:900,easing:ease});
  const clear=()=>{if(serial===animSerial) previous.classList.remove('last');};
  if(reveal) reveal.onfinish=clear;else clear();
  const data=homes[slide];
  thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slide)));
  $('#count').textContent=String(slide+1).padStart(2,'0');
  $('.counter b').style.transform='scaleX('+((slide+1)/frames.length)+')';
  $('#spot-name').textContent=data.name;
  spot.style.setProperty('--spot-x',data.spot[0]+'%');
  spot.style.setProperty('--spot-y',data.spot[1]+'%');
  spot.getAnimations().forEach(a=>a.cancel());
  transition(spot,[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{delay:420,duration:420,fill:'backwards',easing:'ease-out'});
  $('#announce').textContent=data.name+', '+(slide+1)+' из '+frames.length;
}
$$('[data-dir]').forEach(b=>b.onclick=()=>changeSlide(slide+(+b.dataset.dir),+b.dataset.dir));
thumbs.forEach((b,i)=>b.onclick=()=>changeSlide(i,i>slide?1:-1));
spot.onclick=()=>showDetail(homes[slide]);
swipe(hero,d=>changeSlide(slide+d,d));

const observer='IntersectionObserver' in window ? new IntersectionObserver(items=>{
  for (const e of items) if(e.isIntersecting){
    e.target.classList.add('seen');
    observer.unobserve(e.target);
  }
},{rootMargin:'0px 0px -5% 0px',threshold:.035}) : null;
if(observer)document.documentElement.classList.add('motion');
function revealAll(){
  $$('.reveal:not(.seen)').forEach(el=>observer?.observe(el));
}
const catalog=$('#catalog');
function renderCatalog(type){
  catalog.replaceChildren();
  homes.filter(p=>type==='all'||p.type===type).forEach((p,i)=>{
    const card=document.createElement('button');
    card.className='card reveal';
    card.style.setProperty('--delay',(i%3)*.07+'s');
    card.setAttribute('aria-haspopup','dialog');
    const floors=noun(p.floors,['этаж','этажа','этажей']);
    const units=noun(p.units,p.type==='city'?['квартира','квартиры','квартир']:['спальня','спальни','спален']);
    card.innerHTML='<span class="card-img"><img src="assets/'+p.id+'-sm.webp" loading="lazy" decoding="async" alt="'+p.alt+'"></span>'+
      '<span class="card-text">'+p.name+icon('diagonal')+'</span>'+
      '<span class="card-meta"><span>'+fmt(p.area)+' м²</span><span>'+p.floors+' '+floors+'</span><span>'+p.units+' '+units+'</span></span>';
    card.onclick=()=>showDetail(p);
    catalog.append(card);
  });
  $('#total').textContent=catalog.childElementCount;
  revealAll();
}
$$('[data-filter]').forEach(b=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  $$('[data-filter]').forEach(other=>other.setAttribute('aria-pressed',String(b===other)));
  renderCatalog(b.dataset.filter);
});

renderCatalog('all');
$$('button[data-view]').forEach(button=>button.onclick=()=>{
  if(button.dataset.view===catalog.dataset.view)return;
  catalog.dataset.view=button.dataset.view;
  $$('button[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
  transition(catalog,[{opacity:.35},{opacity:1}],{duration:270,easing:'ease-out'});
});
$$('[data-go]').forEach(link=>link.onclick=()=>{
  $('[data-filter="'+link.dataset.go+'"]').click();
});

const detail=$('#detail'), calculator=$('#calculator'), lightbox=$('#lightbox');
let lastTrigger=null;
function openBox(el){
  const previous=$('dialog[open]');
  if(previous)previous.close();
  else lastTrigger=document.activeElement;
  el.showModal();
  el.scrollTop=0;
}
$$('dialog').forEach(el=>{
  $('[data-close]',el).onclick=()=>el.close();
  el.addEventListener('click',e=>{
    if(e.target!==el)return;
    const r=el.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) el.close();
  });
  el.addEventListener('close',()=>{
    if(!$('dialog[open]'))lastTrigger?.focus({preventScroll:true});
  });
});

// Справочные окна доступны и из меню, и из нижней навигации.
function showQuestions(){
  if(!largeWindow.matches&&document.activeElement?.closest('#nav'))menu.focus();
  openBox($('#questions'));
}
$$('a[href="#questions"]').forEach(link=>link.addEventListener('click',e=>{
  e.preventDefault();
  showQuestions();
}));
if(location.hash==='#questions')showQuestions();
$('[data-credits]').onclick=()=>openBox($('#credits'));
$('[data-brief]').onclick=()=>openBox($('#brief'));
$('#save-brief').onclick=()=>{
  const items=$$('.checklist input').map(el=>(el.checked?'[✓] ':'[ ] ')+el.parentElement.textContent);
  saveText('Sever-vstrecha.txt',['СЕВЕР   /   К ПЕРВОЙ ВСТРЕЧЕ','',...items]);
};
function showDetail(p){
  const city=p.type==='city';
  $('.detail-body',detail).innerHTML='<img src="assets/'+p.id+'.webp" alt="'+p.alt+'">'+
    '<div class="description"><p class="eyebrow">'+(city?'Жилой комплекс':'Частный дом')+' · Концепция</p>'+
    '<h2 id="detail-title">'+p.name+'</h2><dl><div><dt>Площадь</dt><dd>'+fmt(p.area)+' м²</dd></div>'+
    '<div><dt>Этажей</dt><dd>'+p.floors+'</dd></div><div><dt>'+(city?'Квартир':'Спален')+'</dt><dd>'+p.units+
    '</dd></div></dl><p>'+p.story+'</p><ul>'+p.features.map(f=>'<li>'+f+'</li>').join('')+'</ul>'+
    '<button class="pill dark">Рассчитать стоимость '+icon('arrow')+'</button></div>';
  $('.description button').onclick=()=>openCalculator(p);
  openBox(detail);
}

// Горизонтальная лента и полноэкранный просмотр.
const ribbon=$('#ribbon');
const credit=r=>'<a class="credit" href="'+r.url+'" target="_blank" rel="noopener noreferrer">Фото — '+r.author+'</a>';
let photo=0, selectedPhoto=-1;
const film=$('.film');
const asNumber=n=>String(n).padStart(2,'0');
function selectPhoto(index){
  if(selectedPhoto===index)return;
  selectedPhoto=index;
  const r=references[index];
  $('#image-title').textContent=r.title;
  $('#image-note').textContent=r.note;
  $('#image-credit').innerHTML=credit(r);
  $('#current-image').textContent=asNumber(index+1);
  [...film.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===index)));
  [...ribbon.children].forEach((fig,k)=>$('button',fig).tabIndex=k===index?0:-1);
  transition($('.caption'),[{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:330,easing:'ease-out'});
}
function movePhoto(index){
  const next=wrap(index,references.length);
  ribbon.scrollTo({left:next*ribbon.clientWidth,behavior:motionOK()?'smooth':'instant'});
  if(!motionOK())selectPhoto(next);
}

references.forEach((r,i)=>{
  const fig=document.createElement('figure');
  fig.className='reference';
  fig.innerHTML='<button aria-label="Увеличить фото «'+r.title+'»" aria-haspopup="dialog"><span class="reference-picture">'+
    '<img src="assets/example-'+i+'.webp" loading="lazy" alt="'+r.title+'"><span class="round">'+icon('expand')+'</span></span></button>'+

    '<figcaption class="sr">'+r.title+'</figcaption>';
  const thumb=document.createElement('button');
  thumb.setAttribute('aria-label',r.title);
  thumb.innerHTML='<img loading="lazy" src="assets/example-'+i+'.webp" alt="">';
  thumb.onclick=()=>movePhoto(i);
  film.append(thumb);
  const a=document.createElement('a');
  a.href=r.url;a.textContent=r.title+' — '+r.author+' ↗';a.target='_blank';a.rel='noopener noreferrer';
  $('#sources').append(a);

  $('button',fig).onclick=()=>showPhoto(i);
  ribbon.append(fig);
});
selectPhoto(0);
ribbon.addEventListener('scroll',()=>{
  selectPhoto(clamp(Math.round(ribbon.scrollLeft/ribbon.clientWidth),0,references.length-1));
},{passive:true});
ribbon.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();ribbon.focus({preventScroll:true});
  movePhoto(selectedPhoto+(e.key==='ArrowRight'?1:-1));
});
function showPhoto(i){
  photo=wrap(i,references.length);
  const r=references[photo];
  $('#photo-img').src='assets/example-'+photo+'.webp';
  $('#photo-img').alt=r.title;
  $('#photo-credit').innerHTML=r.title+'<br>'+credit(r);
  if(!lightbox.open)openBox(lightbox);
  transition($('#photo-img'),[{opacity:.25},{opacity:1}],{duration:380});
}
$$('[data-gallery]').forEach(b=>b.onclick=()=>movePhoto(selectedPhoto+Number(b.dataset.gallery)));
lightbox.addEventListener('close',()=>{
  if(photo!==selectedPhoto)movePhoto(photo);
});
$$('[data-photo]').forEach(b=>b.onclick=()=>showPhoto(photo+Number(b.dataset.photo)));
swipe(lightbox,d=>showPhoto(photo+d));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&header.classList.contains('expanded')){toggleMenu(false);menu.focus();return;}
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.ctrlKey||e.altKey||e.metaKey)return;
  const d=e.key==='ArrowRight'?1:-1;
  if(lightbox.open){e.preventDefault();showPhoto(photo+d);}
  else if(!$('dialog[open]')&&!header.classList.contains('expanded')&&hero.getBoundingClientRect().bottom>innerHeight*.5){
    e.preventDefault();changeSlide(slide+d,d);
  }
});

// Смета работает локально, в том числе при открытии из файла.
const form=$('#estimate-form'),type=$('#type'),meters=$('#meters'),range=$('#range'),sum=$('#sum');
const typeList=$('#type-list'), typeOptions=$$('[role=option]',typeList);
function highlightType(option){
  typeOptions.forEach(el=>el.classList.toggle('highlight',el===option));
  type.setAttribute('aria-activedescendant',option.id);
}
function hideTypes(){
  typeList.hidden=true;
  type.setAttribute('aria-expanded','false');
  type.removeAttribute('aria-activedescendant');
}
function showTypes(){
  typeList.hidden=false;
  type.setAttribute('aria-expanded','true');
  highlightType($('#type-'+type.value));
  const overflow=typeList.getBoundingClientRect().bottom-calculator.getBoundingClientRect().bottom+12;
  if(overflow>0)calculator.scrollTop+=overflow;
}
function setType(value,area){
  const option=$('#type-'+value);
  type.value=value;
  $('span',type).textContent=option.textContent.trim();
  $('use',type).setAttribute('href',$('use',option).getAttribute('href'));
  typeOptions.forEach(el=>el.setAttribute('aria-selected',String(el===option)));
  resetRange(area);
}
function pickType(option){
  hideTypes();
  if(option.dataset.value!==type.value)setType(option.dataset.value);
  type.focus({preventScroll:true});
}
type.onclick=()=>{
  type.focus({preventScroll:true});
  if(typeList.hidden)showTypes();else hideTypes();
};
// Фокус остаётся на поле до click, даже если браузер фокусирует сам диалог.
typeList.addEventListener('mousedown',e=>e.preventDefault());
typeOptions.forEach(option=>option.onclick=()=>pickType(option));
type.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey)return;
  const key=e.key;
  if(key==='Tab'){hideTypes();return;}
  if(key==='Escape'&&!typeList.hidden){
    e.preventDefault();hideTypes();return;
  }
  const jump=typeOptions.find(el=>el.textContent.trim()[0].toLowerCase()===key.toLowerCase());
  if(!jump&&!['ArrowUp','ArrowDown','Home','End',' ','Enter'].includes(key))return;
  e.preventDefault();
  const closed=typeList.hidden;
  if(closed)showTypes();
  const active=$('.highlight',typeList);
  if(jump)highlightType(jump);
  else if(key==='Home')highlightType(typeOptions[0]);
  else if(key==='End')highlightType(typeOptions[typeOptions.length-1]);
  else if(key==='ArrowDown'||key==='ArrowUp'){
    const index=typeOptions.indexOf(active)+(key==='ArrowDown'?1:-1);
    highlightType(typeOptions[clamp(index,0,typeOptions.length-1)]);
  }else if(!closed&&!e.repeat)pickType(active);
};
function dismissTypes(e){
  if(!typeList.hidden&&!type.parentElement.contains(e.target))hideTypes();
}
calculator.addEventListener('pointerdown',dismissTypes);
calculator.addEventListener('focusin',e=>{if(e.target!==calculator)dismissTypes(e);});
calculator.addEventListener('cancel',e=>{
  if(!typeList.hidden){e.preventDefault();hideTypes();}
});
calculator.addEventListener('close',hideTypes);
function resetRange(area){
  const r=rates[type.value];
  for(const field of [meters,range]){
    field.min=r.min;field.max=r.max;field.value=area??r.initial;
  }
  $$('.endpoints span').forEach((s,i)=>s.textContent=fmt(i?r.max:r.min)+' м²');
  calculate();
}
function calculate(){
  const finish=form.elements.finish.value, r=rates[type.value], unit=r[finish];
  $('#spec').textContent=(finish==='base'?'Фундамент, стены, кровля, фасад и окна.':'Тёплый контур, инженерные системы и чистовая отделка.')+' Ставка — '+fmt(unit)+' ₽/м².';
  if(!meters.validity.valid){
    sum.textContent='От '+fmt(r.min)+' до '+fmt(r.max)+' м²';
    return;
  }
  const total=Number(meters.value)*unit;
  sum.textContent=fmt(total)+' ₽';
  return total;
}
function openCalculator(project){
  if(header.classList.contains('expanded')){toggleMenu(false);menu.focus();}
  if(project)setType(project.type,project.area);
  else calculate();
  openBox(calculator);
}
$$('[data-calc]').forEach(b=>b.onclick=()=>openCalculator());
meters.oninput=()=>{range.value=meters.value;calculate();};
range.oninput=()=>{meters.value=range.value;calculate();};
$$('[name=finish]').forEach(r=>r.onchange=calculate);
resetRange();
form.onsubmit=e=>{
  e.preventDefault();
  const total=calculate();
  if(!total)return;
  const summary=['СЕВЕР   /   ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ',new Date().toLocaleDateString('ru-RU'),'',
    $('span',type).textContent+' · '+fmt(+meters.value)+' м²',
    form.elements.finish.value==='base'?'Тёплый контур':'Под ключ',$('#spec').textContent,'',
    'Стоимость строительства — '+fmt(total)+' ₽','',
    'Расчёт демонстрационный. Земля, внешние сети, парковка, мебель и благоустройство не включены.'];
  saveText('Sever-'+meters.value+'m2.txt',summary);
};
function saveText(name,lines){
  const summary=lines.join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+summary],{type:'text/plain;charset=utf-8'}));
  a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

// Привязка эффекта к естественной прокрутке без перехвата колеса и жестов.
const stages=$('#stages'), stagePin=$('.stage-pin'), stepEls=$$('.step'), studio=$('.studio');
const cityView=$('.city-view'),cityWord=$('.word-shift');
let stepIndex=0, raf=0;
const navSections=$$('#nav a:not([aria-haspopup])').map(link=>({link,el:$(link.hash)}));
function chooseStep(i){
  if(i===stepIndex)return;
  stepIndex=i;
  stepEls.forEach((el,k)=>{
    el.classList.toggle('chosen',i===k);
    $('button',el).setAttribute('aria-expanded',String(k===i));
  });
}
stepEls.forEach((el,i)=>$('button',el).onclick=()=>{
  if(!motionOK()||compact.matches){chooseStep(i);return;}
  const distance=stages.offsetHeight-stagePin.offsetHeight;
  const y=stages.getBoundingClientRect().top+scrollY+distance*(i/(stepEls.length-1));
  window.scrollTo({top:y,behavior:'smooth'});
});
// Один кадр на обновление прокрутки. Никаких циклов в состоянии покоя.
const veil=$('.whiteout'),sky=$('.sky-scene'), letters=$('.sky-type'), clouds=$('.cloud-bank'), coverUI=$('.hero-inner');
const facade=$('.facade-photo'), skyline=$('.sky-scene>img');
// Самостоятельное фото ЖК «Нева», независимо от переключения обложек.
letters.style.setProperty('--facade','url("'+facade.src+'")');
function curve(x,from,to){
  const t=clamp((x-from)/(to-from));
  return t*t*(3-2*t);
}
const nativeScroll=!!(window.CSS && CSS.supports('animation-timeline','scroll(root block)') &&
  CSS.supports('animation-range','0px 100px') && CSS.supports('animation-duration','auto'));
intro.classList.toggle('native-scroll',nativeScroll);
let homeDistance,heroHeight,viewHeight,needsMeasure=true;
let lastProgress=-1,previousPhase=-1;

// В браузерах без scroll timeline обновляем только те слои, которые сейчас движутся.
function scrubIntro(p,h){
  const prev=lastProgress;
  if(p===prev)return;
  lastProgress=p;
  const crossed=(start,end)=>prev<0 || (Math.max(prev,p)>start && Math.min(prev,p)<end);
  if(crossed(.008,.205)){
    const ui=curve(p,.008,.205);
    coverUI.style.opacity=(1-ui).toFixed(3);
    coverUI.style.transform='translate3d(0,'+(-8.5*ui).toFixed(3)+'%,0)';
  }
  if(crossed(.048,.405))sky.style.opacity=curve(p,.048,.405).toFixed(3);
  if(crossed(.11,.89)){
    const x=clamp((p-.11)/.78);
    facade.style.transform='translate3d('+(6.5-13*x).toFixed(3)+'%,'+(21-42*x).toFixed(3)+'%,0)';
    skyline.style.transform='translate3d(0,'+((.5-x)*9).toFixed(3)+'%,0) scale(1.11)';
  }
  if(crossed(.048,.898)){
    letters.style.transform='translate3d(0,'+(h*(.115-.23*p)).toFixed(2)+'px,0) scale('+(.84+.24*p).toFixed(4)+')';
  }
  if(crossed(.746,.898))letters.style.opacity=(1-curve(p,.746,.898)).toFixed(3);
  if(crossed(.23,.55))clouds.style.opacity=curve(p,.23,.55).toFixed(3);
  if(crossed(.15,.997)){
    const cloudY=1.02-.36*curve(p,.15,.62)-.965*curve(p,.62,.997);
    clouds.style.transform='translate3d(0,'+(h*cloudY).toFixed(2)+'px,0)';
  }
  if(crossed(.862,.993))veil.style.opacity=curve(p,.862,.993).toFixed(3);
}
function drawIntro(p){
  const phase=p>=.995?3:p>=.22?2:p>.005?1:0;
  if(phase!==previousPhase){
    previousPhase=phase;
    intro.classList.toggle('done',phase===3);
    hero.classList.toggle('in-flight',phase===1 || phase===2);
    hero.classList.toggle('intro-past',phase>=2);
  }
  if(!nativeScroll)scrubIntro(p,heroHeight);
}
$('.scroll-hint').addEventListener('click',e=>{
  if(!motionOK()||homeDistance<=0)return;
  e.preventDefault();
  window.scrollTo({top:homeDistance*.54,behavior:'smooth'});
});
function paint(){
  raf=0;
  if(needsMeasure){
    needsMeasure=false;
    viewHeight=innerHeight;
    heroHeight=hero.offsetHeight;
    homeDistance=Math.max(0,intro.offsetHeight-heroHeight);
    lastProgress=-1;
  }
  const y=Math.max(0,window.scrollY||0), view=viewHeight, end=homeDistance;
  const underHero=y>=end+heroHeight-Math.max(166,view*.2);
  const below=y>end-2;
  const p=motionOK() && end>0?clamp(y/end):0;
  if(!below){
    if(previousPhase===3){
      header.classList.remove('solid');
      navSections.forEach(n=>n.link.classList.remove('active'));
    }
    drawIntro(p);
    if(!header.classList.contains('expanded'))header.classList.toggle('away',y>Math.max(end*.04,16));
    return;
  }
  const sectionBounds=navSections.map(n=>n.el.getBoundingClientRect());
  const box=studio.getBoundingClientRect(),horizon=cityView.getBoundingClientRect();
  const bounds=sectionBounds[2],pinHeight=stagePin.offsetHeight;
  drawIntro(p);
  header.classList.toggle('solid',underHero);
  if(!header.classList.contains('expanded')){
    const inPanorama=horizon&&horizon.top<Math.min(150,view*.2);
    header.classList.toggle('away',inPanorama||(y>(motionOK()?Math.max(end*.04,16):48)&&!underHero));
  }
  for(let i=0;i<navSections.length;i++){
    const b=sectionBounds&&sectionBounds[i];
    navSections[i].link.classList.toggle('active',!!b&&b.top<=view*.3&&b.bottom>=view*.3);
  }
  if(motionOK()&&horizon&&horizon.top<view){
    // Высота сцены ограничивает ход надписи на узких и сверхшироких экранах.
    const distance=Math.min(view*.77,horizon.height);
    const t=curve((view-horizon.top)/distance,0,1);
    cityWord.style.transform='translateY('+((1-t)*12.2).toFixed(2)+'%)';
  }
  if(box.bottom>0&&box.top<view&&motionOK()){
    const relative=clamp((view-box.top)/(view+box.height));
    studio.style.setProperty('--drift',((relative-.5)*box.height*.078).toFixed(2)+'px');
  }
  if(motionOK()&&!compact.matches){
    const p=clamp(-bounds.top/Math.max(1,bounds.height-pinHeight));
    const value=p.toFixed(5);
    if(stages.style.getPropertyValue('--progress')!==value)stages.style.setProperty('--progress',value);
    chooseStep(Math.round(p*(stepEls.length-1)));
  }
}

function tick(){if(!raf)raf=requestAnimationFrame(paint);}
function measure(){needsMeasure=true;tick();}
window.addEventListener('scroll',tick,{passive:true});
window.addEventListener('resize',measure);
window.addEventListener('pageshow',measure);
if(reduced.addEventListener)reduced.addEventListener('change',measure);
else reduced.addListener(measure);
if('ResizeObserver' in window){
  const sizes=new ResizeObserver(measure);
  sizes.observe(hero);
  sizes.observe(intro);
}
document.fonts.ready.then(measure);
paint();
