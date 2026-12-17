(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const root = document.documentElement;
  const lang = $('#language'), menu = $('.menu'), nav = $('#nav');
  const form = $('#enquiry'), arrival = $('#arrival'), amount = $('#quantity');
  const viewer = $('#viewer'), photos = $('#photos'), entries = all('#photos a');
  const content = window.KCS_TEXT;
  let current, photoIndex = 0;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const dateInPunjab = () => new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date());
  arrival.min = dateInPunjab();
  $('#year').textContent = arrival.min.slice(0,4);
  const setMenu = open => {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? current.close : current.menu);
  };
  const setLanguage = code => {
    if (!['en','pa','hi'].includes(code)) code='en';
    current=content[code];
    root.lang=lang.value=code;
    document.title=current.title;
    $('#languageText').textContent=lang.selectedOptions[0].textContent;
    all('[data-t]').forEach(el => el.textContent=current[el.dataset.t]);
    all('[data-label]').forEach(el => el.setAttribute('aria-label',current[el.dataset.label]));
    all('[data-alt]').forEach(el => el.alt=current[el.dataset.alt]);
    all('[data-img]').forEach(el => el.textContent=current.images[el.dataset.img]);
    amount.placeholder=current.quantityHint;
    amount.setCustomValidity('');
    setMenu(false);
    requestAnimationFrame(updateScroll);
  };
  function keepLanguage() {
    try { localStorage.setItem('kcs.language',lang.value); } catch {}
  }
  lang.addEventListener('change',() => { setLanguage(lang.value); keepLanguage(); });
  menu.addEventListener('click',e => {
    const opening=!nav.classList.contains('open');
    setMenu(opening);
    if (opening && !e.detail) nav.firstElementChild.focus();
  });
  document.addEventListener('click',e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key==='Escape' && nav.classList.contains('open')) {setMenu(false);menu.focus();return;}
    if (!viewer.open) return;
    if (e.key==='ArrowLeft') displayPhoto(photoIndex-1);
    if (e.key==='ArrowRight') displayPhoto(photoIndex+1);
  });
  document.addEventListener('focusin',e=>{
    if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
  });

  const links=all('#nav a'), sections=links.map(a=>$(a.hash));
  const quick=$('.mobile-actions');
  let scheduled=false;
  function updateScroll() {
    scheduled=false;
    const y=$('#header').offsetHeight+Math.min(150,innerHeight*.22);
    let active=0;
    sections.forEach((el,i)=>{if (el.getBoundingClientRect().top <= y) active=i;});
    links.forEach((a,i)=>{
      if (i===active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    quick.classList.toggle('show',$('#home').getBoundingClientRect().bottom < 85 && $('#contact').getBoundingClientRect().top > innerHeight*.45);
    refreshArrows();
  }
  function schedule() {
    if (!scheduled) {requestAnimationFrame(updateScroll);scheduled=true;}
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',()=>{ if (innerWidth>1080) setMenu(false);schedule(); });
  addEventListener('pageshow',schedule);
  document.fonts.ready.then(schedule);

  // Keep the stock, units and date in the visitor's message until they choose to send it.
  all('[data-product]').forEach(a=>a.addEventListener('click',()=>{
    $('#goods').value=a.dataset.product;
  }));
  function validateAmount() {
    const numberString=amount.value.trim().replace(/[੦-੯]/g,c=>c.charCodeAt(0)-0xA66)
      .replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
    const valid=/^(?:\d+(?:[,.]\d+)*|\.\d+)/.test(numberString) &&
      /[1-9]/.test((numberString.match(/^[\d.,]+/)||[''])[0]);
    amount.setCustomValidity(!amount.value||valid ? '' : current.amountError);
  }
  amount.addEventListener('input',validateAmount);
  arrival.addEventListener('focus',()=>{arrival.min=dateInPunjab();});
  form.addEventListener('submit',e=>{
    validateAmount();
    arrival.min=dateInPunjab();
    if(!form.reportValidity()){ e.preventDefault();return; }
    const [year,month,day]=arrival.value.split('-');
    const data={date:[day,month,year].join('/'),goods:current[$('#goods').value],quantity:amount.value.trim()};
    form.elements.namedItem('text').value=current.message.replace(/\{(goods|quantity|date)\}/g,(_,k)=>data[k]);
  });
  $('#map').addEventListener('toggle',e=>{
    if(!e.currentTarget.open || $('#map-frame iframe')) return;
    const map=document.createElement('iframe');
    map.title=current.address;
    map.src='https://maps.google.com/maps?q=Kissan%20Cold%20Store%2C%20Bajakhana%20Road%2C%20Barnala%2C%20Punjab&z=15&output=embed';
    map.referrerPolicy='no-referrer-when-downgrade';
    $('#map-frame').append(map);
  });
  function refreshArrows(){
    $('.controls .prev').disabled=photos.scrollLeft<2;
    $('.controls .next').disabled=photos.scrollLeft>=photos.scrollWidth-photos.clientWidth-2;
  }
  function scrollGallery(direction){
    const gap=entries[1].offsetLeft-entries[0].offsetLeft;
    const visible=Math.max(1,Math.round(photos.clientWidth/gap));
    photos.scrollBy({left:direction*gap*visible,behavior:reduce.matches?'instant':'smooth'});
  }
  photos.addEventListener('scroll',refreshArrows,{passive:true});
  $('.controls .prev').onclick=()=>scrollGallery(-1);
  $('.controls .next').onclick=()=>scrollGallery(1);
  function displayPhoto(i){
    photoIndex=(i+entries.length)%entries.length;
    $('#photo').src=entries[photoIndex].href;
    $('#photo-caption').textContent=current.images[photoIndex]+'  ·  '+(photoIndex+1)+' / '+entries.length;
  }
  entries.forEach((a,i)=>a.addEventListener('click',e=>{
    if(!viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey)return;
    e.preventDefault();
    displayPhoto(i);
    viewer.showModal();
    document.body.classList.add('viewing');
  }));
  $('#viewer .prev').onclick=()=>displayPhoto(photoIndex-1);
  $('#viewer .next').onclick=()=>displayPhoto(photoIndex+1);
  $('#viewer .close').onclick=()=>viewer.close();
  viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
  viewer.addEventListener('close',()=>document.body.classList.remove('viewing'));
  let touch;
  $('#photo').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});
  $('#photo').addEventListener('touchend',e=>{
    if(touch===null)return;
    const delta=e.changedTouches[0].clientX-touch;
    if(Math.abs(delta)>65)displayPhoto(photoIndex+(delta<0?1:-1));
    touch=null;
  },{passive:true});
  let saved;
  try {saved=localStorage.getItem('kcs.language');} catch {}
  setLanguage(new URLSearchParams(location.search).get('lang') || saved || 'en');
})();
