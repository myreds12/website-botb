(function(){
"use strict";
/* ---------- login admin: data hanya diambil setelah sesi valid ---------- */
function el(id){return document.getElementById(id)}
function showLogin(msg){
  document.body.classList.add("locked");el("login").hidden=false;
  if(msg){el("lerr").textContent=msg}
  el("lu").focus();
}
el("lform").onsubmit=function(x){
  x.preventDefault();
  var b=el("lbtn");b.disabled=true;el("lerr").textContent="";
  BOTB.api("POST","/api/admin/login",{username:el("lu").value.trim(),password:el("lp").value}).then(function(){location.reload()},function(e){b.disabled=false;el("lerr").textContent=e.message;el("lp").select()});
};
BOTB.api("GET","/api/admin/me").then(function(me){
  return BOTB.ready(null,{admin:true}).then(function(){el("login").hidden=true;document.body.classList.remove("locked");boot(me)});
},function(e){showLogin(e.status===401?"":"Server tidak dapat dihubungi: "+e.message)});

function boot(ME){
  var D=BOTB.load();
  var $=function(id){return document.getElementById(id)};
  var esc=function(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var rp=function(n){return "Rp"+Math.round(+n||0).toLocaleString("id-ID")};
  var BLN=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  function tgl(s){var p=String(s).split("-");return p.length===3?(+p[2])+" "+BLN[+p[1]-1]+" "+p[0]:s}
  /* simpan ke server; hasil akhir (Promise true/false) mengikuti data server */
  function save(msg){
    renderNav();renderBell();
    return BOTB.save(D).then(function(ok){if(ok&&msg)toast(msg);return ok});
  }
  function toast(m,err){var d=document.createElement("div");if(err)d.className="e";d.textContent=m;$("toast").appendChild(d);setTimeout(function(){d.remove()},3200)}
  function ini(n){return String(n).trim().split(/\s+/).slice(0,2).map(function(w){return w[0]||""}).join("").toUpperCase()}
  function avc(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return "c"+(h%5+1)}
  var LBL={lunas:"Lunas",menunggu:"Menunggu",batal:"Batal"};
  var PST={PENDING:"Menunggu pembayaran",PAID:"Lunas",EXPIRED:"Kedaluwarsa",CANCELLED:"Dibatalkan",FAILED:"Gagal"};
  var EVS={open:"Penjualan dibuka",soon:"Segera hadir",done:"Selesai"};
  function pill(cls,txt){return '<span class="pill '+esc(cls)+'">'+esc(txt)+'</span>'}
  function stPill(s){return pill(s,LBL[s]||s)}
  function tierPill(s){return pill(s==="Tersisa sedikit"?"sedikit":s,s)}

  /* ---------- icons ---------- */
  function I(d,extra){return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'+(extra||"")+'>'+d+'</svg>'}
  var IC={
    check:I('<path d="M20 6 9 17l-5-5"/>'),
    dash:I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    order:I('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    event:I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>'),
    ticket:I('<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v1a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1a2 2 0 0 1 0-4 2 2 0 0 0 0-4V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" transform="translate(0 -.5)"/><path d="M14 5v14" stroke-dasharray="2 2"/>'),
    user:I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>'),
    home:I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    info:I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    doc:I('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>'),
    gear:I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    ext:I('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',' style="width:16px;height:16px"'),
    trash:I('<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    edit:I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
    eye:I('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    search:I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    filter:I('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    plus:I('<path d="M12 5v14M5 12h14"/>'),
    down:I('<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>'),
    up:I('<path d="m6 15 6-6 6 6"/>'),
    dn:I('<path d="m6 9 6 6 6-6"/>'),
    x:I('<path d="M6 6l12 12M18 6 6 18"/>'),
    money:I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
    clock:I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    sun:I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    layout:I('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>'),
    map:I('<path d="M4 20h16"/><path d="M8 20v-3a4 4 0 0 1 8 0v3"/><circle cx="6" cy="8" r="1.3"/><circle cx="12" cy="6" r="1.3"/><circle cx="18" cy="8" r="1.3"/><circle cx="8" cy="12.5" r="1.3"/><circle cx="16" cy="12.5" r="1.3"/>'),
    moon:I('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')
  };

  /* ---------- helpers on data ---------- */
  function tierBy(k){for(var i=0;i<D.tiers.length;i++)if(D.tiers[i].key===k)return D.tiers[i];return null}
  function sold(k,only){return D.orders.reduce(function(a,o){return a+(o.k===k&&(only?o.s===only:o.s!=="batal")?+o.q:0)},0)}
  function total(o){return (+o.p||0)*(+o.q||0)}
  function pending(){return D.orders.filter(function(o){return o.s==="menunggu"})}

  /* ---------- navigation ---------- */
  var PAGES=[
    {h:"MENU"},
    {id:"dashboard",t:"Dashboard",ic:"dash"},
    {id:"pesanan",t:"Pesanan",ic:"order",tag:function(){var n=pending().length;return n?'<span class="tag w">'+n+'</span>':""}},
    {id:"kategori",t:"Kategori Tiket",ic:"ticket"},
    {id:"denah",t:"Denah Venue",ic:"map"},
    {id:"event",t:"Event",ic:"event"},
    {id:"pembeli",t:"Pembeli",ic:"user"},
    {id:"gelang",t:"Penukaran Gelang",ic:"ticket"},
    {h:"KELOLA WEBSITE"},
    {id:"layout",t:"Layout Beranda",ic:"layout"},
    {id:"beranda",t:"Konten Beranda",ic:"home"},
    {id:"detail",t:"Detail Konser",ic:"info"},
    {id:"snk",t:"Syarat & Ketentuan",ic:"doc"},
    {h:"LAINNYA"},
    {id:"pengaturan",t:"Pengaturan",ic:"gear"},
    {ext:"../",t:"Lihat Situs",ic:"home"}
  ];
  function cur(){var h=location.hash.slice(1);return PAGES.some(function(p){return p.id===h})?h:"dashboard"}
  function renderNav(){
    var c=cur();
    $("nav").innerHTML=PAGES.map(function(p){
      if(p.h)return '<p class="sb-h">'+p.h+'</p>';
      if(p.ext)return '<a class="mi" href="'+p.ext+'" target="_blank" rel="noopener" title="'+p.t+'">'+IC[p.ic]+'<span>'+p.t+'</span><svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>';
      return '<a class="mi'+(p.id===c?' on':'')+'" href="#'+p.id+'" title="'+p.t+'"'+(p.id===c?' aria-current="page"':'')+'>'+IC[p.ic]+'<span>'+p.t+'</span>'+(p.tag?p.tag():"")+'</a>';
    }).join("");
  }
  function head(t,actions){return '<div class="ph"><h1>'+t+'</h1>'+(actions||'<div class="crumb"><a href="#dashboard">Home</a> › <b>'+t+'</b></div>')+'</div>'}

  /* ---------- dashboard ---------- */
  function vDashboard(){
    var ok=D.orders.filter(function(o){return o.s==="lunas"});
    var rev=ok.reduce(function(a,o){return a+total(o)},0),tix=ok.reduce(function(a,o){return a+ +o.q},0);
    var pend=pending(),pendRev=pend.reduce(function(a,o){return a+total(o)},0);
    var quota=D.tiers.reduce(function(a,t){return a+(+t.quota||0)},0),allSold=D.tiers.reduce(function(a,t){return a+sold(t.key)},0);
    var m=[
      ["money","Total pendapatan",rp(rev),ok.length+" pesanan lunas",""],
      ["ticket","Tiket terjual",tix,Math.round(allSold/Math.max(quota,1)*100)+"% kuota",""],
      ["order","Total pesanan",D.orders.length,D.orders.filter(function(o){return o.s==="batal"}).length+" batal","w"],
      ["clock","Menunggu pembayaran",pend.length,rp(pendRev),"w"]
    ];
    return head("Dashboard")+
    '<div class="grid4">'+m.map(function(x){return '<div class="met"><div class="ico">'+IC[x[0]]+'</div><div class="row"><div><span>'+x[1]+'</span><b>'+esc(x[2])+'</b></div><span class="trend '+x[4]+'">'+esc(x[3])+'</span></div></div>'}).join("")+'</div>'+
    '<div class="grid2"><div class="card"><div class="card-h"><div><h3>Penjualan 14 hari terakhir</h3><p>Pendapatan dari pesanan lunas per hari</p></div><div class="legend"><span><i></i>Pendapatan</span></div></div><div class="card-b">'+chart()+'</div></div>'+
    evRevCard()+'</div>'+
    supCard()+
    ordersCard(true);
  }
  /* tiket lunas per tim pendukung */
  function supCard(){
    var cols={Bulungan:"#1C37E8",Teladan:"#D01A2C",Mahakam:"#0E9F96",Umum:"#667085"},m={},tot=0;
    (D.site.teams||[]).forEach(function(t){m[String(t).toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase()})]=0});m.Umum=0;
    D.orders.forEach(function(o){if(o.s==="lunas"){var k=o.sp||"Umum";m[k]=(m[k]||0)+ +o.q;tot+=+o.q}});
    return '<div class="card"><div class="card-h"><div><h3>Tiket per pendukung</h3><p>Tiket lunas menurut tim yang didukung pembeli</p></div></div><div class="card-b"><div class="supbars">'+Object.keys(m).map(function(k){var pc=tot?Math.round(m[k]/tot*100):0;return '<div class="sb-row"><span class="sb-n">'+esc(k)+'</span><div class="sb-bar"><i style="width:'+pc+'%;background:'+(cols[k]||"#667085")+'"></i></div><span class="sb-v"><b>'+m[k]+'</b> tiket · '+pc+'%</span></div>'}).join("")+'</div></div></div>';
  }
  /* Pendapatan per event: angka dummy untuk demo; event pertama ditambah pesanan lunas sungguhan */
  var EVDUMMY=[{rev:245750000,tix:312,target:600000000},{rev:38500000,tix:140,target:350000000},{rev:21000000,tix:70,target:400000000},{rev:512400000,tix:1600,target:480000000}];
  function evRevCard(){
    var ok=D.orders.filter(function(o){return o.s==="lunas"});
    var live={rev:ok.reduce(function(a,o){return a+total(o)},0),tix:ok.reduce(function(a,o){return a+ +o.q},0)};
    var rows=D.events.map(function(v,i){
      var d=EVDUMMY[i]||{rev:0,tix:0,target:0},rev=d.rev+(i===0?live.rev:0),tix=d.tix+(i===0?live.tix:0);
      return {v:v,rev:rev,tix:tix,target:d.target,col:String(v.g||"#465FFF").split(",")[0]};
    });
    var sum=rows.reduce(function(a,r){return a+r.rev},0),tsum=rows.reduce(function(a,r){return a+r.tix},0);
    return '<div class="card"><div class="card-h"><div><h3>Pendapatan per event</h3><p>'+rows.length+' event · data simulasi</p></div></div><div class="card-b">'+
      rows.map(function(r){var pc=r.target?Math.round(r.rev/r.target*100):0,nm=String(r.v.n).replace(/^Battle of the Bands(\s\d{4})?:\s*/,"");
        return '<div class="qrow"><div class="top2"><b><i class="swatch" style="background:'+esc(r.col)+'"></i>'+esc(nm)+'</b><b>'+rp(r.rev)+'</b></div>'+
        '<div class="top2" style="margin-top:-4px"><span>'+esc(r.v.c)+' · '+pill(r.v.s,EVS[r.v.s]||r.v.s)+'</span><span>'+r.tix.toLocaleString("id-ID")+' tiket</span></div>'+
        '<div class="prog"><div class="bar" style="flex:1"><i style="width:'+Math.min(100,pc)+'%;background:'+esc(r.col)+'"></i></div><small title="Pencapaian target pendapatan">'+pc+'%</small></div></div>'}).join("")+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-top:1px dashed var(--line);padding-top:14px;margin-top:4px;color:var(--muted)"><span>Total '+tsum.toLocaleString("id-ID")+' tiket</span><b style="font-size:18px">'+rp(sum)+'</b></div>'+
      '<p class="note" style="margin:6px 0 0">Persentase = pencapaian target pendapatan tiap event.</p></div></div>';
  }
  function chart(){
    var days=[],map={};
    for(var i=13;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);var k=d.toISOString().slice(0,10);days.push(k);map[k]=0}
    D.orders.forEach(function(o){if(o.s==="lunas"&&map[o.d]!=null)map[o.d]+=total(o)});
    var mx=Math.max.apply(null,days.map(function(k){return map[k]}).concat([1]));
    var step=Math.pow(10,Math.floor(Math.log10(mx)));var top=Math.ceil(mx/step)*step;
    var W=640,H=240,L=48,B=24,cw=(W-L)/days.length,h="";
    for(var g=0;g<=4;g++){var y=10+(H-B-10)*(1-g/4),v=top*g/4;h+='<line class="gl" x1="'+L+'" x2="'+W+'" y1="'+y+'" y2="'+y+'"/><text x="'+(L-8)+'" y="'+(y+4)+'" text-anchor="end">'+(v>=1e6?(v/1e6).toLocaleString("id-ID",{maximumFractionDigits:1})+"jt":v>=1e3?Math.round(v/1e3)+"rb":v)+'</text>'}
    days.forEach(function(k,i){var v=map[k],bh=(H-B-10)*v/top,x=L+i*cw+cw*.22;h+='<rect class="b" x="'+x.toFixed(1)+'" y="'+(H-B-bh).toFixed(1)+'" width="'+(cw*.56).toFixed(1)+'" height="'+Math.max(bh,v?2:0).toFixed(1)+'" rx="4"><title>'+tgl(k)+': '+rp(v)+'</title></rect><text x="'+(L+i*cw+cw/2).toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle">'+(+k.slice(8))+'</text>'});
    return '<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Grafik pendapatan harian">'+h+'</svg>';
  }

  /* ---------- orders ---------- */
  var OQ="",OF="semua",OK="semua",OP=1,SEL={},PER=10;
  function ordList(){
    var q=OQ.toLowerCase();
    return D.orders.filter(function(o){return (OF==="semua"||o.s===OF)&&(OK==="semua"||o.k===OK)&&(o.id+" "+o.n+" "+o.e).toLowerCase().indexOf(q)>-1});
  }
  function ordersCard(compact){
    return '<div class="card" id="ocard"><div class="card-h"><div><h3>'+(compact?'Pesanan terbaru':'Semua pesanan')+'</h3>'+(compact?'':'<p id="ocount"></p>')+'</div><div class="tools">'+
      (compact?'<a class="btn" href="#pesanan">Lihat semua</a>':
      '<div class="inp">'+IC.search+'<input id="oq" placeholder="Cari..." aria-label="Cari pesanan" value="'+esc(OQ)+'"></div>'+
      '<select class="sel" id="of" aria-label="Filter status"><option value="semua">Semua status</option><option value="lunas">Lunas</option><option value="menunggu">Menunggu</option><option value="batal">Batal</option></select>'+
      '<select class="sel" id="ok" aria-label="Filter kategori"><option value="semua">Semua kategori</option>'+D.tiers.map(function(t){return '<option value="'+esc(t.key)+'">'+esc(t.name)+'</option>'}).join("")+'</select>'+
      '<button class="btn" id="oexp">'+IC.down+'Export CSV</button><button class="btn p" id="oadd">'+IC.plus+'Tambah</button>')+
      '</div></div><div id="obulk"></div><div class="tw"><table class="t"><thead><tr>'+(compact?'':'<th style="width:40px"><input type="checkbox" class="cb" id="oall" aria-label="Pilih semua"></th>')+'<th>ID Pesanan</th><th>Pembeli</th><th>Kategori</th><th>Jumlah</th><th>Total</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="otb" data-c="'+(compact?1:0)+'"></tbody></table></div>'+(compact?'':'<div class="pg" id="opg"></div>')+'</div>';
  }
  function drawOrders(){
    var tb=$("otb");if(!tb)return;
    var compact=tb.dataset.c==="1",all=compact?D.orders:ordList(),pages=Math.max(1,Math.ceil(all.length/PER));
    if(OP>pages)OP=pages;
    var rows=compact?all.slice(0,5):all.slice((OP-1)*PER,OP*PER);
    tb.innerHTML=rows.length?rows.map(function(o){
      return '<tr>'+(compact?'':'<td><input type="checkbox" class="cb" data-sel="'+esc(o.id)+'"'+(SEL[o.id]?' checked':'')+' aria-label="Pilih '+esc(o.id)+'"></td>')+
      '<td class="strong">'+esc(o.id)+'</td><td><div class="cu"><span class="av '+avc(o.e||o.n)+'">'+esc(ini(o.n))+'</span><div><b>'+esc(o.n)+'</b><small>'+esc(o.e)+'</small></div></div></td>'+
      '<td>'+esc(o.t)+(o.seats&&o.seats.length?'<br><small class="note">Kursi '+esc(o.seats.join(", "))+'</small>':'')+'</td><td>'+esc(o.q)+'</td><td class="strong">'+rp(total(o))+'</td><td>'+tgl(o.d)+'</td><td>'+stPill(o.s)+(o.pay&&o.pay.channel?'<br><small class="note">'+esc(o.pay.channel)+'</small>':'')+'</td>'+
      '<td><div class="act"><button data-view="'+esc(o.id)+'" aria-label="Lihat '+esc(o.id)+'">'+IC.eye+'</button><button class="del" data-del="'+esc(o.id)+'" aria-label="Hapus '+esc(o.id)+'">'+IC.trash+'</button></div></td></tr>';
    }).join(""):'<tr><td colspan="9" class="empty">Tidak ada pesanan yang cocok. Ubah kata kunci atau filter.</td></tr>';
    if(compact)return;
    $("ocount").textContent=all.length+" pesanan"+(all.length!==D.orders.length?" dari "+D.orders.length:"");
    var ids=rows.map(function(o){return o.id});
    $("oall").checked=ids.length>0&&ids.every(function(i){return SEL[i]});
    var n=Object.keys(SEL).filter(function(k){return SEL[k]}).length;
    $("obulk").innerHTML=n?'<div class="bulk"><span>'+n+' pesanan dipilih</span><button class="btn sm" data-bulk="lunas">Tandai lunas</button><button class="btn sm" data-bulk="menunggu">Tandai menunggu</button><button class="btn sm" data-bulk="batal">Batalkan</button><button class="btn sm d" data-bulk="hapus">Hapus</button><button class="btn sm" data-bulk="clear">Batal pilih</button></div>':"";
    var start=all.length?(OP-1)*PER+1:0,end=Math.min(OP*PER,all.length),nums="";
    for(var p=1;p<=pages;p++)nums+='<button data-pg="'+p+'"'+(p===OP?' class="on" aria-current="page"':'')+'>'+p+'</button>';
    $("opg").innerHTML='<span>Menampilkan '+start+'–'+end+' dari '+all.length+'</span><div class="nums"><button data-pg="'+(OP-1)+'"'+(OP<=1?' disabled':'')+' aria-label="Sebelumnya">‹</button>'+nums+'<button data-pg="'+(OP+1)+'"'+(OP>=pages?' disabled':'')+' aria-label="Berikutnya">›</button></div>';
  }
  function vPesanan(){return head("Pesanan")+ordersCard(false)}
  function findOrder(id){for(var i=0;i<D.orders.length;i++)if(D.orders[i].id===id)return i;return -1}
  function viewOrder(id){
    var o=D.orders[findOrder(id)];if(!o)return;
    modal('<div class="mdl-h"><div><h3>Pesanan '+esc(o.id)+'</h3><p>Dibuat '+tgl(o.d)+'</p></div><button class="ibtn" data-close aria-label="Tutup">'+IC.x+'</button></div><div class="mdl-b"><dl class="dl">'+
      '<dt>Pembeli</dt><dd>'+esc(o.n)+'</dd>'+(o.nik?'<dt>No. KTP</dt><dd>'+esc(o.nik)+'</dd>':'')+(o.ph?'<dt>No. HP</dt><dd><a href="https://wa.me/62'+esc(String(o.ph).replace(/^0/,""))+'" target="_blank" rel="noopener">'+esc(o.ph)+' ↗</a></dd>':'')+'<dt>Email</dt><dd>'+esc(o.e)+'</dd><dt>Pendukung</dt><dd>'+esc(o.sp||"Umum")+'</dd><dt>Event</dt><dd>'+esc(D.event.name)+'</dd><dt>Kategori</dt><dd>'+esc(o.t)+'</dd>'+
      (o.seats&&o.seats.length?'<dt>Kursi</dt><dd>'+o.seats.map(function(x){return esc(seatLbl(x))}).join("<br>")+'</dd>':'')+
      '<dt>Jumlah</dt><dd>'+esc(o.q)+' × '+rp(o.p)+'</dd><dt>Total</dt><dd>'+rp(total(o))+'</dd>'+
      (o.pay?'<dt>Pembayaran</dt><dd>'+esc(PST[o.pay.status]||o.pay.status)+(o.pay.method?' · '+esc(o.pay.method)+' '+esc(o.pay.channel||''):'')+'</dd><dt>ID invoice</dt><dd style="word-break:break-all">'+esc(o.pay.inv)+'</dd>'+(o.pay.va?'<dt>No. VA / kode</dt><dd>'+esc(o.pay.va)+'</dd>':'')+(o.pay.paidAt?'<dt>Dibayar</dt><dd>'+new Date(o.pay.paidAt).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})+'</dd>':''):'')+
      (o.s==="menunggu"&&o.pay&&o.key?'<dt>Link bayar</dt><dd><a href="../checkout.html?order='+encodeURIComponent(o.id)+'&key='+encodeURIComponent(o.key)+'" target="_blank" rel="noopener">Buka halaman pembayaran ↗</a></dd>':'')+
      (o.s==="lunas"?'<dt>E-ticket</dt><dd>'+o.q+' tiket · '+(o.rd||[]).length+' sudah ditukar gelang<br><small class="note">'+mailTxt(o)+'</small><div class="tools" style="margin-top:8px">'+(o.key?'<a class="btn sm" href="../checkout.html?order='+encodeURIComponent(o.id)+'&key='+encodeURIComponent(o.key)+'" target="_blank" rel="noopener">Buka e-ticket ↗</a>':'')+'<a class="btn sm" href="../api/admin/outbox/'+encodeURIComponent(o.id)+'" target="_blank" rel="noopener">Lihat email ↗</a><button class="btn sm" id="mmail">Kirim ulang email</button></div></dd>':'')+
      (o.att&&o.att.length?'<dt>Pengunjung</dt><dd>'+o.att.map(esc).join("<br>")+'</dd>':'')+
      '</dl><div class="fld" style="margin-top:20px"><label for="mst">Status pesanan</label><select id="mst"><option value="menunggu">Menunggu pembayaran</option><option value="lunas">Lunas</option><option value="batal">Batal</option></select><small>Pesanan batal tidak menghitung kuota dan kursinya kembali tersedia.</small></div></div>'+
      '<div class="form-f"><button class="btn" data-close>Tutup</button><button class="btn p" id="msave">Simpan status</button></div>');
    $("mst").value=o.s;
    if($("mmail"))$("mmail").onclick=function(){var b=this;b.disabled=true;b.textContent="Mengirim…";BOTB.api("POST","/api/admin/orders/"+encodeURIComponent(o.id)+"/email",{}).then(function(r){toast(r.mail&&r.mail.sentAt?"E-ticket dikirim ulang ke "+o.e+".":r.mail&&r.mail.error?"Gagal kirim: "+r.mail.error:"E-ticket dibuat ulang (SMTP belum diatur, tersimpan di outbox).",!!(r.mail&&r.mail.error));b.disabled=false;b.textContent="Kirim ulang email";BOTB.refresh()},function(e){toast(e.message,true);b.disabled=false;b.textContent="Kirim ulang email"})};
    $("msave").onclick=function(){o.s=$("mst").value;if(o.pay){var ps={lunas:"PAID",batal:"CANCELLED",menunggu:"PENDING"}[o.s];if(ps!==o.pay.status){o.pay.status=ps;if(ps==="PAID"&&!o.pay.paidAt){o.pay.paidAt=Date.now();o.pay.method=o.pay.method||"Manual";o.pay.channel=o.pay.channel||"Dikonfirmasi admin"}}}save("Status "+o.id+" diubah ke "+LBL[o.s]+".");closeModal();route()};
  }
  function addOrder(){
    modal('<div class="mdl-h"><div><h3>Tambah pesanan</h3><p>Untuk penjualan di loket atau pesanan manual.</p></div><button class="ibtn" data-close aria-label="Tutup">'+IC.x+'</button></div><div class="mdl-b"><div class="fg">'+
      fld("an","Nama pembeli","","full")+fld("ae","Email","","full")+
      '<div class="fld"><label for="ak">Kategori</label><select id="ak">'+D.tiers.map(function(t){return '<option value="'+esc(t.key)+'">'+esc(t.name)+' · '+rp(t.p)+'</option>'}).join("")+'</select></div>'+
      fld("aq","Jumlah tiket","1","",'type="number" min="1" max="6"')+
      '<div class="fld full"><label for="as">Status</label><select id="as"><option value="lunas">Lunas</option><option value="menunggu">Menunggu pembayaran</option></select></div>'+
      '<p class="fld full err" id="aerr" style="margin:0"></p></div></div><div class="form-f"><button class="btn" data-close>Batal</button><button class="btn p" id="asave">Simpan pesanan</button></div>');
    $("asave").onclick=function(){
      var n=$("an").value.trim(),e=$("ae").value.trim(),k=$("ak").value,q=parseInt($("aq").value,10),t=tierBy(k);
      if(n.length<3)return void($("aerr").textContent="Isi nama pembeli, minimal 3 huruf.");
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return void($("aerr").textContent="Isi email yang valid, contoh: nama@email.com.");
      if(!(q>=1&&q<=6))return void($("aerr").textContent="Jumlah tiket 1 sampai 6.");
      if(sold(k)+q>(+t.quota||0))return void($("aerr").textContent="Kuota "+t.name+" tidak cukup. Sisa "+Math.max(0,(+t.quota||0)-sold(k))+" tiket.");
      var id=(D.site.prefix||"PK")+"-"+Math.random().toString(36).slice(2,8).toUpperCase();
      D.orders.unshift({id:id,n:n,e:e,k:k,t:t.name,q:q,p:+t.p,d:new Date().toISOString().slice(0,10),s:$("as").value,seats:[],att:[]});
      save("Pesanan "+id+" ditambahkan.");closeModal();route();
    };
    $("an").focus();
  }
  function seatLbl(id){var p=String(id).split("-");if(p.length!==3)return id;var o=secOf(p[0]);return (o?o.name:"Sektor "+p[0])+" · baris "+p[1]+" · no. "+p[2]}
  function mailTxt(o){var m=o.mail||{};if(m.seed)return "Pesanan contoh: email tidak dikirim.";if(m.sentAt)return "Email terkirim ke "+esc(o.e)+" · "+new Date(m.sentAt).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"});if(m.error)return "Email gagal: "+esc(m.error);if(m.outbox)return "SMTP belum diatur: email tersimpan di outbox server.";return "Email sedang diproses…"}
  function exportCSV(){
    var rows=[["ID","Nama","No. KTP","No. HP","Email","Pendukung","Kategori","Kursi","Jumlah","Harga","Total","Tanggal","Status","Gelang ditukar"]].concat(ordList().map(function(o){return [o.id,o.n,o.nik?"'"+o.nik:"",o.ph?"'"+o.ph:"",o.e,o.sp||"",o.t,(o.seats||[]).join(" "),o.q,o.p,total(o),o.d,LBL[o.s],(o.rd||[]).length]}));
    var csv=rows.map(function(r){return r.map(function(c){c=String(c);return /[",\n;]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(",")}).join("\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+csv],{type:"text/csv"}));a.download="pesanan-botb.csv";a.click();
    toast("CSV berisi "+(rows.length-1)+" pesanan diunduh.");
  }

  /* ---------- tiers ---------- */
  function vKategori(){
    return head("Kategori Tiket")+'<div class="card"><div class="card-h"><div><h3>Kategori tiket</h3><p>'+esc(D.event.name)+' · '+esc(D.event.venue)+'. Harga dan kuota langsung dipakai di halaman beli tiket.</p></div></div><div class="tw"><table class="t"><thead><tr><th>Kategori</th><th>Sektor</th><th>Harga</th><th>Terjual / Kuota</th><th>Sisa</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'+
    D.tiers.map(function(t,i){var s=sold(t.key),q=+t.quota||0,left=Math.max(0,q-s),pc=q?Math.min(100,Math.round(s/q*100)):0,st=t.status==="Habis"||left<=0?"Habis":t.status;
      return '<tr><td class="strong"><i class="swatch" style="background:'+esc(t.col)+'"></i>'+esc(t.name)+'</td><td>'+secText(t)+'</td><td class="strong">'+rp(t.p)+'</td><td><div class="prog"><div class="bar"><i style="width:'+pc+'%"></i></div><small>'+s+'/'+q+'</small></div></td><td>'+left+'</td><td>'+tierPill(st)+'</td><td><div class="act"><button data-tier="'+i+'" aria-label="Ubah '+esc(t.name)+'">'+IC.edit+'</button></div></td></tr>'}).join("")+
    '</tbody></table></div></div><p class="note">Kategori dipetakan ke sektor denah aktif: '+esc((actVen()||{}).name||"-")+' ('+(actVen()?venSeats(actVen()).toLocaleString("id-ID"):0)+' kursi), diatur di menu <a href="#denah">Denah Venue</a>. Sektor yang tidak masuk kategori mana pun tampil merah sebagai "Tidak dijual". Urutan kategori: Platinum, Gold, Silver, Bronze. Jika dua kategori memakai sektor yang sama, keduanya berbagi kursi di sektor itu. Status "Habis" otomatis muncul saat kuota terpenuhi.</p>';
  }
  /* denah venue untuk pemetaan sektor */
  function secOf(id){var v=actVen();if(v)for(var i=0;i<v.sectors.length;i++)if(v.sectors[i].id===id)return v.sectors[i];return null}
  function secCount(id){var VEN=actVen();if(!VEN)return 0;for(var i=0;i<VEN.sectors.length;i++)if(VEN.sectors[i].id===id)return VEN.sectors[i].seats.length;return 0}
  function secText(t){var l=t.sectors||[];if(!l.length)return '<span class="note">Tanpa kursi</span>';var n=l.reduce(function(a,s){return a+secCount(s)},0);return esc(l.map(function(s){var o=secOf(s);return o?o.name:s+" (tidak ada di denah)"}).join(", "))+(actVen()?'<br><small class="note">'+n+' kursi</small>':'')}
  function editTier(i){
    var t=D.tiers[i],VEN=actVen();
    modal('<div class="mdl-h"><div><h3>Ubah kategori '+esc(t.name)+'</h3><p>Terjual '+sold(t.key)+' tiket.</p></div><button class="ibtn" data-close aria-label="Tutup">'+IC.x+'</button></div><div class="mdl-b"><div class="fg">'+
      fld("tn","Nama kategori",t.name)+'<div class="fld"><label for="tc">Warna di denah</label><input type="color" id="tc" value="'+esc(t.col)+'"></div>'+
      fld("td","Deskripsi",t.desc,"full")+fld("tp","Harga (Rp)",t.p,"",'type="number" min="0" step="1000"')+fld("tq","Kuota tiket",t.quota,"",'type="number" min="0"')+
      '<div class="fld full"><label>Sektor di denah</label><div class="secpick" id="tsec">'+(VEN?VEN.sectors.map(function(sc){var on=(t.sectors||[]).indexOf(sc.id)>-1,other=D.tiers.filter(function(x){return x!==t&&(x.sectors||[]).indexOf(sc.id)>-1}).map(function(x){return x.name});return '<label class="chk"><input type="checkbox" value="'+sc.id+'"'+(on?' checked':'')+'><span><b>'+esc(sc.name)+'</b> · '+sc.seats.length+' kursi'+(other.length?'<small> · juga: '+esc(other.join(", "))+'</small>':'')+'</span></label>'}).join(""):'<p class="note">Denah belum termuat.</p>')+'</div><small id="tcap"></small></div>'+
      '<div class="fld full"><label for="ts">Status stok</label><select id="ts"><option>Tersedia</option><option>Tersisa sedikit</option><option>Habis</option></select><small>Ditampilkan di bawah tombol pesan pada situs.</small></div>'+
      '<p class="fld full err" id="terr" style="margin:0"></p></div></div><div class="form-f"><button class="btn" data-close>Batal</button><button class="btn p" id="tsave">Simpan</button></div>');
    $("ts").value=t.status;
    function picked(){return [].map.call(document.querySelectorAll("#tsec input:checked"),function(c){return c.value})}
    function cap(){var n=picked().reduce(function(a,s){return a+secCount(s)},0);$("tcap").textContent="Kapasitas sektor terpilih: "+n+" kursi.";return n}
    if(VEN){cap();$("tsec").addEventListener("change",cap)}
    $("tsave").onclick=function(){
      var n=$("tn").value.trim(),p=+$("tp").value,q=+$("tq").value;
      if(!n)return void($("terr").textContent="Nama kategori wajib diisi.");
      if(!(p>=0))return void($("terr").textContent="Harga harus berupa angka.");
      if(!(q>=0))return void($("terr").textContent="Kuota harus berupa angka.");
      if(VEN&&picked().length&&q>cap())return void($("terr").textContent="Kuota ("+q+") melebihi kapasitas sektor terpilih ("+cap()+" kursi).");
      if(VEN)t.sectors=picked();
      t.name=n;t.desc=$("td").value.trim();t.p=p;t.quota=q;t.col=$("tc").value;t.status=$("ts").value;
      D.orders.forEach(function(o){if(o.k===t.key)o.t=n});
      save("Kategori "+n+" disimpan.");closeModal();route();
    };
  }

  /* ---------- events ---------- */
  function vEvent(){
    return head("Event",'<button class="btn p" id="evadd">'+IC.plus+'Tambah event</button>')+'<div class="card"><div class="card-h"><div><h3>Daftar event</h3><p>Tampil di halaman Event pada situs. Hanya event berstatus "Penjualan dibuka" yang punya tombol beli.</p></div></div><div class="tw"><table class="t"><thead><tr><th>Event</th><th>Lokasi</th><th>Tanggal</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'+
    (D.events.length?D.events.map(function(v,i){var g=String(v.g||"#465FFF,#1D2939");
      return '<tr><td><div class="cu"><span class="poster" style="background:linear-gradient(140deg,'+esc(g)+')">'+esc(v.b)+'</span><div><b>'+esc(v.n)+'</b><small>'+esc(v.d)+'</small></div></div></td><td>'+esc(v.v)+'<br><small class="note">'+esc(v.c)+'</small></td><td>'+esc(v.t)+'</td><td>'+esc(v.p)+'</td><td>'+pill(v.s,EVS[v.s]||v.s)+'</td><td><div class="act">'+
      '<button data-evup="'+i+'" aria-label="Naikkan"'+(i===0?' disabled':'')+'>'+IC.up+'</button><button data-evdn="'+i+'" aria-label="Turunkan"'+(i===D.events.length-1?' disabled':'')+'>'+IC.dn+'</button><button data-ev="'+i+'" aria-label="Ubah">'+IC.edit+'</button><button class="del" data-evdel="'+i+'" aria-label="Hapus">'+IC.trash+'</button></div></td></tr>'}).join(""):'<tr><td colspan="6" class="empty">Belum ada event. Klik "Tambah event".</td></tr>')+
    '</tbody></table></div></div>';
  }
  function editEvent(i){
    var nw=i<0,v=nw?{b:"",g:"#465FFF,#D01A2C",n:"",d:"",v:"",c:"",t:"",p:"",s:"soon"}:D.events[i],g=String(v.g||"#465FFF,#1D2939").split(",");
    modal('<div class="mdl-h"><div><h3>'+(nw?'Tambah event':'Ubah event')+'</h3><p>'+(v.img?'Event ini memakai poster gambar di situs.':'Kartu event memakai gradasi warna di bawah.')+'</p></div><button class="ibtn" data-close aria-label="Tutup">'+IC.x+'</button></div><div class="mdl-b"><div class="fg">'+
      fld("en","Nama event",v.n,"full")+fld("ed","Deskripsi singkat",v.d,"full")+fld("ev","Venue",v.v)+fld("ec","Kota",v.c)+fld("et","Tanggal (teks)",v.t,"",'placeholder="29 Januari 2027"')+fld("eb","Label tanggal di banner",v.b,"",'placeholder="29 JAN"')+
      fld("ep","Teks harga",v.p,"",'placeholder="Mulai Rp350.000"')+'<div class="fld"><label for="es">Status</label><select id="es"><option value="open">Penjualan dibuka</option><option value="soon">Segera hadir</option><option value="done">Selesai</option></select></div>'+
      '<div class="fld"><label for="eg1">Warna gradasi 1</label><input type="color" id="eg1" value="'+esc(g[0])+'"></div><div class="fld"><label for="eg2">Warna gradasi 2</label><input type="color" id="eg2" value="'+esc(g[1]||g[0])+'"></div>'+
      '<p class="fld full err" id="eerr" style="margin:0"></p></div></div><div class="form-f"><button class="btn" data-close>Batal</button><button class="btn p" id="esave">Simpan</button></div>');
    $("es").value=v.s;
    $("esave").onclick=function(){
      if(!$("en").value.trim())return void($("eerr").textContent="Nama event wajib diisi.");
      var o=nw?{}:v;
      o.n=$("en").value.trim();o.d=$("ed").value.trim();o.v=$("ev").value.trim();o.c=$("ec").value.trim();o.t=$("et").value.trim();o.b=$("eb").value.trim();o.p=$("ep").value.trim();o.s=$("es").value;o.g=$("eg1").value+","+$("eg2").value;
      if(nw)D.events.push(o);
      save("Event "+o.n+" disimpan.");closeModal();route();
    };
  }

  /* ---------- customers ---------- */
  var CQ="";
  function vPembeli(){
    return head("Pembeli")+'<div class="card"><div class="card-h"><div><h3>Daftar pembeli</h3><p id="ccount"></p></div><div class="inp">'+IC.search+'<input id="cq" placeholder="Cari nama atau email..." aria-label="Cari pembeli" value="'+esc(CQ)+'"></div></div><div class="tw"><table class="t"><thead><tr><th>Pembeli</th><th>Pesanan</th><th>Tiket (lunas)</th><th>Total belanja (lunas)</th><th>Pesanan terakhir</th></tr></thead><tbody id="ctb"></tbody></table></div></div>';
  }
  function drawCust(){
    var m={},L=[];
    D.orders.forEach(function(o){var k=String(o.e).toLowerCase();if(!m[k]){m[k]={n:o.n,e:o.e,c:0,t:0,s:0,d:o.d};L.push(m[k])}var c=m[k];c.c++;if(o.s==="lunas"){c.t+=+o.q;c.s+=total(o)}if(o.d>c.d)c.d=o.d});
    var q=CQ.toLowerCase(),r=L.filter(function(c){return (c.n+" "+c.e).toLowerCase().indexOf(q)>-1}).sort(function(a,b){return b.s-a.s});
    $("ccount").textContent=L.length+" pembeli unik";
    $("ctb").innerHTML=r.length?r.map(function(c){return '<tr><td><div class="cu"><span class="av '+avc(c.e)+'">'+esc(ini(c.n))+'</span><div><b>'+esc(c.n)+'</b><small>'+esc(c.e)+'</small></div></div></td><td>'+c.c+'</td><td>'+c.t+'</td><td class="strong">'+rp(c.s)+'</td><td>'+tgl(c.d)+'</td></tr>'}).join(""):'<tr><td colspan="5" class="empty">Tidak ada pembeli yang cocok.</td></tr>';
  }

  /* ---------- website content ---------- */
  function fld(id,label,val,cls,attr){return '<div class="fld '+(cls||"")+'"><label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+esc(val)+'" '+(attr||"")+'></div>'}
  function formCard(title,sub,body,btn){return '<div class="card"><div class="card-h"><div><h3>'+title+'</h3><p>'+sub+'</p></div><a class="btn" href="../" target="_blank" rel="noopener">'+IC.eye+'Pratinjau</a></div><div class="card-b"><div class="fg">'+body+'</div></div><div class="form-f"><button class="btn" data-reset>Kembalikan</button><button class="btn p" id="'+btn+'">Simpan perubahan</button></div></div>'}
  function vBeranda(){
    var s=D.site,tm=s.teams||[];
    return head("Konten Beranda")+formCard("Hero beranda","Gambar hero sudah memuat judul & nama band. Teks pembuka, subjudul, dan nama band di bawah dipakai untuk mesin pencari dan pembaca layar; info venue dan teks tombol tampil di bawah gambar.",
      fld("sp","Teks pembuka",s.pre,"full")+fld("str","Subjudul",s.tribute,"full")+fld("st1","Band 1",tm[0]||"")+fld("st2","Band 2",tm[1]||"")+fld("st3","Band 3",tm[2]||"")+fld("scta","Teks tombol",s.cta)+
      fld("spill","Info venue, tanggal & jam",s.pill,"full"),"ssave")+
      formCard("Identitas situs","Judul tab browser dan awalan kode booking.",
      fld("stt","Judul halaman (tab browser)",s.title,"full")+fld("spx","Awalan kode booking",s.prefix,"",'maxlength="5"')+'<div class="fld"><label>&nbsp;</label><small>Contoh kode: <b id="pxex">'+esc(s.prefix)+'-A1B2C3</b></small></div>',"isave");
  }
  function vDetail(){
    var e=D.event;
    return head("Detail Konser")+formCard("Kartu tiket konser","Informasi pada kartu tiket di halaman Beli tiket.",
      fld("dn","Nama konser",e.name,"full")+fld("dg","Tagline / genre",e.genre,"full")+fld("dd","Tanggal",e.date)+fld("dt","Waktu",e.time)+fld("dv","Venue",e.venue)+fld("dc","Kota",e.city),"dsave");
  }
  var TL="id";
  function vSnk(){
    return head("Syarat & Ketentuan")+'<div class="card"><div class="card-h"><div><h3>Syarat dan ketentuan tiket</h3><p>Tampil di halaman Info. Setiap poin menjadi satu nomor; baris baru tetap dipertahankan.</p></div><div class="tabs" role="tablist"><button role="tab" data-tl="id"'+(TL==="id"?' class="on" aria-selected="true"':'')+'>Bahasa Indonesia</button><button role="tab" data-tl="en"'+(TL==="en"?' class="on" aria-selected="true"':'')+'>English</button></div></div><div class="card-b" id="tlist">'+
    D.tnc[TL].map(function(t,i){return '<div class="tnc-it"><span class="n">'+(i+1)+'</span><div class="fld"><textarea data-ti="'+i+'" aria-label="Poin '+(i+1)+'">'+esc(t)+'</textarea></div><div class="act"><button data-tu="'+i+'" aria-label="Naikkan"'+(i===0?' disabled':'')+'>'+IC.up+'</button><button data-td="'+i+'" aria-label="Turunkan"'+(i===D.tnc[TL].length-1?' disabled':'')+'>'+IC.dn+'</button><button class="del" data-tx="'+i+'" aria-label="Hapus poin '+(i+1)+'">'+IC.trash+'</button></div></div>'}).join("")+
    '</div><div class="form-f" style="justify-content:space-between"><button class="btn" id="tadd">'+IC.plus+'Tambah poin</button><button class="btn p" id="tsv">Simpan perubahan</button></div></div>';
  }
  function syncTnc(){[].forEach.call(document.querySelectorAll("[data-ti]"),function(a){D.tnc[TL][+a.dataset.ti]=a.value})}

  /* ---------- settings ---------- */
  function vPengaturan(){
    var kb=Math.round(JSON.stringify(D).length/1024);
    return head("Pengaturan")+
    '<div class="card"><div class="card-h"><div><h3>Cadangan data</h3><p>Data tersimpan di database server (SQLite, file data/botb.db, ±'+kb+' KB). Unduh cadangan JSON secara berkala; file ini juga bisa dipakai untuk memulihkan data.</p></div></div><div class="card-b tools"><button class="btn" id="bexp">'+IC.down+'Unduh cadangan (JSON)</button><label class="btn" style="cursor:pointer">'+IC.up+'Pulihkan dari file<input type="file" id="bimp" accept="application/json,.json" hidden></label></div></div>'+
    '<div class="card danger"><div class="card-h"><div><h3>Zona berbahaya</h3><p>Tindakan berikut tidak bisa dibatalkan.</p></div></div><div class="card-b tools"><button class="btn d" id="clrord">'+IC.trash+'Hapus semua pesanan</button><button class="btn d" id="rstall">Kembalikan semua data ke awal</button></div></div>';
  }
  function confirmBox(title,msg,label,fn){
    modal('<div class="mdl-h"><div><h3>'+title+'</h3><p>'+msg+'</p></div></div><div class="form-f" style="padding-top:20px"><button class="btn" data-close>Batal</button><button class="btn p" id="cok" style="background:var(--err);border-color:var(--err)">'+label+'</button></div>',true);
    $("cok").onclick=function(){closeModal();fn()};
  }

  /* ---------- layout beranda ---------- */
  var W=null,PDEV="desktop",OPEN={};
  var SECN={countdown:["Countdown hari H","Hitung mundur menuju konser"],tiers:["Kategori & harga tiket","Kartu kategori dari menu Kategori Tiket"],events:["Daftar event","Kartu event dari menu Event"],promo:["Banner promo","Banner ajakan dengan tombol beli"]};
  function sw(attr,on,label){return '<label class="sw" title="'+label+'"><input type="checkbox" '+attr+(on?' checked':'')+' aria-label="'+label+'"><span></span></label>'}
  function vLayout(){
    if(!W)W=BOTB.clone(D.layout);
    var H=W.hero,n=W.sections.length;
    var hero='<div class="lay-it fixed"><div class="lay-h"><span class="lay-n">'+IC.home+'</span><div class="lay-t"><b>Hero (gambar utama)</b><small>Selalu di paling atas</small></div>'+sw('data-lon="hero"',H.on!==false,"Tampilkan hero")+'<button class="lay-x" data-lopen="hero" aria-expanded="'+!!OPEN.hero+'" aria-label="Atur hero">'+IC.dn+'</button></div>'+
      (OPEN.hero?'<div class="lay-b"><div class="hero-pv" style="background-image:url(\''+(H.img?H.img:"../img/hero.jpg")+'\')"></div><div class="tools" style="margin:12px 0 16px"><label class="btn sm" style="cursor:pointer">'+IC.up+'Ganti gambar<input type="file" id="limg" accept="image/*" hidden></label>'+(H.img?'<button class="btn sm" id="limgdef">Pakai gambar default</button>':'')+'</div><small class="note" style="display:block;margin:-6px 0 14px">Disarankan gambar landscape ± 2560×1600 px. Gambar diperkecil otomatis.</small>'+
        '<label class="chk2"><input type="checkbox" class="cb" data-lh="pill"'+(H.pill!==false?' checked':'')+'> Tampilkan info venue, tanggal &amp; jam</label><label class="chk2"><input type="checkbox" class="cb" data-lh="cta"'+(H.cta!==false?' checked':'')+'> Tampilkan tombol Beli tiket</label><small class="note">Teks info dan tombol diubah di menu <a href="#beranda">Konten Beranda</a>.</small></div>':'')+'</div>';
    var secs=W.sections.map(function(x,i){
      var nm=SECN[x.id]||[x.id,""],body="";
      if(OPEN[x.id]){
        body='<div class="lay-b"><div class="fg">'+lf(i,"title","Judul section",x.title,"full");
        if(x.id==="countdown")body+=lf(i,"at","Tanggal & jam acara",x.at,"full",'type="datetime-local"');
        if(x.id==="events")body+='<div class="fld full"><label for="lmax'+i+'">Jumlah event ditampilkan</label><select id="lmax'+i+'" data-li="'+i+'" data-k="max">'+[[2,"2 event"],[4,"4 event"],[6,"6 event"],[0,"Semua event"]].map(function(o){return '<option value="'+o[0]+'"'+((+x.max||0)===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("")+'</select><small>Jika ada event lain, muncul tautan "Lihat semua event".</small></div>';
        if(x.id==="tiers")body+='<p class="note full" style="margin:0">Harga, deskripsi, dan status diambil dari menu <a href="#kategori">Kategori Tiket</a>.</p>';
        if(x.id==="promo")body+='<div class="fld full"><label for="ltext'+i+'">Teks promo</label><textarea id="ltext'+i+'" data-li="'+i+'" data-k="text">'+esc(x.text)+'</textarea></div>'+lf(i,"btn","Teks tombol",x.btn)+'<div class="fld"><label>Warna latar</label><div style="display:flex;gap:8px"><input type="color" data-li="'+i+'" data-k="c1" value="'+esc(x.c1||"#1C37E8")+'" aria-label="Warna 1"><input type="color" data-li="'+i+'" data-k="c2" value="'+esc(x.c2||"#D01A2C")+'" aria-label="Warna 2"></div></div>';
        body+='</div></div>';
      }
      return '<div class="lay-it'+(x.on?'':' off')+'"><div class="lay-h"><span class="lay-n">'+(i+1)+'</span><div class="lay-t"><b>'+esc(x.title||nm[0])+'</b><small>'+nm[0]+' · '+nm[1]+'</small></div>'+
        '<div class="act"><button data-lup="'+i+'" aria-label="Naikkan"'+(i===0?' disabled':'')+'>'+IC.up+'</button><button data-ldn="'+i+'" aria-label="Turunkan"'+(i===n-1?' disabled':'')+'>'+IC.dn+'</button></div>'+
        sw('data-lon="'+i+'"',x.on,"Tampilkan section")+'<button class="lay-x" data-lopen="'+x.id+'" aria-expanded="'+!!OPEN[x.id]+'" aria-label="Atur section">'+IC.dn+'</button></div>'+body+'</div>';
    }).join("");
    var dirty=JSON.stringify(W)!==JSON.stringify(D.layout);
    return head("Layout Beranda")+'<div class="lay"><div class="card" style="margin:0"><div class="card-h"><div><h3>Susunan beranda</h3><p>Nyalakan, matikan, dan urutkan section di halaman utama website.</p></div></div><div class="card-b lay-list">'+hero+'<p class="sb-h" style="margin:18px 4px 10px">Section di bawah hero</p>'+secs+'</div>'+
      '<div class="form-f" style="justify-content:space-between;align-items:center"><span class="note" id="ldirty">'+(dirty?'Ada perubahan yang belum disimpan.':'Semua perubahan tersimpan.')+'</span><div class="tools"><button class="btn" id="lreset">Batalkan</button><button class="btn p" id="lsave"'+(dirty?'':' disabled')+'>Simpan layout</button></div></div></div>'+
      '<div class="card lay-pv" style="margin:0"><div class="card-h"><div><h3>Pratinjau</h3><p>Tampilan setelah disimpan.</p></div><div class="tabs"><button data-pdev="desktop"'+(PDEV==="desktop"?' class="on"':'')+'>Desktop</button><button data-pdev="mobile"'+(PDEV==="mobile"?' class="on"':'')+'>HP</button></div></div><div class="pv-box '+PDEV+'"><iframe id="pvf" src="../?preview=1" title="Pratinjau beranda" loading="lazy"></iframe></div></div></div>';
  }
  function fitPv(){
    var box=document.querySelector(".pv-box"),f=$("pvf");if(!box||!f)return;
    var W0=box.clientWidth,H0=box.clientHeight,sc;
    if(PDEV==="desktop"){sc=W0/1280;f.style.height=Math.ceil(H0/sc)+"px";f.style.left="0";f.style.top="0"}
    else{sc=Math.min(1,(H0-60)/780);f.style.left=Math.round((W0-390*sc)/2)+"px";f.style.top="30px"}
    f.style.transform="scale("+sc+")";
  }
  window.addEventListener("resize",function(){if($("pvf"))fitPv()});
  function lf(i,k,label,val,cls,attr){return '<div class="fld '+(cls||"")+'"><label for="l'+k+i+'">'+label+'</label><input id="l'+k+i+'" data-li="'+i+'" data-k="'+k+'" value="'+esc(val)+'" '+(attr||"")+'></div>'}
  function lrender(){var y=window.scrollY;route();window.scrollTo(0,y)}
  function ldirty(){var d=JSON.stringify(W)!==JSON.stringify(D.layout);if($("lsave")){$("lsave").disabled=!d;$("ldirty").textContent=d?'Ada perubahan yang belum disimpan.':'Semua perubahan tersimpan.'}}
  function shrink(file,cb){
    var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var w=Math.min(1920,im.width),h=Math.round(im.height*w/im.width),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);cb(c.toDataURL("image/jpeg",.82))};im.onerror=function(){toast("File bukan gambar yang valid.",true)};im.src=r.result};r.readAsDataURL(file);
  }
  $("view").addEventListener("click",function(x){
    if(cur()!=="layout")return;
    var b=x.target.closest("button");if(!b)return;var ds=b.dataset,i;
    if(ds.lopen){OPEN[ds.lopen]=!OPEN[ds.lopen];lrender()}
    else if(ds.lup||ds.ldn){i=+(ds.lup||ds.ldn);var j=ds.lup?i-1:i+1,t=W.sections[i];W.sections[i]=W.sections[j];W.sections[j]=t;lrender()}
    else if(ds.pdev){PDEV=ds.pdev;lrender()}
    else if(b.id==="limgdef"){W.hero.img="";lrender()}
    else if(b.id==="lreset"){W=BOTB.clone(D.layout);lrender();toast("Perubahan layout dibatalkan.")}
    else if(b.id==="lsave"){D.layout=BOTB.clone(W);b.disabled=true;save("Layout beranda disimpan.").then(function(){W=BOTB.clone(D.layout);if(cur()==="layout")lrender()})}
  });
  $("view").addEventListener("change",function(x){
    if(cur()!=="layout")return;
    var t=x.target,ds=t.dataset;
    if(ds.lon!=null){if(ds.lon==="hero")W.hero.on=t.checked;else W.sections[+ds.lon].on=t.checked;lrender()}
    else if(ds.lh){W.hero[ds.lh]=t.checked;ldirty()}
    else if(t.id==="limg"&&t.files[0])shrink(t.files[0],function(u){W.hero.img=u;lrender();toast("Gambar siap. Klik Simpan layout untuk menerapkan.")});
    else if(ds.li!=null){var v=ds.k==="max"?+t.value:t.value;W.sections[+ds.li][ds.k]=v;ldirty()}
  });
  $("view").addEventListener("input",function(x){
    if(cur()!=="layout")return;
    var t=x.target,ds=t.dataset;
    if(ds.li!=null&&ds.k!=="max"){W.sections[+ds.li][ds.k]=t.value;ldirty()}
  });

  /* ---------- modal ---------- */
  var lastFocus=null;
  function modal(html,small){lastFocus=document.activeElement;$("mdl").className="mdl"+(small?" sm":"");$("mdl").innerHTML=html;$("ov").classList.add("open");var f=$("mdl").querySelector("input,select,textarea,button.p");if(f)f.focus()}
  function closeModal(){$("ov").classList.remove("open");if(lastFocus&&lastFocus.focus)lastFocus.focus()}
  $("ov").addEventListener("click",function(x){if(x.target===$("ov")||x.target.closest("[data-close]"))closeModal()});

  /* ---------- router ---------- */
  /* ---------- penukaran gelang di venue ---------- */
  function vGelang(){
    var paid=0,red=0,list=[];
    D.orders.forEach(function(o){if(o.s==="lunas"){paid+=+o.q;(o.rd||[]).forEach(function(r){red++;list.push({o:o,n:r.n,at:r.at})})}});
    list.sort(function(a,b){return b.at-a.at});
    return head("Penukaran Gelang")+
    '<div class="grid4"><div class="met"><div class="ico">'+IC.ticket+'</div><div class="row"><div><span>E-ticket lunas</span><b>'+paid+'</b></div></div></div><div class="met"><div class="ico">'+IC.check+'</div><div class="row"><div><span>Gelang ditukar</span><b>'+red+'</b></div><span class="trend">'+(paid?Math.round(red/paid*100):0)+'%</span></div></div><div class="met"><div class="ico">'+IC.clock+'</div><div class="row"><div><span>Belum ditukar</span><b>'+(paid-red)+'</b></div></div></div></div>'+
    '<div class="grid2"><div class="card"><div class="card-h"><div><h3>Pindai e-ticket</h3><p>Pindai QR dengan scanner (otomatis terketik) atau ketik kode, contoh <code>PK-1A2B3C-1</code>.</p></div></div><div class="card-b">'+
      '<form id="gform" class="gform"><input id="gcode" autocomplete="off" placeholder="Kode e-ticket / hasil pindai QR" aria-label="Kode e-ticket" autofocus><button class="btn p">Cek</button>'+('BarcodeDetector' in window?'<button type="button" class="btn" id="gcam">Kamera</button>':'')+'</form>'+
      '<label class="chk" style="margin-top:10px;display:flex;gap:8px;font-size:14px"><input type="checkbox" id="gauto"'+(GAUTO?' checked':'')+'><span>Tukar otomatis setelah pindai (untuk antrean ramai)</span></label>'+
      '<video id="gvid" playsinline muted hidden style="width:100%;border-radius:12px;margin-top:12px;background:#000"></video>'+
      '<div id="gres" class="gres" aria-live="polite"></div>'+
      '<p class="note" style="margin-top:14px">Cocokkan nama &amp; NIK di layar dengan <b>KTP asli</b> pengunjung sebelum menyerahkan gelang.</p></div></div>'+
    '<div class="card"><div class="card-h"><div><h3>Penukaran terakhir</h3><p>'+red+' gelang sudah diserahkan</p></div></div><div class="tw"><table class="t"><thead><tr><th>Kode</th><th>Nama</th><th>Kategori</th><th>Waktu</th></tr></thead><tbody>'+
      (list.length?list.slice(0,12).map(function(x){return '<tr><td class="strong">'+esc(x.o.id)+'-'+x.n+'</td><td>'+esc(x.o.n)+'</td><td>'+esc(x.o.t)+'</td><td>'+new Date(x.at).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})+'</td></tr>'}).join(""):'<tr><td colspan="4" class="note">Belum ada penukaran.</td></tr>')+
    '</tbody></table></div></div></div>';
  }
  var GAUTO=false,GSTREAM=null,GLAST=null;
  function gShow(r,err){
    GLAST=[r,err];var el=$("gres");if(!el)return;
    if(err){el.className="gres bad";el.innerHTML='<b>Ditolak</b><p>'+esc(err)+'</p>';return}
    var t=r.ticket,o=r.order,st=r.status;
    el.className="gres "+(st==="sudah"?"bad":"ok");
    el.innerHTML='<b>'+(st==="ditukar"?"Gelang diserahkan ✓":st==="sudah"?"Sudah ditukar sebelumnya":"Tiket valid, siap ditukar")+'</b>'+
      (st==="sudah"?'<p>Ditukar pada '+new Date(t.redeemedAt).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})+'. Jangan berikan gelang lagi.</p>':'')+
      '<dl class="dl"><dt>Kode</dt><dd>'+esc(t.code)+(r.verified?' <span class="pill lunas">QR asli</span>':' <span class="pill menunggu">diketik manual</span>')+'</dd><dt>Nama</dt><dd>'+esc(o.n)+'</dd><dt>NIK</dt><dd>'+esc(o.nik||"-")+'</dd><dt>Kategori</dt><dd>'+esc(o.t)+'</dd>'+(t.seat?'<dt>Kursi</dt><dd>'+esc(t.seatLabel)+'</dd>':'')+'<dt>Pendukung</dt><dd>'+esc(o.sp||"Umum")+'</dd><dt>Pesanan</dt><dd>'+o.redeemed+' dari '+o.q+' gelang sudah ditukar</dd></dl>'+
      (st==="siap"?'<button class="btn p" id="gok" data-code="'+esc(t.qr)+'" style="width:100%;margin-top:10px">Tukar gelang</button>':'');
  }
  function gCheck(code,confirm){
    code=String(code||"").trim();if(!code)return;
    BOTB.api("POST","/api/admin/redeem",{code:code,confirm:!!confirm}).then(function(r){
      if(!confirm&&GAUTO&&r.status==="siap")return gCheck(r.ticket.qr,true);
      gShow(r);if(r.status==="ditukar"){toast("Gelang "+r.ticket.code+" ditukar.");BOTB.refresh()}
    },function(e){gShow(null,e.message)});
    $("gcode").value="";$("gcode").focus();
  }
  function initGelang(){
    $("gform").onsubmit=function(x){x.preventDefault();gCheck($("gcode").value)};
    $("gauto").onchange=function(){GAUTO=this.checked;$("gcode").focus()};
    if(GLAST)gShow(GLAST[0],GLAST[1]);
    $("gres").onclick=function(x){var b=x.target.closest("#gok");if(b){b.disabled=true;gCheck(b.dataset.code,true)}};
    if($("gcam"))$("gcam").onclick=function(){
      var v=$("gvid");if(GSTREAM){GSTREAM.getTracks().forEach(function(t){t.stop()});GSTREAM=null;v.hidden=true;return}
      var det=new window.BarcodeDetector({formats:["qr_code"]});
      navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(s){
        GSTREAM=s;v.srcObject=s;v.hidden=false;v.play();var last="";
        (function loop(){if(!GSTREAM||!$("gvid"))return;det.detect(v).then(function(c){if(c[0]&&c[0].rawValue!==last){last=c[0].rawValue;gCheck(last)}}).catch(function(){}).then(function(){setTimeout(loop,350)})})();
      },function(){toast("Kamera tidak bisa dibuka.",true)});
    };
  }
  /* ---------- denah venue (generator kursi) ---------- */
  function venues(){return D.venues||[]}
  function actVen(){var id=D.event&&D.event.venueId,l=venues();for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return l[0]||null}
  function venSeats(v){return (v.sectors||[]).reduce(function(a,s){return a+(s.seats||[]).length},0)}
  var ED=null,EDI=-1,EDSEL=0;
  var VT={
    kosong:{t:"Kosong",d:"Hanya panggung; tambah sektor sendiri.",v:{stage:{rect:[-150,0,300,60]},sectors:[]}},
    teater:{t:"Teater",d:"3 blok kursi depan + tribun lengkung di belakang (±1.000 kursi).",v:{stage:{rect:[-160,0,320,60]},sectors:[
      {id:"A",name:"Sektor A",shape:"grid",p:{rows:10,cols:12,add:0,x:-200,y:40,rot:0,gap:14,rowGap:16}},
      {id:"B",name:"Sektor B",shape:"grid",p:{rows:10,cols:14,add:0,x:0,y:40,rot:0,gap:14,rowGap:16}},
      {id:"C",name:"Sektor C",shape:"grid",p:{rows:10,cols:12,add:0,x:200,y:40,rot:0,gap:14,rowGap:16}},
      {id:"T",name:"Tribun",shape:"arc",p:{rows:6,cols:0,add:0,radius:360,a1:-45,a2:45,gap:14,rowGap:16}}]}},
    hall:{t:"Konser hall",d:"2 blok lantai + 3 tribun lengkung kiri, tengah, kanan.",v:{stage:{rect:[-180,0,360,70]},sectors:[
      {id:"F1",name:"Lantai kiri",shape:"grid",p:{rows:12,cols:16,add:0,x:-130,y:60,rot:0,gap:14,rowGap:16}},
      {id:"F2",name:"Lantai kanan",shape:"grid",p:{rows:12,cols:16,add:0,x:130,y:60,rot:0,gap:14,rowGap:16}},
      {id:"TL",name:"Tribun kiri",shape:"arc",p:{rows:8,cols:0,add:0,radius:370,a1:-85,a2:-32,gap:14,rowGap:16}},
      {id:"TC",name:"Tribun tengah",shape:"arc",p:{rows:8,cols:0,add:0,radius:370,a1:-27,a2:27,gap:14,rowGap:16}},
      {id:"TR",name:"Tribun kanan",shape:"arc",p:{rows:8,cols:0,add:0,radius:370,a1:32,a2:85,gap:14,rowGap:16}}]}}
  };
  var DEFP={grid:{rows:8,cols:12,add:0,x:0,y:40,rot:0,gap:14,rowGap:16},arc:{rows:5,cols:0,add:0,radius:300,a1:-40,a2:40,gap:14,rowGap:16}};
  /* hitung kursi satu sektor dari parameternya: [baris, nomor, x, y]; baris 1 = paling dekat panggung */
  function genSec(sc){
    if(sc.shape==="fixed")return (sc._base||sc.seats||[]).slice();
    var p=sc.p||{},out=[],rows=Math.max(1,Math.min(99,Math.round(+p.rows||1))),gap=Math.max(6,+p.gap||14),rg=Math.max(6,+p.rowGap||16);
    for(var r=1;r<=rows;r++){
      if(sc.shape==="arc"){
        var R=Math.max(20,+p.radius||300)+(r-1)*rg,a1=+p.a1||0,a2=+p.a2||0,span=Math.abs(a2-a1)*Math.PI/180;
        var n=+p.cols>0?Math.round(+p.cols+(+p.add||0)*(r-1)):Math.floor(R*span/gap)+1;n=Math.max(1,Math.min(999,n));
        for(var i=0;i<n;i++){var a=(n===1?(a1+a2)/2:a1+(a2-a1)*i/(n-1))*Math.PI/180;out.push([r,i+1,Math.round(R*Math.sin(a)*10)/10,Math.round(-R*Math.cos(a)*10)/10])}
      }else{
        var m=Math.max(1,Math.min(999,Math.round((+p.cols||1)+(+p.add||0)*(r-1)))),t=(+p.rot||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
        for(var j=0;j<m;j++){var lx=(j-(m-1)/2)*gap,ly=-(r-1)*rg;out.push([r,j+1,Math.round(((+p.x||0)+lx*c-ly*s)*10)/10,Math.round((-(+p.y||0)+lx*s+ly*c)*10)/10])}
      }
    }
    return out;
  }
  function secSeats(sc){var sk={};(sc.skip||[]).forEach(function(k){sk[k]=1});return genSec(sc).filter(function(q){return !sk[q[0]+"-"+q[1]]})}
  /* kursi yang saling bertumpuk (beda < 2x jari-jari) */
  function overlaps(v){
    var R=(+v.seatR||5)*1.9,cell={},bad={};
    v.sectors.forEach(function(sc,si){secSeats(sc).forEach(function(q){
      var gx=Math.floor(q[2]/R),gy=Math.floor(q[3]/R);
      for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++)(cell[(gx+dx)+","+(gy+dy)]||[]).forEach(function(o){if(Math.hypot(o[2]-q[2],o[3]-q[3])<R){bad[si+":"+q[0]+"-"+q[1]]=1;bad[o.si+":"+o[0]+"-"+o[1]]=1}});
      var k=gx+","+gy,e=q.slice();e.si=si;(cell[k]=cell[k]||[]).push(e);
    })});
    return bad;
  }
  function vbOf(v,all){
    var xs=[],ys=[];all.forEach(function(q){xs.push(q[2]);ys.push(q[3])});
    var st=(v.stage||{}).rect;if(st){xs.push(st[0],st[0]+st[2]);ys.push(st[1],st[1]+st[3])}
    if(!xs.length){xs=[-200,200];ys=[-200,60]}
    var x0=Math.min.apply(null,xs)-40,y0=Math.min.apply(null,ys)-50;return [Math.round(x0),Math.round(y0),Math.round(Math.max.apply(null,xs)+40-x0),Math.round(Math.max.apply(null,ys)+40-y0)];
  }
  function vDenah(){
    if(ED)return denahEditor();
    var a=actVen(),l=venues();
    return head("Denah Venue",'<button class="btn p" id="vnew">'+IC.plus+'Buat denah baru</button>')+
    '<div class="card"><div class="card-h"><div><h3>Daftar denah</h3><p>Denah aktif dipakai halaman beli tiket. Setelah mengganti denah, petakan sektor ke kategori di menu Kategori Tiket.</p></div></div><div class="tw"><table class="t"><thead><tr><th>Denah</th><th>Sektor</th><th>Kursi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'+
    l.map(function(v,i){var on=a&&a.id===v.id;
      return '<tr><td><b>'+esc(v.name)+'</b>'+(v.city?'<br><small class="note">'+esc(v.city)+'</small>':'')+(v.locked?'<br><small class="note">Dari gambar arsitek · tidak bisa diubah, bisa diduplikat</small>':'')+'</td><td>'+(v.sectors||[]).length+'</td><td class="strong">'+venSeats(v).toLocaleString("id-ID")+'</td><td>'+(on?pill("lunas","Dipakai konser"):pill("batal","Tidak aktif"))+'</td><td><div class="act">'+
      (on?'':'<button class="btn sm" data-vuse="'+i+'">Pakai untuk konser</button>')+
      '<button data-vedit="'+i+'" aria-label="'+(v.locked?'Lihat':'Ubah')+' '+esc(v.name)+'" title="'+(v.locked?'Lihat':'Ubah')+'">'+(v.locked?IC.eye:IC.edit)+'</button>'+
      '<button data-vdup="'+i+'" aria-label="Duplikat '+esc(v.name)+'" title="Duplikat">'+IC.plus+'</button>'+
      (on||v.locked?'':'<button class="del" data-vdel="'+i+'" aria-label="Hapus '+esc(v.name)+'" title="Hapus">'+IC.trash+'</button>')+
      '</div></td></tr>'}).join("")+
    '</tbody></table></div></div><p class="note">Satu situs bisa dipakai untuk banyak konser: buat denah tiap venue di sini, lalu pilih "Pakai untuk konser". Kode kursi tetap berformat SEKTOR-BARIS-NOMOR (mis. A-3-12) di pesanan, e-ticket, dan penukaran gelang.</p>';
  }
  function newVenue(){
    modal('<div class="mdl-h"><div><h3>Buat denah baru</h3><p>Pilih template, lalu atur sektor di editor.</p></div><button class="ibtn" data-close aria-label="Tutup">'+IC.x+'</button></div><div class="mdl-b"><div class="fg">'+
      fld("vnn","Nama venue","","full",'placeholder="mis. Istora Senayan"')+fld("vnc","Kota","")+
      '<div class="fld"><label for="vnt">Template</label><select id="vnt">'+Object.keys(VT).map(function(k){return '<option value="'+k+'">'+VT[k].t+'</option>'}).join("")+'</select><small id="vntd">'+VT.kosong.d+'</small></div>'+
      '<p class="fld full err" id="vnerr" style="margin:0"></p></div></div><div class="form-f"><button class="btn" data-close>Batal</button><button class="btn p" id="vngo">Buka editor</button></div>');
    $("vnt").onchange=function(){$("vntd").textContent=VT[this.value].d};
    $("vngo").onclick=function(){
      var n=$("vnn").value.trim();if(!n)return void($("vnerr").textContent="Nama venue wajib diisi.");
      var v=JSON.parse(JSON.stringify(VT[$("vnt").value].v));v.name=n;v.city=$("vnc").value.trim();v.seatR=5;v.id=venId(n);
      closeModal();openEditor(v,-1);
    };
  }
  function venId(n){var b=String(n).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,30)||"denah",id=b,k=2;while(venues().some(function(v){return v.id===id}))id=b+"-"+k++;if(id.length<2)id+="-1";return id}
  function openEditor(v,i){
    ED=JSON.parse(JSON.stringify(v));EDI=i;EDSEL=0;
    ED.seatR=+ED.seatR||5;ED.stage=ED.stage||{};
    ED.sectors.forEach(function(sc){if(sc.shape==="fixed"||!sc.p){sc.shape="fixed";sc._base=sc.seats||[];sc.skip=[]}delete sc.seats});
    if(location.hash!=="#denah")location.hash="denah";else route();
    window.scrollTo(0,0);
  }
  function denahEditor(){
    var ro=ED.locked,sr=ED.stage.rect;
    return head(ro?"Lihat denah":"Editor denah",'<div class="act"><button class="btn" id="vcancel">'+(ro?'Kembali':'Batal')+'</button>'+(ro?'':'<button class="btn p" id="vsave">Simpan denah</button>')+'</div>')+
    '<div class="denah"><div class="card dn-form"><div class="card-b">'+
      '<div class="fg">'+fld("vn","Nama venue",ED.name,"",ro?"disabled":"")+fld("vc","Kota",ED.city||"","",ro?"disabled":"")+
      (sr?fld("vsw","Lebar panggung",sr[2],"",'type="number" min="40" max="2000" step="10"')+fld("vsd","Kedalaman panggung",sr[3],"",'type="number" min="20" max="600" step="10"'):'')+
      fld("vsr","Ukuran kursi",ED.seatR,"",'type="number" min="2" max="12" step="0.5"'+(ro?" disabled":""))+'</div>'+
      '<h4 class="dn-h">Sektor</h4><div id="vsecs">'+secForms()+'</div>'+
      (ro?'':'<div class="act dn-add"><button class="btn sm" data-vadd="grid">'+IC.plus+'Blok kotak</button><button class="btn sm" data-vadd="arc">'+IC.plus+'Tribun lengkung</button></div>')+
    '</div></div><div class="card dn-prev"><div class="card-h"><div><h3>Pratinjau</h3><p id="vstat"></p></div></div><div class="card-b"><div id="vsvg"></div><p class="note">'+(ro?'Denah ini berasal dari gambar arsitek. Duplikat untuk membuat versi yang bisa diubah.':'Klik kursi untuk menghapus/mengembalikannya (mis. untuk lorong, tiang, atau kursi kamera). Baris 1 = paling dekat panggung; nomor kursi dari kiri ke kanan pada denah. Kursi merah saling bertumpuk.')+'</p></div></div></div>';
  }
  function secForms(){
    var ro=ED.locked;
    return ED.sectors.map(function(sc,i){
      var p=sc.p||{},n=secSeats(sc).length,f=function(k,l,at){return fld("vp-"+i+"-"+k,l,p[k],"",'type="number" data-vp="'+i+'" data-k="'+k+'" '+(at||""))};
      var body=sc.shape==="grid"?f("rows","Jumlah baris",'min="1" max="99"')+f("cols","Kursi per baris",'min="1" max="200"')+f("add","Tambah kursi tiap baris",'min="-10" max="10"')+f("x","Posisi kiri–kanan",'step="5"')+f("y","Jarak dari panggung",'step="5"')+f("rot","Putar (derajat)",'min="-180" max="180" step="5"')+f("gap","Jarak antar kursi",'min="6" max="40"')+f("rowGap","Jarak antar baris",'min="6" max="40"')
        :sc.shape==="arc"?f("rows","Jumlah baris",'min="1" max="99"')+f("cols","Kursi per baris (0 = otomatis)",'min="0" max="300"')+f("add","Tambah kursi tiap baris",'min="-10" max="10"')+f("radius","Jarak dari panggung",'min="20" step="10"')+f("a1","Sudut kiri (derajat)",'min="-180" max="180" step="5"')+f("a2","Sudut kanan (derajat)",'min="-180" max="180" step="5"')+f("gap","Jarak antar kursi",'min="6" max="40"')+f("rowGap","Jarak antar baris",'min="6" max="40"')
        :'<p class="note full">Bentuk tetap (dari gambar). Kursi bisa dihapus dengan klik di pratinjau.</p>';
      return '<details class="dn-sec"'+(i===EDSEL?' open':'')+' data-si="'+i+'"><summary><b>'+esc(sc.id)+'</b> '+esc(sc.name)+'<small> · '+({grid:"blok kotak",arc:"tribun lengkung",fixed:"bentuk tetap"})[sc.shape]+' · <span data-vn="'+i+'">'+n+'</span> kursi</small></summary><div class="fg">'+
        fld("vi-"+i,"Kode (1–4 huruf/angka)",sc.id,"",'maxlength="4" data-vid="'+i+'"'+(ro?" disabled":""))+fld("vm-"+i,"Nama sektor",sc.name,"",'maxlength="40" data-vnm="'+i+'"'+(ro?" disabled":""))+
        (ro?'':body+'<div class="fld full act">'+((sc.skip||[]).length&&sc.shape!=="fixed"?'<button class="btn sm" data-vrst="'+i+'">Kembalikan '+sc.skip.length+' kursi</button>':'')+'<button class="btn sm" data-vdup2="'+i+'">Duplikat sektor</button><button class="btn sm" data-vmir="'+i+'">Cermin kiri–kanan</button><button class="btn sm del" data-vrm="'+i+'">Hapus sektor</button></div>')+
      '</div></details>';
    }).join("")||'<p class="note">Belum ada sektor. Tambah blok kotak atau tribun lengkung.</p>';
  }
  var PALV=["#465FFF","#D9A400","#12B76A","#F04438","#7A5AF8","#0BA5EC","#EE46BC","#B8692E","#667085","#0E9F96"];
  function drawDenah(){
    if(!$("vsvg"))return;
    var all=[],R=+ED.seatR||5,bad=overlaps(ED),h='',tot=0,nb=0;
    ED.sectors.forEach(function(sc,si){var s=secSeats(sc);s.forEach(function(q){all.push(q)});});
    var vb=ED.viewBox&&ED.locked?ED.viewBox:vbOf(ED,all.concat([].concat.apply([],ED.sectors.map(genSec))));
    var S=ED.stage||{};
    if(ED.buildingR)h+='<circle r="'+ED.buildingR+'" fill="none" stroke="var(--line)" stroke-width="3"/>';
    if(ED.floorR)h+='<circle r="'+ED.floorR+'" fill="none" stroke="var(--line)" stroke-width="2"/>';
    if(S.rect)h+='<rect x="'+S.rect[0]+'" y="'+S.rect[1]+'" width="'+S.rect[2]+'" height="'+S.rect[3]+'" rx="10" fill="var(--line)"/><text x="'+(S.rect[0]+S.rect[2]/2)+'" y="'+(S.rect[1]+S.rect[3]/2+7)+'" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor">STAGE</text>';
    else if(S.r){var bw=Math.sqrt(S.r*S.r-S.edge*S.edge).toFixed(1);h+='<path d="M-'+bw+' '+S.edge+'A'+S.r+' '+S.r+' 0 0 0 '+bw+' '+S.edge+'Z" fill="var(--line)"/>'}
    ED.sectors.forEach(function(sc,si){
      var col=PALV[si%PALV.length],sk={};(sc.skip||[]).forEach(function(k){sk[k]=1});
      var g=genSec(sc),live=g.filter(function(q){return !sk[q[0]+"-"+q[1]]});
      g.forEach(function(q){var k=q[0]+"-"+q[1],off=sk[k],b=!off&&bad[si+":"+k];if(b)nb++;
        h+='<circle cx="'+q[2]+'" cy="'+q[3]+'" r="'+R+'" data-s="'+si+'" data-k="'+k+'" fill="'+(off?'none':b?'#F04438':col)+'" stroke="'+(off?'var(--muted)':'none')+'" stroke-dasharray="'+(off?'2 2':'')+'" opacity="'+(si===EDSEL||off?1:.75)+'"><title>'+esc(sc.id)+' · baris '+q[0]+' · no. '+q[1]+(off?' (dihapus)':'')+'</title></circle>'});
      tot+=live.length;
      if(live.length){var cx=0,my=1e9;live.forEach(function(q){cx+=q[2];my=Math.min(my,q[3])});h+='<text x="'+(cx/live.length).toFixed(1)+'" y="'+(my-R-8).toFixed(1)+'" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">'+esc(sc.id)+'</text>'}
    });
    $("vsvg").innerHTML='<svg class="dn-svg" viewBox="'+vb.join(" ")+'" role="img" aria-label="Pratinjau denah '+esc(ED.name)+'">'+h+'</svg>';
    $("vstat").textContent=ED.sectors.length+" sektor · "+tot.toLocaleString("id-ID")+" kursi"+(nb?" · "+nb+" kursi bertumpuk":"");
    ED.sectors.forEach(function(sc,i){var e=document.querySelector('[data-vn="'+i+'"]');if(e)e.textContent=secSeats(sc).length});
  }
  var DNRAF=0;function redrawDenah(){cancelAnimationFrame(DNRAF);DNRAF=requestAnimationFrame(drawDenah)}
  function refreshSecs(){var y=window.scrollY;$("vsecs").innerHTML=secForms();drawDenah();window.scrollTo(0,y)}
  function nextSecId(){var used={};ED.sectors.forEach(function(s){used[s.id]=1});for(var c=65;c<91;c++)if(!used[String.fromCharCode(c)])return String.fromCharCode(c);var k=1;while(used["S"+k])k++;return "S"+k}
  function initDenah(){
    if(!ED||!$("vsvg"))return;
    drawDenah();
    $("vsvg").onclick=function(x){var c=x.target.closest("circle[data-k]");if(!c||ED.locked)return;var sc=ED.sectors[+c.dataset.s],k=c.dataset.k,l=sc.skip=sc.skip||[],j=l.indexOf(k);if(j>-1)l.splice(j,1);else l.push(k);EDSEL=+c.dataset.s;if(sc.shape==="fixed")drawDenah();else refreshSecs()};
    var f=document.querySelector(".dn-form");
    f.addEventListener("input",function(x){var t=x.target,d=t.dataset;
      if(d.vp!=null){var sc=ED.sectors[+d.vp];sc.p[d.k]=t.value===""?0:+t.value;redrawDenah()}
      else if(d.vid!=null){ED.sectors[+d.vid].id=t.value.toUpperCase().replace(/[^A-Z0-9]/g,"");redrawDenah()}
      else if(d.vnm!=null)ED.sectors[+d.vnm].name=t.value;
      else if(t.id==="vn")ED.name=t.value;else if(t.id==="vc")ED.city=t.value;
      else if(t.id==="vsr"){ED.seatR=+t.value||5;redrawDenah()}
      else if(t.id==="vsw"||t.id==="vsd"){var w=+$("vsw").value||300,dd=+$("vsd").value||60;ED.stage.rect=[-w/2,0,w,dd];redrawDenah()}
    });
    f.addEventListener("toggle",function(x){if(x.target.open&&x.target.dataset.si!=null){EDSEL=+x.target.dataset.si;redrawDenah()}},true);
    f.addEventListener("click",function(x){var b=x.target.closest("button");if(!b)return;var d=b.dataset,sc;
      if(d.vadd){var id=nextSecId(),p=JSON.parse(JSON.stringify(DEFP[d.vadd]));
        var all=[].concat.apply([],ED.sectors.map(secSeats));if(d.vadd==="grid"&&all.length)p.y=Math.round(-Math.min.apply(null,all.map(function(q){return q[3]}))+40);if(d.vadd==="arc"&&all.length)p.radius=Math.round(Math.max.apply(null,all.map(function(q){return Math.hypot(q[2],q[3])}))+40);
        ED.sectors.push({id:id,name:"Sektor "+id,shape:d.vadd,p:p,skip:[]});EDSEL=ED.sectors.length-1;refreshSecs()}
      else if(d.vrm!=null){sc=ED.sectors[+d.vrm];confirmBox("Hapus sektor "+esc(sc.id)+"?",secSeats(sc).length+" kursi di sektor ini akan dihapus dari denah.","Hapus sektor",function(){ED.sectors.splice(+d.vrm,1);EDSEL=0;refreshSecs()})}
      else if(d.vrst!=null){ED.sectors[+d.vrst].skip=[];refreshSecs()}
      else if(d.vdup2!=null||d.vmir!=null){var src=ED.sectors[+(d.vdup2!=null?d.vdup2:d.vmir)],c=JSON.parse(JSON.stringify(src));c.id=nextSecId();c.name="Sektor "+c.id;
        if(d.vmir!=null){if(c.shape==="grid"){c.p.x=-(+c.p.x||0);c.p.rot=-(+c.p.rot||0)}else if(c.shape==="arc"){var a1=c.p.a1;c.p.a1=-c.p.a2;c.p.a2=-a1}else c._base=c._base.map(function(q){return [q[0],q[1],-q[2],q[3]]});c.skip=[]}
        else if(c.shape==="grid")c.p.x=(+c.p.x||0)+40;
        ED.sectors.push(c);EDSEL=ED.sectors.length-1;refreshSecs()}
    });
    $("vcancel").onclick=function(){ED=null;route()};
    if($("vsave"))$("vsave").onclick=saveDenah;
  }
  function saveDenah(){
    var name=String(ED.name||"").trim(),ids={},err="";
    if(!name)err="Nama venue wajib diisi.";
    else if(!ED.sectors.length)err="Tambahkan minimal 1 sektor.";
    else ED.sectors.some(function(sc){if(!/^[A-Z0-9]{1,4}$/.test(sc.id))err="Kode sektor \""+sc.id+"\" harus 1–4 huruf/angka.";else if(ids[sc.id])err="Kode sektor "+sc.id+" dipakai dua kali.";else if(!secSeats(sc).length)err="Sektor "+sc.id+" tidak punya kursi.";ids[sc.id]=1;return !!err});
    if(err)return toast(err,true);
    var nb=Object.keys(overlaps(ED)).length;
    function go(){
      var v=JSON.parse(JSON.stringify(ED)),all=[];v.name=name;
      v.sectors=v.sectors.map(function(sc){var s=secSeats(sc);all=all.concat(s);var o={id:sc.id,name:String(sc.name||"").trim()||"Sektor "+sc.id,shape:sc.shape,seats:s};
        if(sc.shape!=="fixed"){o.p=sc.p;o.skip=sc.skip||[]}if(sc.balcony)o.balcony=true;
        var cx=0,my=1e9;s.forEach(function(q){cx+=q[2];my=Math.min(my,q[3])});o.label=[Math.round(cx/s.length),Math.round(my-(+v.seatR||5)-10)];return o});
      if(!v.locked||!v.viewBox)v.viewBox=vbOf(v,all);
      if(!v.buildingR){delete v.floorR;delete v.balconyWallR;delete v.stairs}
      D.venues=venues().slice();var wasAct=EDI>-1&&actVen()&&actVen().id===v.id;
      if(EDI>-1)D.venues[EDI]=v;else D.venues.push(v);
      if(wasAct){D.event.venue=v.name;if(v.city)D.event.city=v.city}
      save("Denah "+v.name+" disimpan ("+all.length.toLocaleString("id-ID")+" kursi).").then(function(ok){if(ok){ED=null;D=BOTB.load();route()}});
    }
    if(nb)confirmBox("Ada "+nb+" kursi bertumpuk","Kursi merah di pratinjau saling menimpa. Simpan tetap?","Simpan tetap",go);else go();
  }
  function useVenue(i){
    var v=venues()[i],act=D.orders.filter(function(o){return o.s!=="batal"&&(o.seats||[]).length}).length;
    var ids={};v.sectors.forEach(function(s){ids[s.id]=1});
    var keep=D.tiers.filter(function(t){return (t.sectors||[]).some(function(s){return ids[s]})}).length;
    confirmBox("Pakai denah "+esc(v.name)+"?",'Halaman beli tiket akan memakai denah ini ('+venSeats(v).toLocaleString("id-ID")+' kursi). Sektor kategori yang tidak ada di denah ini akan dilepas'+(keep?'':', jadi petakan ulang sektor di Kategori Tiket')+'.'+(act?' <b>Perhatian: ada '+act+' pesanan aktif dengan nomor kursi di denah sebelumnya.</b>':''),"Pakai denah",function(){
      MW=null;D.event.venueId=v.id;D.event.venue=v.name;if(v.city)D.event.city=v.city;
      D.tiers.forEach(function(t){t.sectors=(t.sectors||[]).filter(function(s){return ids[s]})});
      save("Denah "+v.name+" sekarang dipakai konser.").then(function(){D=BOTB.load();route()});
    });
  }
  /* ---------- pemetaan kategori langsung di denah aktif ---------- */
  var MW=null,MB=null;/* MW: sektor -> key kategori (salinan kerja), MB: kategori yang sedang dipilih */
  function mwInit(){var v=actVen();MW={};if(!v)return;v.sectors.forEach(function(sc){MW[sc.id]=""});D.tiers.forEach(function(t){(t.sectors||[]).forEach(function(s){if(s in MW&&!MW[s])MW[s]=t.key})});if(MB==null)MB=D.tiers.length?D.tiers[0].key:""}
  function mwDirty(){var v=actVen();if(!v||!MW)return false;return D.tiers.some(function(t){var a=(t.sectors||[]).filter(function(s){return s in MW}).sort().join(),b=Object.keys(MW).filter(function(s){return MW[s]===t.key}).sort().join();return a!==b})}
  function mwCap(k){var v=actVen(),n=0;v.sectors.forEach(function(sc){if(MW[sc.id]===k)n+=sc.seats.length});return n}
  function mapCard(){
    var v=actVen();if(!v)return "";if(!MW)mwInit();
    var off={id:"",name:"Tidak dijual",col:"#F04438"};
    var brush=D.tiers.map(function(t){return {id:t.key,name:t.name,col:t.col}}).concat([off]);
    return '<div class="card" id="mapcard"><div class="card-h"><div><h3>Kategori tiket di denah: '+esc(v.name)+'</h3><p>Pilih kategori, lalu klik sektor di denah (atau ubah lewat daftar sektor). Satu sektor hanya untuk satu kategori.</p></div><div class="act"><button class="btn" id="mreset">Batalkan perubahan</button><button class="btn p" id="msave">Simpan kategori</button></div></div><div class="card-b">'+
      '<div class="brush" role="radiogroup" aria-label="Kategori yang dipasang">'+brush.map(function(b){return '<button role="radio" aria-checked="'+(MB===b.id)+'" class="'+(MB===b.id?'on':'')+'" data-mb="'+esc(b.id)+'"><i class="swatch" style="background:'+esc(b.col)+'"></i>'+esc(b.name)+'</button>'}).join("")+'</div>'+
      '<div class="mapw"><div id="msvg2"></div><div><div class="tw"><table class="t"><thead><tr><th>Kategori</th><th>Sektor</th><th>Kursi</th><th>Kuota</th></tr></thead><tbody id="mtb"></tbody></table></div>'+
      '<p class="err" id="merr" style="margin:10px 0 0"></p><h4 class="dn-h">Daftar sektor</h4><div class="mlist" id="mlist"></div></div></div></div></div>';
  }
  function drawMap(){
    var v=actVen();if(!v||!$("msvg2"))return;
    var col={};D.tiers.forEach(function(t){col[t.key]=t.col});
    var R=+v.seatR||5,S=v.stage||{},h='',all=[];v.sectors.forEach(function(sc){all=all.concat(sc.seats)});
    var vb=v.viewBox||vbOf(v,all);
    if(v.buildingR)h+='<circle r="'+v.buildingR+'" fill="none" stroke="var(--line)" stroke-width="3"/>';
    if(v.floorR)h+='<circle r="'+v.floorR+'" fill="none" stroke="var(--line)" stroke-width="2"/>';
    if(S.rect)h+='<rect x="'+S.rect[0]+'" y="'+S.rect[1]+'" width="'+S.rect[2]+'" height="'+S.rect[3]+'" rx="10" fill="var(--line)"/><text x="'+(S.rect[0]+S.rect[2]/2)+'" y="'+(S.rect[1]+S.rect[3]/2+7)+'" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor">STAGE</text>';
    else if(S.r){var bw=Math.sqrt(S.r*S.r-S.edge*S.edge).toFixed(1);h+='<path d="M-'+bw+' '+S.edge+'A'+S.r+' '+S.r+' 0 0 0 '+bw+' '+S.edge+'Z" fill="var(--line)"/><text x="0" y="'+(S.edge+60)+'" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">STAGE</text>'}
    v.sectors.forEach(function(sc){
      var k=MW[sc.id],c=k?col[k]:"#F04438";
      h+='<g class="msec" data-ms="'+esc(sc.id)+'" fill="'+esc(c)+'" opacity="'+(k?1:.45)+'"><title>'+esc(sc.name)+' · '+sc.seats.length+' kursi</title>'+sc.seats.map(function(q){return '<circle cx="'+q[2]+'" cy="'+q[3]+'" r="'+R+'"/>'}).join("")+'</g>';
      var L=sc.label;if(!L&&sc.seats.length){var cx=0,my=1e9;sc.seats.forEach(function(q){cx+=q[2];my=Math.min(my,q[3])});L=[cx/sc.seats.length,my-R-8]}
      if(L)h+='<text x="'+L[0]+'" y="'+L[1]+'" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" pointer-events="none">'+esc(sc.id)+'</text>';
    });
    $("msvg2").innerHTML='<svg class="dn-svg" viewBox="'+vb.join(" ")+'" role="img" aria-label="Denah '+esc(v.name)+' berwarna sesuai kategori">'+h+'</svg>';
    var over=[];
    $("mtb").innerHTML=D.tiers.map(function(t){var cap=mwCap(t.key),secs=Object.keys(MW).filter(function(s){return MW[s]===t.key}),bad=secs.length&&+t.quota>cap;if(bad)over.push(t.name);
      return '<tr><td class="strong"><i class="swatch" style="background:'+esc(t.col)+'"></i>'+esc(t.name)+'</td><td>'+(secs.length?esc(secs.join(", ")):'<span class="note">Tanpa kursi</span>')+'</td><td>'+cap.toLocaleString("id-ID")+'</td><td'+(bad?' class="err"':'')+'>'+(+t.quota||0).toLocaleString("id-ID")+(bad?' · melebihi kursi':'')+'</td></tr>'}).join("")+
      '<tr><td class="strong"><i class="swatch" style="background:#F04438"></i>Tidak dijual</td><td>'+esc(Object.keys(MW).filter(function(s){return !MW[s]}).join(", ")||"-")+'</td><td>'+mwCap("").toLocaleString("id-ID")+'</td><td></td></tr>';
    $("merr").innerHTML=over.length?'Kuota '+esc(over.join(", "))+' lebih besar dari jumlah kursinya. <button class="btn sm" id="mfit">Samakan kuota dengan jumlah kursi</button>':'';
    var opts=D.tiers.map(function(t){return [t.key,t.name]}).concat([["","Tidak dijual"]]);
    $("mlist").innerHTML=v.sectors.map(function(sc){return '<label class="mrow"><span><b>'+esc(sc.id)+'</b> '+esc(sc.name)+' <small class="note">'+sc.seats.length+' kursi</small></span><select data-msel="'+esc(sc.id)+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(MW[sc.id]===o[0]?' selected':'')+'>'+esc(o[1])+'</option>'}).join("")+'</select></label>'}).join("");
    $("msave").disabled=$("mreset").disabled=!mwDirty();
  }
  function initMap(){
    if(ED||!$("mapcard"))return;
    if(!MW)mwInit();
    drawMap();
    var c=$("mapcard");
    c.onclick=function(x){
      var g=x.target.closest("[data-ms]"),b=x.target.closest("button");
      if(g){MW[g.dataset.ms]=MB;drawMap();return}
      if(!b)return;
      if(b.dataset.mb!=null){MB=b.dataset.mb;[].forEach.call(c.querySelectorAll("[data-mb]"),function(e){var on=e===b;e.classList.toggle("on",on);e.setAttribute("aria-checked",on)})}
      else if(b.id==="mreset"){mwInit();drawMap()}
      else if(b.id==="mfit"){D.tiers.forEach(function(t){var cap=mwCap(t.key);if(Object.keys(MW).some(function(s){return MW[s]===t.key})&&+t.quota>cap)t.quota=cap});drawMap();toast("Kuota disesuaikan. Tekan Simpan kategori untuk menyimpan.")}
      else if(b.id==="msave"){
        var v=actVen(),over=D.tiers.filter(function(t){return Object.keys(MW).some(function(s){return MW[s]===t.key})&&+t.quota>mwCap(t.key)});
        if(over.length)return toast("Kuota "+over.map(function(t){return t.name}).join(", ")+" melebihi jumlah kursi.",true);
        D.tiers.forEach(function(t){t.sectors=(t.sectors||[]).filter(function(s){return !(s in MW)}).concat(v.sectors.map(function(sc){return sc.id}).filter(function(s){return MW[s]===t.key}))});
        save("Kategori di denah disimpan.").then(function(ok){if(ok){D=BOTB.load();MW=null;route()}});
      }
    };
    c.onchange=function(x){var s=x.target.dataset.msel;if(s!=null){MW[s]=x.target.value;drawMap()}};
  }
  var V={denah:function(){var h=vDenah();return ED?h:h+mapCard()},gelang:vGelang,layout:vLayout,dashboard:vDashboard,pesanan:vPesanan,kategori:vKategori,event:vEvent,pembeli:vPembeli,beranda:vBeranda,detail:vDetail,snk:vSnk,pengaturan:vPengaturan};
  var T={denah:"Denah Venue",gelang:"Penukaran Gelang",layout:"Layout Beranda",dashboard:"Dashboard",pesanan:"Pesanan",kategori:"Kategori Tiket",event:"Event",pembeli:"Pembeli",beranda:"Konten Beranda",detail:"Detail Konser",snk:"Syarat & Ketentuan",pengaturan:"Pengaturan"};
  function route(){
    var c=cur();
    if(c!=="denah"){ED=null;MW=null}
    renderNav();
    $("view").innerHTML=V[c]();
    document.title=T[c]+" – Admin Battle of the Bands";
    if($("of")){$("of").value=OF;$("ok").value=OK}
    drawOrders();
    if($("ctb"))drawCust();
    if($("pvf"))fitPv();
    if(c!=="gelang"&&GSTREAM){GSTREAM.getTracks().forEach(function(t){t.stop()});GSTREAM=null}
    if(c==="gelang")initGelang();
    if(c==="denah"){initDenah();initMap()}
    document.body.classList.remove("open");
  }
  window.addEventListener("hashchange",function(){SEL={};OP=1;route();window.scrollTo(0,0)});

  /* ---------- events in view ---------- */
  var view=$("view");
  view.addEventListener("input",function(x){
    var t=x.target;
    if(t.id==="oq"){OQ=t.value;OP=1;drawOrders()}
    else if(t.id==="cq"){CQ=t.value;drawCust()}
    else if(t.id==="spx"){$("pxex").textContent=(t.value||"PK")+"-A1B2C3"}
  });
  view.addEventListener("change",function(x){
    var t=x.target;
    if(t.id==="of"){OF=t.value;OP=1;drawOrders()}
    else if(t.id==="ok"){OK=t.value;OP=1;drawOrders()}
    else if(t.id==="oall"){var ids=ordList().slice((OP-1)*PER,OP*PER);ids.forEach(function(o){SEL[o.id]=t.checked});drawOrders()}
    else if(t.dataset.sel){SEL[t.dataset.sel]=t.checked;drawOrders()}
    else if(t.id==="bimp"&&t.files[0]){
      var fn=t.files[0].name,r=new FileReader();r.onload=function(){var d;try{d=JSON.parse(r.result);if(!d||!Array.isArray(d.orders)||!Array.isArray(d.tiers)||!d.tnc)throw 0}catch(e){toast("File tidak valid. Pilih file cadangan JSON dari panel ini.",true);return}
        BOTB.importAll(d).then(function(){D=BOTB.load();W=null;toast("Data dipulihkan dari "+fn+".");renderNav();renderBell();route()},function(e){toast(e.message,true)})};r.readAsText(t.files[0]);t.value="";
    }
  });
  view.addEventListener("click",function(x){
    var b=x.target.closest("button,[data-pg]");if(!b)return;var ds=b.dataset,i;
    if(b.id==="vnew")newVenue();
    else if(ds.vedit!=null)openEditor(venues()[+ds.vedit],+ds.vedit);
    else if(ds.vdup!=null){var vv=JSON.parse(JSON.stringify(venues()[+ds.vdup]));vv.name=vv.name+" (salinan)";vv.id=venId(vv.name);delete vv.locked;openEditor(vv,-1)}
    else if(ds.vuse!=null)useVenue(+ds.vuse);
    else if(ds.vdel!=null){var dv=venues()[+ds.vdel];confirmBox("Hapus denah "+esc(dv.name)+"?",venSeats(dv).toLocaleString("id-ID")+" kursi di denah ini akan dihapus permanen.","Hapus denah",function(){D.venues=venues().filter(function(x){return x!==dv});save("Denah "+dv.name+" dihapus.").then(function(){D=BOTB.load();route()})})}
    else if(ds.view)viewOrder(ds.view);
    else if(ds.del){var o=D.orders[findOrder(ds.del)];confirmBox("Hapus pesanan "+esc(o.id)+"?","Pesanan atas nama "+esc(o.n)+" ("+rp(total(o))+") akan dihapus permanen. Kursinya kembali tersedia.","Hapus pesanan",function(){D.orders.splice(findOrder(o.id),1);delete SEL[o.id];save("Pesanan "+o.id+" dihapus.");route()})}
    else if(ds.pg){var p=+ds.pg;if(p>=1){OP=p;drawOrders()}}
    else if(ds.bulk){
      var ids=Object.keys(SEL).filter(function(k){return SEL[k]});
      if(ds.bulk==="clear"){SEL={};drawOrders()}
      else if(ds.bulk==="hapus")confirmBox("Hapus "+ids.length+" pesanan?","Pesanan yang dipilih akan dihapus permanen.","Hapus",function(){D.orders=D.orders.filter(function(o){return !SEL[o.id]});SEL={};save(ids.length+" pesanan dihapus.");route()});
      else{D.orders.forEach(function(o){if(SEL[o.id])o.s=ds.bulk});SEL={};save(ids.length+" pesanan ditandai "+LBL[ds.bulk].toLowerCase()+".");route()}
    }
    else if(b.id==="oadd")addOrder();
    else if(b.id==="oexp")exportCSV();
    else if(ds.tier)editTier(+ds.tier);
    else if(b.id==="evadd")editEvent(-1);
    else if(ds.ev)editEvent(+ds.ev);
    else if(ds.evup||ds.evdn){i=+(ds.evup||ds.evdn);var j=ds.evup?i-1:i+1;var tmp=D.events[i];D.events[i]=D.events[j];D.events[j]=tmp;save("Urutan event diubah.");route()}
    else if(ds.evdel){var ev=D.events[+ds.evdel];confirmBox("Hapus event?","\""+esc(ev.n)+"\" akan hilang dari halaman Event di situs.","Hapus event",function(){D.events.splice(+ds.evdel,1);save("Event dihapus.");route()})}
    else if(b.id==="ssave"){D.site.pre=$("sp").value.trim();D.site.tribute=$("str").value.trim();D.site.teams=[$("st1").value,$("st2").value,$("st3").value].map(function(v){return v.trim()}).filter(Boolean);D.site.cta=$("scta").value.trim()||"Beli tiket";D.site.pill=$("spill").value.trim();save("Konten hero disimpan.")}
    else if(b.id==="isave"){var px=$("spx").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");D.site.title=$("stt").value.trim()||"Battle of the Bands";D.site.prefix=px||"PK";$("spx").value=D.site.prefix;save("Identitas situs disimpan.")}
    else if(b.id==="dsave"){var e=D.event;e.name=$("dn").value.trim()||e.name;e.genre=$("dg").value.trim();e.date=$("dd").value.trim();e.time=$("dt").value.trim();e.venue=$("dv").value.trim();e.city=$("dc").value.trim();save("Detail konser disimpan.")}
    else if(ds.reset!=null){D=BOTB.load();route();toast("Perubahan yang belum disimpan dibatalkan.")}
    else if(ds.tl){syncTnc();TL=ds.tl;route()}
    else if(ds.tu||ds.td){syncTnc();i=+(ds.tu||ds.td);var k=ds.tu?i-1:i+1,L=D.tnc[TL],t2=L[i];L[i]=L[k];L[k]=t2;route()}
    else if(ds.tx){syncTnc();D.tnc[TL].splice(+ds.tx,1);route();toast("Poin dihapus. Klik Simpan untuk menerapkan.")}
    else if(b.id==="tadd"){syncTnc();D.tnc[TL].push("");route();var all=document.querySelectorAll("[data-ti]");all[all.length-1].focus()}
    else if(b.id==="tsv"){syncTnc();D.tnc[TL]=D.tnc[TL].map(function(s){return s.trim()}).filter(Boolean);save("Syarat & ketentuan ("+(TL==="id"?"Indonesia":"English")+") disimpan.");route()}
    else if(b.id==="bexp"){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,2)],{type:"application/json"}));a.download="botb-cadangan-"+new Date().toISOString().slice(0,10)+".json";a.click();toast("Cadangan diunduh.")}
    else if(b.id==="clrord")confirmBox("Hapus semua pesanan?","Semua "+D.orders.length+" pesanan akan dihapus permanen. Unduh cadangan dulu jika masih diperlukan.","Hapus semua",function(){D.orders=[];save("Semua pesanan dihapus.");route()});
    else if(b.id==="rstall")confirmBox("Kembalikan semua data?","Event, kategori, konten situs, S&K, dan pesanan kembali ke data contoh awal.","Kembalikan",function(){BOTB.reset().then(function(){D=BOTB.load();W=null;toast("Data dikembalikan ke awal.");renderNav();renderBell();route()},function(e){toast(e.message,true)})});
  });

  /* ---------- header ---------- */
  var mq=window.matchMedia("(max-width:1024px)");
  $("tog").onclick=function(){if(mq.matches)document.body.classList.toggle("open");else{document.body.classList.toggle("mini");try{localStorage.setItem("botb-mini",document.body.classList.contains("mini")?"1":"")}catch(e){}}};
  try{if(localStorage.getItem("botb-mini"))document.body.classList.add("mini")}catch(e){}
  $("scrim").onclick=function(){document.body.classList.remove("open")};
  function themeIcon(){$("theme").innerHTML=document.documentElement.classList.contains("dark")?IC.sun:IC.moon}
  $("theme").onclick=function(){var d=document.documentElement.classList.toggle("dark");try{localStorage.setItem("botb-theme",d?"dark":"light")}catch(e){}themeIcon()};
  themeIcon();
  $("gs").onsubmit=function(x){x.preventDefault();OQ=$("gq").value.trim();OF="semua";OK="semua";OP=1;if(location.hash==="#pesanan")route();else location.hash="#pesanan"};
  document.addEventListener("keydown",function(x){
    if((x.ctrlKey||x.metaKey)&&x.key.toLowerCase()==="k"){x.preventDefault();$("gq").focus()}
    if(x.key==="Escape"){if($("ov").classList.contains("open"))closeModal();closeMenus()}
  });
  function closeMenus(){["bellMenu","usrMenu"].forEach(function(id){$(id).hidden=true});$("bell").setAttribute("aria-expanded","false");$("usr").setAttribute("aria-expanded","false")}
  function toggleMenu(btn,menu){var open=$(menu).hidden;closeMenus();$(menu).hidden=!open;$(btn).setAttribute("aria-expanded",open)}
  $("bell").onclick=function(x){x.stopPropagation();toggleMenu("bell","bellMenu")};
  $("usr").onclick=function(x){x.stopPropagation();toggleMenu("usr","usrMenu")};
  document.addEventListener("click",function(x){if(!x.target.closest(".dd"))closeMenus()});
  $("bellMenu").addEventListener("click",function(x){var a=x.target.closest("[data-nv]");if(a){x.preventDefault();closeMenus();viewOrder(a.dataset.nv)}});
  function renderBell(){
    var p=pending();
    $("bdot").hidden=!p.length;
    $("bellMenu").innerHTML='<h4>Notifikasi <span class="note">'+p.length+' menunggu</span></h4>'+(p.length?p.slice(0,8).map(function(o){return '<a href="#pesanan" data-nv="'+esc(o.id)+'"><span class="av '+avc(o.e||o.n)+'">'+esc(ini(o.n))+'</span><span><b style="font-weight:500">'+esc(o.n)+'</b> menunggu pembayaran<span class="sub">'+esc(o.id)+' · '+esc(o.t)+' × '+esc(o.q)+' · '+rp(total(o))+'</span></span></a>'}).join("")+'<hr><a href="#pesanan" style="justify-content:center">Lihat semua pesanan</a>':'<p class="note" style="margin:8px">Tidak ada pesanan yang menunggu pembayaran.</p>');
  }

  /* ---------- sinkron dengan server ---------- */
  var LISTV={dashboard:1,pesanan:1,pembeli:1,kategori:1,event:1,gelang:1};
  function redraw(){renderNav();renderBell();if(!$("ov").classList.contains("open")&&LISTV[cur()]){var y=window.scrollY;route();window.scrollTo(0,y)}}
  window.addEventListener("botb:sync",function(x){
    var fresh=BOTB.load();
    if(x.detail.source==="save"){D=fresh;redraw();return}
    /* polling: hanya pesanan yang diperbarui, isian formulir yang belum disimpan tidak tersentuh */
    var known={};D.orders.forEach(function(o){known[o.id]=o.s+"|"+(o.rd||[]).length+"|"+((o.mail||{}).outbox||"")});
    var neu=fresh.orders.filter(function(o){return !(o.id in known)}),chg=fresh.orders.length!==D.orders.length||fresh.orders.some(function(o){return known[o.id]!==o.s+"|"+(o.rd||[]).length+"|"+((o.mail||{}).outbox||"")});
    D.orders=fresh.orders;
    if(neu.length)toast("Pesanan baru masuk: "+neu[0].id+" ("+neu[0].n+")"+(neu.length>1?" dan "+(neu.length-1)+" lainnya":"")+".");
    if(chg)redraw();
  });
  window.addEventListener("botb:error",function(x){toast("Gagal menyimpan: "+x.detail.message,true)});
  window.addEventListener("botb:auth",function(){showLogin("Sesi berakhir. Silakan login lagi.")});
  setInterval(function(){if(!document.hidden&&!$("ov").classList.contains("open"))BOTB.refresh().catch(function(e){if(e.status===401)showLogin("Sesi berakhir. Silakan login lagi.")})},20000);
  $("logout").onclick=function(x){x.preventDefault();BOTB.api("POST","/api/admin/logout",{}).then(function(){location.reload()})};
  if(ME&&ME.username){[].forEach.call(document.querySelectorAll("[data-uname]"),function(n){n.textContent=ME.username})}

  renderBell();route();
}
})();
