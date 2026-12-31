'use strict';
const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const menu = $('#nav'), burger = $('.burger');
function toggleMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.onclick = () => toggleMenu(!menu.classList.contains('open'));
document.addEventListener('click', e => { if (!burger.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false); burger.focus();
  }
});
function followHash() {
  const item = document.getElementById(location.hash.slice(1));
  if (item?.tagName === 'DETAILS') item.open = true;
}
addEventListener('hashchange', followHash);
followHash();

for (const link of $$('[data-download]')) {
  link.onclick = e => {e.preventDefault(); $('#download').showModal();};
}
for (const button of $$('.zoom')) {
  button.onclick = () => {
    const from = button.querySelector('img'), target = $('#preview img');
    target.src = from.src; target.alt = from.alt;
    $('#preview').showModal();
  };
}
for (const el of $$('dialog')) {
  el.querySelector('.close').onclick = () => el.close();
  el.addEventListener('click', e => {
    if (e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) el.close();
  });
}
$('#copy').onclick = async () => {
  const button = $('#copy'), digest = $('#digest');
  try {
    await navigator.clipboard.writeText(digest.textContent.trim());
    button.textContent = 'Сумма скопирована';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(digest);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    button.textContent = 'Сумма выделена. Скопируйте её вручную';
  }
  setTimeout(()=>button.textContent='Скопировать SHA-256',3500);
};

// Оригинальные кадры, отрисованные TrackToast на демонстрационных данных.
const sets = {
  change:[2600,2600], hover:[1600,2000],
  seek:[1350,...Array(19).fill(85),1850],
  volume:[1350,260,260,260,260,260,1200,1500],
  lines:[1700,2850,3050,2900], lan:[1800,2800,2750]
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sequences = new Map();
function sequence(panel) {
  const img = panel.querySelector('.frame'), button = panel.querySelector('.motion');
  let index = 0, timer, visible = false, stopped = reduced.matches, generation = 0;
  let reel = panel.dataset.sequence;
  const filename = (key,i) => 'visuals/'+(key==='lines' && i===0 ? '02-mini-player' : key+'_'+(key==='lines'?i-1:i))+'.webp';
  const present = () => {
    panel.classList.toggle('folded',reel==='lines' && index===0);
    img.src = filename(reel,index);
    if (reel==='lan') panel.querySelector('.device img').src = index===1 ? 'visuals/remote-paused.webp' : 'visuals/04a-remote.webp';
  };
  const queue = () => {
    clearTimeout(timer);
    const token = ++generation;
    button.textContent=stopped?'Смотреть':'Пауза';
    button.classList.toggle('paused',stopped);
    if (!visible || document.hidden || stopped || $('dialog[open]')) return;
    const next = (index+1)%sets[reel].length;
    const preload = new Image();
    preload.src = filename(reel,next);
    timer=setTimeout(async()=>{
      try{await preload.decode()}catch{return}
      if (token!==generation) return;
      index=next;present();queue();
    },sets[reel][index]);
  };
  const reset = key => {
    reel=key; panel.dataset.sequence=key; index=(reduced.matches && ['volume','hover','lines','lan'].includes(key))?1:0;
    present(); queue();
  };
  button.onclick = ()=>{stopped=!stopped;queue()};
  const observer=new IntersectionObserver(([item])=>{visible=item.isIntersecting;queue()});
  observer.observe(panel);
  document.addEventListener('visibilitychange',queue);
  reduced.addEventListener('change',()=>{stopped=reduced.matches;reset(reel)});
  for(const dlg of $$('dialog'))new MutationObserver(queue).observe(dlg,{attributes:true,attributeFilter:['open']});
  reset(reel);
  return reset;
}
for(const p of $$('[data-sequence]'))sequences.set(p,sequence(p));
for(const b of $$('[data-demo]'))b.onclick=()=>{
  for(const el of $$('[data-demo]'))el.setAttribute('aria-pressed',String(el===b));
  $('.stage .frame').alt='Демонстрация: '+b.querySelector('b').textContent;
  sequences.get($('.stage'))(b.dataset.demo);
};
