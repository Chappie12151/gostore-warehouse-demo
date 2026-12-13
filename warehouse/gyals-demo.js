'use strict';
// ДЕМО: Гялс каргоны агуулахын API-г хөтөч дотор дуурайна. Жишээ өгөгдөл; зөвхөн энэ цонхонд түр хадгалагдана.
(function(){
  const role=()=>sessionStorage.getItem('demo-role')==='ulaanbaatar'?'ulaanbaatar':'erenhot';
  const SEED=[
    {id:1,code:'GC-000001',track:'YT7700000011',phone:'99001122',name:'Бат',weight_g:0,amount:0,paid:false,status:'registered',shelf:''},
    {id:2,code:'GC-000002',track:'SF7700000012',phone:'88003344',name:'Сараа',weight_g:800,amount:12000,paid:false,status:'erenhot',shelf:''},
    {id:3,code:'GC-000003',track:'JD7700000013',phone:'',name:'',weight_g:450,amount:9000,paid:false,status:'erenhot',shelf:''},
    {id:4,code:'GC-000004',track:'ZT7700000014',phone:'95005566',name:'Болд',weight_g:2100,amount:19500,paid:false,status:'transit',shelf:''},
    {id:5,code:'GC-000005',track:'YD7700000015',phone:'99001122',name:'Бат',weight_g:1300,amount:15000,paid:false,status:'ub',shelf:'B2'},
    {id:6,code:'GC-000006',track:'YT7700000016',phone:'91007788',name:'Номин',weight_g:500,amount:9000,paid:true,status:'delivered',shelf:''}];
  let db;try{db=JSON.parse(sessionStorage.getItem('demo-gyals'))}catch(e){}
  if(!Array.isArray(db))db=SEED;
  const save=()=>sessionStorage.setItem('demo-gyals',JSON.stringify(db));
  const LABEL={registered:['客户已登记','Бүртгүүлсэн'],erenhot:['二连在库','Эрээнд байгаа'],transit:['在途','Замд яваа'],ub:['待取货','Олгоход бэлэн'],delivered:['已交付','Олгосон']};
  const price=g=>9000+Math.max(0,Math.ceil((g-500)/250))*1500;
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  const real=window.fetch.bind(window);
  window.fetch=function(input,init){
    const url=String(typeof input==='string'?input:input.url);
    if(!url.includes('api/index.php'))return real(input,init);
    const q=new URL(url,location.href).searchParams,action=q.get('action')||'',zh=q.get('lang')==='zh';
    let body={};try{body=JSON.parse(init&&init.body||'{}')}catch(e){}
    const view=p=>Object.assign({},p,{status_label:LABEL[p.status][zh?0:1]});
    if(action==='warehouse-session')return Promise.resolve(json({authenticated:true,csrf:'demo',location:role(),warehouses:[{location:'erenhot',role:'erenhot',name:zh?'二连仓库':'Эрээн агуулах'},{location:'ulaanbaatar',role:'ulaanbaatar',name:zh?'乌兰巴托仓库':'Улаанбаатар агуулах'}]}));
    if(action==='warehouse-gyals'){
      const s=q.get('status')||'',text=(q.get('q')||'').toUpperCase(),counts={};db.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
      const parcels=db.filter(p=>(!s||p.status===s)&&(!text||p.track===text||p.code===text||p.phone===text)).sort((a,b)=>b.id-a.id).map(view);
      return Promise.resolve(json({counts,unknown:0,parcels}));
    }
    if(action==='warehouse-gyals-receive'){
      const g=Number(body.weight_g)||0;if(!(g>0))return Promise.resolve(json({error:zh?'请输入重量。':'Жинг оруулна уу.'},400));
      let p=db.find(x=>x.track===body.track);
      if(!p){const id=Math.max(...db.map(x=>x.id))+1;p={id,code:'GC-'+String(id).padStart(6,'0'),track:String(body.track).toUpperCase(),phone:'',name:'',shelf:'',paid:false};db.push(p)}
      if(body.phone&&!p.phone)p.phone=body.phone;
      Object.assign(p,{weight_g:g,amount:price(g),status:'erenhot'});save();
      return Promise.resolve(json({parcel:view(p),needs_phone:!p.phone}));
    }
    if(action==='warehouse-gyals-move'){
      let moved=0;db.forEach(p=>{if(body.ids?body.ids.includes(p.id)&&p.status!=='delivered':p.status===body.from){p.status=body.to;if(body.paid)p.paid=true;moved++}});save();
      return Promise.resolve(json({moved}));
    }
    return Promise.resolve(json({error:'demo'},400));
  };
  document.addEventListener('DOMContentLoaded',()=>{const b=document.createElement('div');b.textContent='ДЕМО · 演示 — жишээ өгөгдөл · 示例数据';b.style.cssText='position:fixed;left:50%;bottom:6px;transform:translateX(-50%);background:#132344;color:#fff;font:600 11px/1 sans-serif;padding:6px 12px;border-radius:999px;z-index:99;white-space:nowrap';document.body.append(b)});
})();
