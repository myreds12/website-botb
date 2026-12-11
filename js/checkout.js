/* Halaman pembayaran.
   - Xendit aktif: invoice dibuat server (nominal dihitung server), status dari Xendit/webhook.
   - Mode simulasi: hasil pembayaran dipilih di panel simulasi, lalu dicatat server. */
(function(){
  "use strict";
  var $=function(id){return document.getElementById(id)};
  var esc=function(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var rp=function(n){return "Rp"+Math.round(+n||0).toLocaleString("id-ID")};
  var D=null,app=$("app");
  var id=new URLSearchParams(location.search).get("order");
  var KEY=new URLSearchParams(location.search).get("key")||"";
  function ourl(a){return "/api/orders/"+encodeURIComponent(O?O.id:id)+(a||"")+"?key="+encodeURIComponent(KEY)}
  var O=null,EV={};
  var api=BOTB.api;
  function save(){} /* pilihan metode cukup disimpan di halaman; server mencatatnya saat pembayaran selesai */
  function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
  function digits(seed,n){var out="",h=hash(seed);while(out.length<n){h=Math.imul(h^(h>>>15),2246822507)>>>0;out+=String(h%10)}return out}
  function toast(m){var t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(function(){t.remove()},2200)}
  function copy(v){(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){toast("Disalin: "+v)},function(){toast(v)})}
  function I(d,s){return '<svg width="'+(s||22)+'" height="'+(s||22)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'}
  var IC={
    bank:I('<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'),
    wallet:I('<path d="M3 7a2 2 0 0 1 2-2h12v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16" cy="13.5" r="1.3"/>'),
    qr:I('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-7M17 21v0"/>'),
    card:I('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'),
    store:I('<path d="M4 9 5 4h14l1 5M4 9h16v11H4zM4 9a3 3 0 0 0 5 0 3 3 0 0 0 6 0 3 3 0 0 0 5 0"/><path d="M10 20v-5h4v5"/>'),
    chev:I('<path d="m6 9 6 6 6-6"/>',18),
    ok:I('<path d="M20 6 9 17l-5-5"/>',36),
    bad:I('<path d="M6 6l12 12M18 6 6 18"/>',36),
    back:I('<path d="M15 6l-6 6 6 6"/>',18)
  };
  /* Daftar metode: nama bank/e-wallet ditulis sebagai teks, warna hanya penanda. */
  var GROUPS=[
    {k:"va",t:"Virtual Account",s:"Transfer dari ATM, m-banking, atau internet banking",ic:"bank",items:[
      ["BCA","#0060AF",3901],["BNI","#F15A23",8808],["BRI","#00529C",26215],["MANDIRI","#003D79",88908],["PERMATA","#E30613",8214],["BSI","#00A39D",9347]]},
    {k:"qris",t:"QRIS",s:"Scan dengan aplikasi bank atau e-wallet apa pun",ic:"qr",items:[["QRIS","#E11D48"]]},
    {k:"ew",t:"E-Wallet",s:"Bayar lewat aplikasi dompet digital",ic:"wallet",items:[["OVO","#4C3494"],["DANA","#118EEA"],["SHOPEEPAY","#EE4D2D"],["LINKAJA","#E82529"]]},
    {k:"cc",t:"Kartu Kredit / Debit",s:"Visa, Mastercard, JCB",ic:"card",items:[["KARTU","#0F172A"]]},
    {k:"ro",t:"Gerai Retail",s:"Bayar tunai di kasir minimarket",ic:"store",items:[["ALFAMART","#D7182A"],["INDOMARET","#0050A0"]]}
  ];
  function chip(name,col){return '<span class="chip" style="background:'+col+'">'+esc(name)+'</span>'}
  function label(n){return {MANDIRI:"Mandiri",PERMATA:"Permata",SHOPEEPAY:"ShopeePay",LINKAJA:"LinkAja",ALFAMART:"Alfamart",INDOMARET:"Indomaret",KARTU:"Kartu"}[n]||n}

  /* QR dekoratif (tidak bisa dipindai) */
  function qr(seed,dark){
    var n=25,h=hash(seed),cells="",c=dark||"#0F172A";
    function finder(x,y){return '<rect x="'+x+'" y="'+y+'" width="7" height="7" fill="'+c+'"/><rect x="'+(x+1)+'" y="'+(y+1)+'" width="5" height="5" fill="#fff"/><rect x="'+(x+2)+'" y="'+(y+2)+'" width="3" height="3" fill="'+c+'"/>'}
    for(var y=0;y<n;y++)for(var x=0;x<n;x++){
      if((x<8&&y<8)||(x>n-9&&y<8)||(x<8&&y>n-9))continue;
      h=Math.imul(h^(h>>>13),1274126177)>>>0;
      if(h%100<48)cells+='<rect x="'+x+'" y="'+y+'" width="1" height="1"/>';
    }
    return '<svg viewBox="-1 -1 '+(n+2)+' '+(n+2)+'" shape-rendering="crispEdges" role="img" aria-label="Kode QR simulasi"><rect x="-1" y="-1" width="'+(n+2)+'" height="'+(n+2)+'" fill="#fff"/><g fill="'+c+'">'+cells+'</g>'+finder(0,0)+finder(n-7,0)+finder(0,n-7)+'</svg>';
  }

  /* ID kursi "A-3-7" -> "Sektor A · baris 3 · no. 7" (BA/BB/BF/BG = balkon) */
  function seatName(id){var p=String(id).split("-");if(p.length!==3)return id;return (/^B[A-Z]$/.test(p[0])?"Balkon "+p[0][1]:"Sektor "+p[0])+" · baris "+p[1]+" · no. "+p[2]}
  function summary(){
    return '<aside class="card sum"><div class="card-h"><h2>Ringkasan pesanan</h2><p>Order '+esc(O.id)+'</p></div><div class="card-b">'+
      '<div class="ev"><img src="img/poster.jpg" alt=""><div><b>'+esc(EV.name)+'</b><small>'+esc(EV.date)+'<br>'+esc(EV.time)+'<br>'+esc(EV.venue)+', '+esc(EV.city)+'</small></div></div>'+
      '<dl><dt>Pembeli</dt><dd>'+esc(O.n)+'</dd>'+(O.nik?'<dt>No. KTP</dt><dd>'+esc(O.nik)+'</dd>':'')+(O.ph?'<dt>No. HP</dt><dd>'+esc(O.ph)+'</dd>':'')+'<dt>Email</dt><dd>'+esc(O.e)+'</dd>'+(O.sp?'<dt>Pendukung</dt><dd>'+esc(O.sp)+'</dd>':'')+'<dt>Kategori</dt><dd>'+esc(O.t)+'</dd>'+
      (O.seats&&O.seats.length?'<dt>Kursi</dt><dd>'+O.seats.map(function(x,i){return esc((O.seatLabels&&O.seatLabels[i])||seatName(x))}).join("<br>")+'</dd>':'')+
      '<dt>Harga</dt><dd>'+esc(O.q)+' × '+rp(O.p)+'</dd></dl>'+
      '<div class="tot"><span>Total bayar</span><b>'+rp(O.p*O.q)+'</b></div>'+
      '<p class="inv">ID invoice: '+esc(O.pay.inv)+'</p></div></aside>';
  }

  /* ---------- view: pilih metode ---------- */
  function vChoose(){
    app.innerHTML='<div class="grid"><section><div class="card"><div class="card-h"><h2>Pilih metode pembayaran</h2><p>Semua metode di bawah disimulasikan untuk keperluan demo.</p></div>'+
      GROUPS.map(function(g,gi){return '<div class="grp'+(gi===0?' open':'')+'"><button aria-expanded="'+(gi===0)+'" data-g="'+gi+'"><span class="gi">'+IC[g.ic]+'</span><span>'+g.t+'<small>'+g.s+'</small></span><span class="chev">'+IC.chev+'</span></button>'+
        '<div class="opts"'+(gi===0?'':' hidden')+'>'+g.items.map(function(it,ii){return '<button class="opt" data-m="'+gi+':'+ii+'">'+chip(it[0],it[1])+label(it[0])+'</button>'}).join("")+'</div></div>'}).join("")+
      '</div><button class="back noprint" id="cancelOrder">'+IC.back+'Batalkan dan kembali ke situs</button></section>'+summary()+'</div>';
  }
  app.addEventListener("click",function(x){
    var b=x.target.closest("button");if(!b)return;
    if(b.dataset.g!=null){var g=b.parentNode,open=!g.classList.contains("open");g.classList.toggle("open",open);b.setAttribute("aria-expanded",open);g.querySelector(".opts").hidden=!open}
    else if(b.dataset.m){var p=b.dataset.m.split(":");vPay(GROUPS[+p[0]],GROUPS[+p[0]].items[+p[1]])}
    else if(b.id==="cancelOrder"){if(confirm("Batalkan pesanan "+O.id+"? Kursi akan dilepas."))finish("CANCELLED")}
    else if(b.dataset.copy)copy(b.dataset.copy);
  });

  /* ---------- view: instruksi per metode ---------- */
  function vPay(g,it){
    var name=label(it[0]),amt=O.p*O.q,body="",pay=true;
    O.pay.method=g.t;O.pay.channel=name;save();
    if(g.k==="va"){
      var va=String(it[2])+digits(O.pay.inv+it[0],16-String(it[2]).length);
      O.pay.va=va;save();
      body='<div class="big"><div><small>Nomor Virtual Account '+name+'</small><b>'+va.replace(/(\d{4})(?=\d)/g,"$1 ")+'</b></div><button class="copy" data-copy="'+va+'">Salin</button></div>'+
        '<div class="big"><div><small>Jumlah tagihan</small><b>'+rp(amt)+'</b></div><button class="copy" data-copy="'+amt+'">Salin</button></div>'+
        '<div class="tabs" role="tablist"><button class="on" data-tab="0">ATM</button><button data-tab="1">Mobile banking</button><button data-tab="2">Internet banking</button></div>'+
        '<ol class="steps" id="steps"></ol>';
    }else if(g.k==="qris"){
      body='<div class="center">'+qr(O.pay.inv,"#0F172A").replace('<svg','<svg class="qr"')+'<b>'+rp(amt)+'</b><p class="muted">Scan QR di atas dengan aplikasi bank atau e-wallet yang mendukung QRIS.<br>QR ini hanya simulasi dan tidak bisa dipindai.</p></div>';
    }else if(g.k==="ew"){
      body='<div class="fld"><label for="ph">Nomor HP terdaftar di '+name+'</label><input id="ph" inputmode="tel" placeholder="08xxxxxxxxxx" autocomplete="tel"><p class="err" id="perr"></p></div>'+
        '<p class="muted">Setelah menekan tombol, notifikasi pembayaran dikirim ke aplikasi '+name+'. Buka aplikasi dan konfirmasi pembayaran dalam 55 detik.</p>';
    }else if(g.k==="cc"){
      body='<div class="hint">Kartu uji: <code>4000 0000 0000 0002</code> berhasil, <code>4000 0000 0000 0010</code> ditolak. Tanggal kedaluwarsa dan CVV bebas.</div>'+
        '<div class="fld"><label for="cn">Nomor kartu</label><input id="cn" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="19"></div>'+
        '<div class="row2"><div class="fld"><label for="ce">Berlaku hingga</label><input id="ce" placeholder="BB/TT" maxlength="5" autocomplete="cc-exp"></div><div class="fld"><label for="cv">CVV</label><input id="cv" inputmode="numeric" maxlength="4" placeholder="123" autocomplete="cc-csc"></div></div>'+
        '<div class="fld"><label for="cnm">Nama di kartu</label><input id="cnm" autocomplete="cc-name" value="'+esc(O.n.toUpperCase())+'"></div><p class="err" id="cerr"></p>';
    }else{
      var code=digits(O.pay.inv+it[0],12);O.pay.va=code;save();
      body='<div class="big"><div><small>Kode pembayaran '+name+'</small><b>'+code.replace(/(\d{4})(?=\d)/g,"$1 ")+'</b></div><button class="copy" data-copy="'+code+'">Salin</button></div>'+
        '<ol class="steps"><li>Datang ke gerai '+name+' terdekat.</li><li>Sampaikan ke kasir ingin membayar tagihan <b>Xendit</b> / <b>'+esc(D.site.title.split("–")[0].trim())+'</b>.</li><li>Tunjukkan kode pembayaran di atas.</li><li>Bayar sebesar '+rp(amt)+' (dapat dikenai biaya admin gerai).</li><li>Simpan struk sebagai bukti pembayaran.</li></ol>';
    }
    var mainBtn={va:"",qris:"",ew:"Kirim notifikasi ke "+name,cc:"Bayar "+rp(amt),ro:""}[g.k];
    app.innerHTML='<div class="grid"><section><div class="card"><div class="card-h"><div class="ph">'+chip(it[0],it[1])+'<div><b>'+g.t+(g.items.length>1||g.k==="va"?' · '+name:'')+'</b><small>'+esc(g.s)+'</small></div></div></div><div class="card-b">'+body+
      (mainBtn?'<button class="btn p" id="go" style="margin-top:8px">'+mainBtn+'</button>':'')+
      '<div class="simbox noprint"><p><b>Panel simulasi.</b> Di produksi, status berubah otomatis saat Xendit mengirim webhook pembayaran. Untuk demo, pilih hasilnya di sini.</p>'+
      '<button class="btn sim" id="simPay"'+(mainBtn?' hidden':'')+'>Simulasikan pembayaran berhasil</button>'+
      '<div class="links"><button id="simExp">Simulasikan kedaluwarsa</button><button id="simFail">Simulasikan gagal</button></div></div>'+
      '</div></div><button class="back noprint" id="chg">'+IC.back+'Ganti metode pembayaran</button></section>'+summary()+'</div>';
    $("chg").onclick=vChoose;
    $("simPay").onclick=function(){process(name)};
    $("simExp").onclick=function(){finish("EXPIRED")};
    $("simFail").onclick=function(){fail("Pembayaran ditolak oleh "+name+" (simulasi).")};
    if(g.k==="va"){
      var ST=[
        ["Masukkan kartu ATM "+name+" dan PIN.","Pilih menu Transaksi Lainnya › Transfer › Virtual Account.","Masukkan nomor Virtual Account "+O.pay.va+".","Periksa nama merchant dan jumlah "+rp(amt)+", lalu konfirmasi.","Simpan struk sebagai bukti pembayaran."],
        ["Buka aplikasi m-banking "+name+" dan masuk.","Pilih menu Transfer › Virtual Account.","Masukkan nomor Virtual Account "+O.pay.va+".","Periksa detail tagihan "+rp(amt)+", lalu masukkan PIN.","Pembayaran selesai, status pesanan diperbarui otomatis."],
        ["Masuk ke internet banking "+name+".","Pilih Pembayaran › Virtual Account.","Masukkan nomor Virtual Account "+O.pay.va+".","Konfirmasi dengan token atau OTP.","Pembayaran selesai."]];
      var tab=function(i){$("steps").innerHTML=ST[i].map(function(s){return "<li>"+esc(s)+"</li>"}).join("");[].forEach.call(document.querySelectorAll("[data-tab]"),function(b){b.classList.toggle("on",+b.dataset.tab===i)})};
      document.querySelector(".tabs").onclick=function(x){var b=x.target.closest("[data-tab]");if(b)tab(+b.dataset.tab)};tab(0);
    }
    if(g.k==="ew"){
      $("go").onclick=function(){
        var v=$("ph").value.replace(/\D/g,"");
        if(!/^08\d{8,11}$/.test(v)){$("perr").textContent="Isi nomor HP yang valid, contoh: 081234567890.";return}
        $("perr").textContent="";$("go").disabled=true;$("go").textContent="Notifikasi terkirim. Menunggu konfirmasi di aplikasi…";$("simPay").hidden=false;$("simPay").textContent="Simulasikan konfirmasi di aplikasi "+name;
      };
    }
    if(g.k==="cc"){
      $("cn").addEventListener("input",function(){var v=this.value.replace(/\D/g,"").slice(0,16);this.value=v.replace(/(\d{4})(?=\d)/g,"$1 ")});
      $("ce").addEventListener("input",function(){var v=this.value.replace(/\D/g,"").slice(0,4);this.value=v.length>2?v.slice(0,2)+"/"+v.slice(2):v});
      $("go").onclick=function(){
        var n=$("cn").value.replace(/\D/g,""),e=$("ce").value,c=$("cv").value.replace(/\D/g,"");
        if(n.length<15)return void($("cerr").textContent="Nomor kartu belum lengkap.");
        if(!/^(0[1-9]|1[0-2])\/\d\d$/.test(e))return void($("cerr").textContent="Isi tanggal berlaku dengan format BB/TT, contoh 12/29.");
        if(c.length<3)return void($("cerr").textContent="CVV terdiri dari 3 atau 4 angka.");
        $("cerr").textContent="";O.pay.channel=(n[0]==="4"?"Visa":n[0]==="5"?"Mastercard":n[0]==="3"?"JCB":"Kartu")+" •••• "+n.slice(-4);save();
        showProc("Verifikasi 3-D Secure…","Menghubungi bank penerbit kartu");
        setTimeout(function(){if(/0010$/.test(n)){hideProc();fail("Kartu ditolak oleh bank penerbit (simulasi). Coba kartu lain atau metode lain.")}else process(O.pay.channel)},1400);
      };
    }
    window.scrollTo(0,0);
  }

  function showProc(t,s){$("procT").textContent=t;$("procS").textContent=s;$("proc").hidden=false}
  function hideProc(){$("proc").hidden=true}
  function process(ch){
    showProc("Memproses pembayaran…","Menunggu konfirmasi dari "+ch);
    setTimeout(function(){hideProc();finish("PAID")},1600);
  }
  function fail(msg){
    O.pay.status="FAILED";O.pay.lastError=msg;save();
    var c=document.createElement("div");c.className="hint";c.style.cssText="background:var(--err-bg);color:var(--err);margin-top:14px";c.textContent=msg+" Pesanan masih menunggu pembayaran.";
    var box=document.querySelector(".card-b");box.insertBefore(c,box.firstChild);
    O.pay.status="PENDING";save();
  }
  var busy=false;
  function finish(status){
    if(busy)return;busy=true;clearInterval(timer);
    var url=ourl(status==="CANCELLED"?"/cancel":"/simulate");
    var body=status==="CANCELLED"?{}:{result:status,method:O.pay.method,channel:O.pay.channel,va:O.pay.va};
    api("POST",url,body).then(function(o){
      busy=false;hideProc();O=o;
      if(status==="EXPIRED"&&O.s==="menunggu"){setTimeout(function(){finish("EXPIRED")},5000);return}
      render();
    },function(e){
      busy=false;hideProc();toast(e.message);
      if(O.s==="menunggu"&&status!=="EXPIRED"){tick();timer=setInterval(tick,1000)}
    });
  }

  /* ---------- view: hasil ---------- */
  function vPaid(){
    var paid=new Date(O.pay.paidAt||Date.now()),T=O.tickets||[];
    app.innerHTML='<div class="stat"><div class="ic ok">'+IC.ok+'</div><h1>Pembayaran berhasil</h1><p>Terima kasih, '+esc(O.n)+'. '+T.length+' e-ticket '+(O.mailSent?'sudah dikirim ke':'akan dikirim ke')+' <b>'+esc(O.e)+'</b>.</p></div>'+
      '<div class="gelang"><b>Penukaran gelang di venue</b><ol><li>Datang ke loket penukaran '+esc(EV.venue)+' pada hari acara.</li><li>Tunjukkan QR e-ticket (dari email atau halaman ini) dan <b>KTP asli</b> atas nama '+esc(O.n)+'.</li><li>Setiap QR ditukar dengan 1 gelang, dan hanya berlaku satu kali.</li></ol></div>'+
      '<div class="card rcpt sum"><div class="card-b"><dl><dt>Kode booking</dt><dd><b>'+esc(O.id)+'</b></dd><dt>Pendukung</dt><dd>'+esc(O.sp||"Umum")+'</dd><dt>Metode</dt><dd>'+esc(O.pay.method||"-")+' · '+esc(O.pay.channel||"-")+'</dd><dt>Dibayar</dt><dd>'+paid.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})+'</dd><dt>ID invoice</dt><dd style="word-break:break-all">'+esc(O.pay.inv)+'</dd></dl><div class="tot"><span>Total dibayar</span><b>'+rp(O.p*O.q)+'</b></div></div></div>'+
      '<div class="tickets">'+T.map(function(t){return '<article class="tk'+(t.redeemedAt?' used':'')+'"><div class="l"><small>E-TICKET '+t.n+' DARI '+T.length+' · '+esc(EV.date)+' · '+esc(EV.time)+'</small><b>'+esc(EV.name)+'</b><dl><dt>Nama</dt><dd>'+esc(O.n)+'</dd><dt>Kategori</dt><dd>'+esc(O.t)+'</dd>'+(t.seat?'<dt>Kursi</dt><dd>'+esc(t.seatLabel||seatName(t.seat))+'</dd>':'')+'<dt>Pendukung</dt><dd>'+esc(O.sp||"Umum")+'</dd><dt>Venue</dt><dd>'+esc(EV.venue)+'</dd></dl>'+(t.redeemedAt?'<p class="usedtag">Sudah ditukar gelang</p>':'')+'</div><div class="r">'+(window.QR?QR.svg(t.qr,{label:"QR e-ticket "+t.code}):'')+'<span>'+esc(t.code)+'</span></div></article>'}).join("")+'</div>'+
      '<p class="muted center" style="margin-top:14px">Jangan bagikan QR ini. QR yang sudah dipindai saat penukaran tidak bisa dipakai lagi.</p>'+
      '<div class="acts noprint" style="max-width:520px;margin:20px auto 0"><a class="btn" href="index.html">Kembali ke situs</a><button class="btn" onclick="window.print()">Cetak / simpan PDF</button></div>'+
      '<p class="center noprint" style="margin-top:14px"><a class="muted" href="admin/#pesanan" target="_blank" rel="noopener">Lihat pesanan ini di panel admin ↗</a></p>';
    $("timerBox").hidden=true;
  }
  function vClosed(){
    var exp=O.pay&&O.pay.status==="EXPIRED";
    app.innerHTML='<div class="stat"><div class="ic bad">'+IC.bad+'</div><h1>'+(exp?'Waktu pembayaran habis':'Pesanan dibatalkan')+'</h1><p>'+(exp?'Invoice '+esc(O.id)+' kedaluwarsa sebelum dibayar.':'Pesanan '+esc(O.id)+' sudah dibatalkan.')+' Kursi sudah dilepas. Silakan pesan ulang dari halaman tiket.</p>'+
      '<div class="acts" style="max-width:420px;margin:24px auto 0"><a class="btn p" href="index.html#tiket">Pesan ulang</a></div></div>';
    $("timerBox").hidden=true;
  }
  function vNotFound(){
    app.innerHTML='<div class="stat"><div class="ic bad">'+IC.bad+'</div><h1>Invoice tidak ditemukan</h1><p>Tautan pembayaran tidak valid atau pesanan sudah dihapus. Pilih tiket dari halaman utama untuk membuat pesanan baru.</p><div class="acts" style="max-width:420px;margin:24px auto 0"><a class="btn p" href="index.html#tiket">Ke halaman tiket</a></div></div>';
    $("timerBox").hidden=true;
  }

  /* ---------- timer ---------- */
  var timer=0;
  function tick(){
    var left=Math.max(0,Math.floor((O.pay.exp-Date.now())/1000));
    var h=Math.floor(left/3600),m=Math.floor(left%3600/60),s=left%60;
    $("timer").textContent=(h<10?"0":"")+h+":"+(m<10?"0":"")+m+":"+(s<10?"0":"")+s;
    if(!left)finish("EXPIRED");
  }

  function render(){
    if(!O)return vNotFound();
    if(O.s==="lunas")return vPaid();
    if(O.s==="batal")return vClosed();
    if(O.pay.exp<=Date.now())return finish("EXPIRED");
    if(API&&API.xendit&&!forceSim)vXendit();else vChoose();
    tick();clearInterval(timer);timer=setInterval(tick,1000);
  }

  /* ---------- Xendit Invoice (mode test/live) lewat server.js ---------- */
  var API=null,forceSim=false,qs=new URLSearchParams(location.search);
  function vXendit(msg,err){
    var has=O.pay.xid&&O.pay.url;
    app.innerHTML='<div class="grid"><section><div class="card"><div class="card-h"><h2>Pembayaran</h2><p>Diproses oleh Xendit'+(API.mode==="test"?' · mode test':'')+'</p></div><div class="card-b">'+
      (msg?'<div class="hint" style="'+(err?'background:var(--err-bg);color:var(--err)':'')+'">'+esc(msg)+'</div>':'')+
      '<p style="margin:0 0 14px">Klik tombol di bawah untuk membuka halaman pembayaran Xendit. Di sana kamu bisa memilih Virtual Account, QRIS, e-wallet, kartu, atau gerai retail.</p>'+
      '<ul class="steps" style="margin:0 0 18px"><li>Selesaikan pembayaran di halaman Xendit.</li><li>Setelah berhasil, kamu otomatis kembali ke halaman ini dan e-ticket langsung terbit.</li>'+(API.mode==="test"?'<li><b>Mode test:</b> tidak ada dana sungguhan. Di halaman Xendit, gunakan tombol simulasi pembayaran yang tersedia untuk mode test.</li>':'')+'</ul>'+
      '<button class="btn p" id="xpay">'+(has?'Lanjutkan pembayaran di Xendit':'Bayar '+rp(O.p*O.q)+' via Xendit')+'</button>'+
      (has?'<button class="btn" id="xcheck" style="width:100%;margin-top:10px">Saya sudah bayar, cek status</button>':'')+
      '</div></div><button class="back noprint" id="cancelOrder">'+IC.back+'Batalkan dan kembali ke situs</button>'+
      (API.simulation?'<p class="muted noprint" style="margin-top:10px"><button class="back" id="useSim" style="margin:0;text-decoration:underline">Gunakan simulasi lokal (tanpa Xendit)</button></p>':'')+'</section>'+summary()+'</div>';
    $("xpay").onclick=startXendit;
    if($("xcheck"))$("xcheck").onclick=function(){checkXendit(true)};
    if($("useSim"))$("useSim").onclick=function(){forceSim=true;vChoose()};
  }
  function startXendit(){
    showProc("Membuat invoice…","Menghubungi Xendit");
    api("POST",ourl("/pay"),{})
      .then(function(r){
        O=r.order;
        showProc("Mengarahkan ke Xendit…","Halaman pembayaran sedang dibuka");location.href=r.invoice_url;
      })
      .catch(function(e){hideProc();vXendit("Gagal membuat invoice Xendit: "+e.message,true)});
  }
  function checkXendit(manual,tries){
    tries=tries||0;
    showProc("Memeriksa status pembayaran…","Menghubungi Xendit");
    api("POST",ourl("/check"),{}).then(function(o){
      O=o;
      if(O.s!=="menunggu"){hideProc();clearInterval(timer);render()}
      else if(!manual&&tries<4){setTimeout(function(){checkXendit(false,tries+1)},2000)}
      else{hideProc();vXendit(manual?"Pembayaran belum diterima Xendit. Selesaikan pembayaran lalu cek lagi.":qs.get("status")==="failed"?"Pembayaran tidak berhasil atau dibatalkan. Silakan coba lagi.":"Menunggu pembayaran.",manual||qs.get("status")==="failed")}
    }).catch(function(e){hideProc();vXendit("Gagal memeriksa status: "+e.message,true)});
  }

  Promise.all([
    BOTB.ready(),
    api("GET","/api/config").catch(function(){return null}),
    id?api("GET",ourl()).catch(function(){return null}):null
  ]).then(function(r){
    D=r[0];EV=D.event||{};O=r[2];var c=r[1];
    document.title="Pembayaran "+(id||"")+" – "+(EV.name||"");
    API=c&&c.xendit?c:null;
    if(API){
      $("demoBar").innerHTML=API.mode==="test"?'<b>XENDIT TEST MODE</b> Pembayaran diproses Xendit dalam mode test. Tidak ada dana sungguhan yang ditarik.':'<b>XENDIT</b> Pembayaran diproses oleh Xendit.';
      if(API.mode!=="test")$("demoBar").hidden=true;
      var tg=document.querySelector(".merchant .tag");if(tg)tg.textContent=API.mode==="test"?"test":"live";
      var ft=document.querySelector(".foot");if(ft)ft.textContent="Pembayaran diproses oleh Xendit. Status pesanan diperbarui setelah Xendit mengonfirmasi pembayaran.";
    }
    render();
    if(API&&O&&O.s==="menunggu"&&O.pay&&O.pay.xid)checkXendit(false,qs.get("status")==="success"?0:4);
  }).catch(function(){app.innerHTML='<div class="stat"><h1>Server tidak dapat dihubungi</h1><p>Muat ulang halaman ini sebentar lagi.</p></div>'});
})();
