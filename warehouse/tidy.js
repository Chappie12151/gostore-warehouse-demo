'use strict';
// Жагсаалтын жижиг зураг дээр дарахад томруулж харуулна (ачааг бараатай нь тулгахад).
document.addEventListener('click',e=>{
  const zoom=document.getElementById('thumb-zoom');if(zoom){zoom.remove();return}
  const img=e.target.closest('img.order-thumb');if(!img)return;
  const box=document.createElement('div');box.id='thumb-zoom';const big=new Image();big.referrerPolicy='no-referrer';big.alt='';big.src=img.dataset.zoom||img.src;big.onerror=()=>{big.src=img.src};
  box.append(big);document.body.append(box);
});
document.addEventListener('error',e=>{const i=e.target;if(i.classList&&i.classList.contains('order-thumb')&&i.tagName==='IMG'){const s=document.createElement('span');s.className='order-thumb order-thumb-empty';i.replaceWith(s)}},true);
// Шөнө / өдрийн горим: сонголт энэ төхөөрөмж дээр хадгалагдана.
(function(){
  const root=document.documentElement,b=document.createElement('button');b.id='theme-toggle';b.type='button';
  const paint=()=>{const dark=root.dataset.theme==='dark';b.textContent=dark?'☀':'🌙';b.title=b.ariaLabel=dark?'Өдрийн горим · 日间模式':'Шөнийн горим · 夜间模式'};
  b.addEventListener('click',e=>{e.stopPropagation();if(root.dataset.theme==='dark'){delete root.dataset.theme;localStorage.setItem('gs-wh-theme','light')}else{root.dataset.theme='dark';localStorage.setItem('gs-wh-theme','dark')}paint()});
  paint();document.body.append(b);
})();
