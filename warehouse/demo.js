'use strict';
// ДЕМО: сервергүй. Агуулахын API-ийн хариуг хуурамч жишээ өгөгдлөөс (demo-data.js) буцаана; юу ч хадгалагдахгүй.
(function(){
  const role=()=>sessionStorage.getItem('demo-role')||'';
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  const NOSAVE='Демо хувилбар: өгөгдөл хадгалагдахгүй · 演示版：不会保存数据';
  const real=window.fetch.bind(window);
  window.fetch=function(input,init){
    const url=String(typeof input==='string'?input:input.url);
    if(!url.includes('api/index.php'))return real(input,init);
    const q=new URL(url,location.href).searchParams,action=q.get('action')||'',method=((init&&init.method)||'GET').toUpperCase(),data=window.DEMO_DATA[role()]||{};
    if(action==='warehouse-session')return Promise.resolve(json(role()?data['warehouse-session|']:{authenticated:false,location:'erenhot',warehouses:window.DEMO_DATA.erenhot['warehouse-session|'].warehouses,csrf:'demo'}));
    if(action==='warehouse-login'){let loc='erenhot';try{loc=JSON.parse(init.body).location||loc}catch(e){}sessionStorage.setItem('demo-role',window.DEMO_DATA[loc]?loc:'erenhot');return Promise.resolve(json({ok:true,location:loc,warehouses:window.DEMO_DATA.erenhot['warehouse-session|'].warehouses,csrf:'demo'}))}
    if(action==='warehouse-logout'){sessionStorage.removeItem('demo-role');return Promise.resolve(json({ok:true}))}
    if(method!=='GET')return Promise.resolve(json({error:NOSAVE},400));
    const key=q.get('id')||q.get('status')||'';
    let hit=data[action+'|'+key]??(action==='warehouse-orders'?data['warehouse-orders|all']:action==='warehouse-batches'?data['warehouse-batches|']:data[action+'|']);
    // Хайлт: жагсаалтыг код, нэр, трак дугаараар шүүнэ.
    const text=(q.get('q')||'').trim().toLowerCase();
    if(hit&&text&&action==='warehouse-orders'){const orders=hit.orders.filter(o=>JSON.stringify([o.id,o.title,o.customer,o.cargo_id,o.batch_id,o.inbound]).toLowerCase().includes(text));hit={...hit,orders,total:orders.length,more:false}}
    return Promise.resolve(hit?json(hit):json({error:action==='warehouse-order'||action==='warehouse-batch'?'Демо өгөгдөлд алга · 演示数据中没有':NOSAVE},404));
  };
  addEventListener('DOMContentLoaded',()=>{const b=document.createElement('div');b.textContent='ДЕМО · 演示 — жишээ өгөгдөл, хадгалагдахгүй · 示例数据，不保存';b.style.cssText='position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:160;background:#132344;color:#fff;font:600 12px/1.2 Arial,sans-serif;padding:7px 12px;border-radius:99px;opacity:.9;pointer-events:none;white-space:nowrap';document.body.append(b)});
})();
