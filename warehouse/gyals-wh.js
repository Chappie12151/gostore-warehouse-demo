'use strict';
// Гялс карго — агуулахын дэлгэц. GOStore-ийн захиалгаас тусдаа систем: ачааг трак дугаар, утсаар нь бүртгэнэ.
// Агуулахын нэвтрэлтийг ашиглана (warehouse-gyals* үйлдлүүд). Эрээн: хүлээн авах, ачих. УБ: ирснийг тэмдэглэх, олгох.
(function(){
const $=id=>document.getElementById(id);
let csrf='',role='',lang='mn',tab='',busy=false;
const T=(zh,mn)=>lang==='zh'?zh:mn;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mnt=n=>Number(n).toLocaleString('en-US').replace(/,/g,' ')+' ₮';
const kg=g=>(g/1000).toFixed(g%1000?(g%100?2:1):0)+' kg';
async function api(action,body){
  const r=await fetch('../api/index.php?action='+action+'&lang='+lang,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
  const d=await r.json().catch(()=>({error:T('网络错误，请重试。','Сүлжээний алдаа. Дахин оролдоно уу.')}));
  if(d.csrf)csrf=d.csrf;
  if(!r.ok){if(r.status===401){location.replace('index.html');}const e=Error(d.error||T('操作失败','Алдаа гарлаа'));e.status=r.status;throw e}
  return d;
}
function toast(text,bad){const t=$('toast');t.textContent=text;t.className='toast on'+(bad?' bad':'');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='toast',bad?4500:2400)}
function stage(html){$('stage').innerHTML=html}
function done(){stage('');$('code').value='';$('code').focus();refresh()}

const TABS=()=>role==='erenhot'
  ?[['registered',T('客户已登记','Хэрэглэгч бүртгүүлсэн')],['erenhot',T('在库','Агуулахад байгаа')],['transit',T('已发车','Замд гарсан')]]
  :[['transit',T('在途','Замд яваа')],['ub',T('待取货','Олгоход бэлэн')],['delivered',T('已交付','Олгосон')]];
let counts={},unknown=0;
async function refresh(){
  try{const d=await api('warehouse-gyals'+(tab?'&status='+tab:''));counts=d.counts||{};unknown=d.unknown||0;renderTabs();if(tab)renderList(d.parcels)}catch(err){toast(err.message,true)}
}
function renderTabs(){
  $('counts').innerHTML=TABS().map(([k,label])=>'<button type="button" data-tab="'+k+'" class="'+(tab===k?'on':'')+'"><b>'+(counts[k]||0)+'</b><span>'+label+'</span></button>').join('');
}
function row(p){
  return '<button type="button" data-parcel="'+p.id+'"><span>'+esc(p.code)+' · '+(p.phone?esc(p.phone):'<em>'+T('无电话','утасгүй')+'</em>')+'<small>'+esc(p.track)+(p.weight_g?' · '+kg(p.weight_g):'')+(p.shelf?' · '+esc(p.shelf):'')+'</small></span><span class="pill">'+(p.amount?mnt(p.amount):esc(p.status_label))+'</span></button>';
}
function renderList(parcels){
  const box=$('list');box.classList.remove('hidden');
  let action='';
  if(role==='erenhot'&&tab==='erenhot'&&parcels.length)action='<button type="button" class="big ok" data-move="erenhot|transit">'+T('全部发车（'+parcels.length+' 件）','Бүгдийг ачлаа ('+parcels.length+' ачаа)')+'</button>';
  if(role!=='erenhot'&&tab==='transit'&&parcels.length)action='<button type="button" class="big ok" data-move="transit|ub">'+T('全部已到达（'+parcels.length+' 件）','Бүгд УБ-д ирлээ ('+parcels.length+' ачаа)')+'</button>';
  box.innerHTML=(action?'<div class="form" style="margin-bottom:10px">'+action+'</div>':'')+(parcels.length?'<div class="rows">'+parcels.slice(0,100).map(row).join('')+'</div>':'<p class="hint">'+T('没有包裹。','Ачаа алга.')+'</p>')+(parcels.length>100?'<p class="hint">'+T('仅显示前100件。','Эхний 100-г харуулав.')+'</p>':'');
}

// ---- Scan / search ---------------------------------------------------------------------------------------
$('scan').addEventListener('submit',async e=>{
  e.preventDefault();const code=$('code').value.replace(/\s/g,'').toUpperCase();$('code').value='';if(!code||busy)return;busy=true;
  try{
    if(role!=='erenhot'&&/^\d{6,8}$/.test(code)){await counter(code);return}
    if(!/^[A-Z0-9-]{6,40}$/.test(code)){toast(T('条码格式不正确','Кодын хэлбэр буруу'),true);return}
    const d=await api('warehouse-gyals&q='+encodeURIComponent(code)),p=d.parcels.find(x=>x.track===code||x.code===code)||null;
    if(role==='erenhot'){receiveCard(code,p);return}
    if(!p){toast(T('未找到 ','Олдсонгүй ')+code,true);return}
    if(p.phone)await counter(p.phone);else handover([p]);
  }catch(err){toast(err.message,true)}finally{busy=false}
});
function receiveCard(code,p){
  if(p&&p.status!=='registered'){parcelCard(p);return}
  stage('<form class="card" id="recv" data-track="'+esc(p?p.track:code)+'"><div class="title"><div><h2>'+esc(p?p.track:code)+' <span class="pill '+(p?'ok':'warn')+'">'+(p?T('客户已登记','Бүртгэлтэй'):T('未登记','Бүртгэлгүй'))+'</span></h2>'+
    '<p>'+(p?esc(p.code)+' · '+esc(p.phone)+(p.name?' · '+esc(p.name):''):T('填写面单上的蒙古手机号（8位）。没有就留空。','Шошгон дээрх Монгол утсыг (8 орон) бичнэ. Байхгүй бол хоосон үлдээнэ.'))+'</p></div></div>'+
    '<div class="form"><div class="two"><label>'+T('蒙古手机号','Монгол утас')+'<input class="weight" name="phone" inputmode="numeric" maxlength="8" value="'+esc(p?p.phone:'')+'"'+(p&&p.phone?' readonly':'')+'></label>'+
    '<label>'+T('重量 kg','Жин кг')+'<input class="weight" name="weight" inputmode="decimal" autocomplete="off" required></label></div>'+
    '<p class="msg bad" data-err role="alert"></p><button class="big ok">'+T('收货','Хүлээн авах')+'</button></div></form>');
  const f=$('recv');(f.elements.phone.value?f.elements.weight:f.elements.phone).focus();
}
function parcelCard(p){
  stage('<div class="card"><div class="title"><div><h2>'+esc(p.code)+' <span class="pill">'+esc(p.status_label)+'</span></h2><p>'+esc(p.track)+'</p><p>'+esc(p.phone||T('无电话','утасгүй'))+(p.name?' · '+esc(p.name):'')+' · '+kg(p.weight_g)+' · '+mnt(p.amount)+(p.paid?' · '+T('已付','төлсөн'):'')+'</p></div></div>'+
    (role!=='erenhot'&&p.status==='ub'?'<div class="form"><button type="button" class="big ok" data-give="'+p.id+'">'+T('已收款 · 交付 ','Төлбөр авлаа · олголоо ')+mnt(p.amount)+'</button></div>':'')+'</div>');
}
async function counter(phone){
  const d=await api('warehouse-gyals&q='+encodeURIComponent(phone)),parcels=d.parcels.filter(p=>p.status!=='delivered');
  if(!parcels.length){toast(T('未找到包裹','Энэ утсаар ачаа олдсонгүй'),true);stage('');return}
  handover(parcels);
}
function handover(parcels){
  const ready=parcels.filter(p=>p.status==='ub');
  stage('<form class="card" id="give"><h2 style="margin:0 0 8px;font-size:18px">'+esc(parcels[0].phone||T('无电话','Утасгүй'))+(parcels[0].name?' · '+esc(parcels[0].name):'')+'</h2>'+
    parcels.map(p=>'<label class="banner '+(p.status==='ub'?'ok':'warn')+'" style="display:flex;gap:10px;align-items:center;font-size:16px;color:inherit"><input type="checkbox" name="pid" value="'+p.id+'" data-amount="'+p.amount+'" style="width:22px;height:22px"'+(p.status==='ub'?' checked':' disabled')+'><span style="flex:1">'+esc(p.code)+' · '+kg(p.weight_g)+(p.shelf?' · '+esc(p.shelf):'')+'<br><small>'+esc(p.track)+(p.status==='ub'?'':' · '+esc(p.status_label))+'</small></span><b>'+mnt(p.amount)+'</b></label>').join('')+
    (ready.length?'<p class="price" data-total></p><p class="msg bad" data-err role="alert"></p><button class="big ok">'+T('已收款 · 交付','Төлбөр авлаа · олголоо')+'</button>':'<div class="banner warn">'+T('还没有到达乌兰巴托的包裹。','УБ-д ирсэн ачаа одоогоор алга.')+'</div>')+'</form>');
  total();
}
function total(){const f=$('give'),out=f&&f.querySelector('[data-total]');if(!out)return;let sum=0;f.querySelectorAll('input[name=pid]:checked').forEach(c=>sum+=Number(c.dataset.amount));out.textContent=T('应收：','Авах төлбөр: ')+mnt(sum)}

// ---- Events ------------------------------------------------------------------------------------------------
document.addEventListener('submit',async e=>{
  const f=e.target;
  if(f.id==='recv'){
    e.preventDefault();const err=f.querySelector('[data-err]'),g=Math.round(parseFloat(String(f.elements.weight.value).replace(',','.'))*1000);err.textContent='';
    if(!(g>0)){err.textContent=T('请输入重量。','Жинг оруулна уу.');return}
    if(f.elements.phone.value&&!/^\d{8}$/.test(f.elements.phone.value)){err.textContent=T('手机号应为8位数字。','Утас 8 оронтой байна.');return}
    try{const d=await api('warehouse-gyals-receive',{track:f.dataset.track,phone:f.elements.phone.value,weight_g:g});toast(d.parcel.code+' · '+kg(d.parcel.weight_g)+' · '+mnt(d.parcel.amount)+(d.needs_phone?T(' · 无电话',' · утасгүй'):''),!!d.needs_phone);done()}
    catch(e2){err.textContent=e2.message}
  }
  if(f.id==='give'){
    e.preventDefault();const ids=[...f.querySelectorAll('input[name=pid]:checked')].map(c=>Number(c.value)),err=f.querySelector('[data-err]');
    if(!ids.length){err.textContent=T('请选择包裹。','Ачаагаа сонгоно уу.');return}
    try{const d=await api('warehouse-gyals-move',{ids,to:'delivered',paid:true});toast(T('已交付 ','Олголоо: ')+d.moved);done()}catch(e2){err.textContent=e2.message}
  }
});
document.addEventListener('change',e=>{if(e.target.name==="pid")total()});
document.addEventListener('click',async e=>{
  const el=s=>e.target.closest(s);let n;
  if(n=el('[data-tab]')){tab=tab===n.dataset.tab?'':n.dataset.tab;stage('');if(!tab){$('list').classList.add('hidden');renderTabs()}else refresh();return}
  if(n=el('[data-move]')){
    const [from,to]=n.dataset.move.split('|');
    if(!confirm(to==='transit'?T('确认在库包裹已全部装车发出？','Агуулахад байгаа бүх ачааг ачиж гаргасан уу?'):T('确认在途包裹已全部到达乌兰巴托？','Замд яваа бүх ачаа УБ-д ирсэн үү?')))return;
    try{const d=await api('warehouse-gyals-move',{from,to});toast('Гялс · '+d.moved);refresh()}catch(err){toast(err.message,true)}
    return;
  }
  if(n=el('[data-parcel]')){try{const d=await api('warehouse-gyals&q='+(tab?'&status='+tab:'')),p=d.parcels.find(x=>x.id===Number(n.dataset.parcel));if(p){$('list').classList.add('hidden');role==='erenhot'&&p.status==='registered'?receiveCard(p.track,p):parcelCard(p)}}catch(err){toast(err.message,true)}return}
  if(n=el('[data-give]')){try{const d=await api('warehouse-gyals-move',{ids:[Number(n.dataset.give)],to:'delivered',paid:true});toast(T('已交付','Олголоо'));done()}catch(err){toast(err.message,true)}return}
});
$('h-lang').addEventListener('click',()=>{lang=lang==='zh'?'mn':'zh';localStorage.setItem('gs-wh-lang',lang);paint();refresh()});
function paint(){
  document.documentElement.lang=lang==='zh'?'zh':'mn';
  document.querySelectorAll('[data-t]').forEach(n=>{const p=n.dataset.t.split('|');n.textContent=T(p[0],p[1])});
  $('h-lang').textContent=lang==='zh'?'Монгол':'中文';
  $('code').placeholder=role==='erenhot'?T('扫描或输入快递单号','Трак дугаар уншуулах / бичих'):T('手机号 / 快递单号 / GC 码','Утас · трак · GC код');
  $('hint').textContent=role==='erenhot'?T('扫描快递单 → 填手机号和重量 → 收货。运费自动计算。','Трак уншуулна → утас, жин бичнэ → хүлээн авна. Үнэ автоматаар бодогдоно.'):T('输入客户手机号 → 收款 → 交付。','Хэрэглэгчийн утсыг бичнэ → төлбөр авна → олгоно.');
  renderTabs();
}
document.addEventListener('DOMContentLoaded',async()=>{
  try{if(localStorage.getItem('gs-wh-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}
  try{
    const s=await api('warehouse-session');if(!s.authenticated){location.replace('index.html');return}
    csrf=s.csrf||'';const w=s.warehouses.find(x=>x.location===s.location)||{};role=w.role||s.location;
    lang=localStorage.getItem('gs-wh-lang')||(role==='erenhot'?'zh':'mn');$('h-name').textContent=(w.name||w.city||'');
    tab=role==='erenhot'?'erenhot':'ub';paint();await refresh();$('code').focus();
  }catch(err){toast(err.message,true)}
});
})();
