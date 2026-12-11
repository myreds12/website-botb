BOTB.ready().then(function(D0){
  /* denah aktif (Admin > Denah Venue) */
  var VENUE=D0.venue||{sectors:[]};
  function venueSig(v){return v?v.id+":"+(v.sectors||[]).map(function(s){return s.id+(s.seats||[]).length}).join(","):""}
  var VSIG=venueSig(VENUE);
  (function(){
    var xs=[],ys=[];(VENUE.sectors||[]).forEach(function(sc){sc.seats.forEach(function(q){xs.push(q[2]);ys.push(q[3])});
      if(!sc.label&&sc.seats.length){var cx=0,cy=0;sc.seats.forEach(function(q){cx+=q[2];cy+=q[3]});sc.label=[cx/sc.seats.length,cy/sc.seats.length-14]}});
    if(!VENUE.viewBox){var st=(VENUE.stage||{}).rect;if(st){xs.push(st[0],st[0]+st[2]);ys.push(st[1],st[1]+st[3])}
      if(!xs.length){xs=[-200,200];ys=[-200,50]}var x0=Math.min.apply(null,xs)-40,y0=Math.min.apply(null,ys)-40;VENUE.viewBox=[x0,y0,Math.max.apply(null,xs)+40-x0,Math.max.apply(null,ys)+40-y0]}
  })();
  var EV=[
    {id:"jkt",short:"Jakarta",name:"Battle of the Bands",genre:"A tribute to Chrisye: Bulungan vs Teladan vs Mahakam",date:"Jumat, 29 Januari 2027",time:"19.30–22.30 WIB",venue:"Balai Sarbini",city:"Jakarta",color:"#D01A2C",ink:"#FFFFFF",bg:"linear-gradient(100deg,#1C37E8 0%,#D01A2C 55%,#0E9F96 100%)",stub:"BATTLE OF THE BANDS",base:350000,
      lineup:[["Bulungan","Tim biru"],["Teladan","Tim merah"],["Mahakam","Tim tosca"]],
      tiers:[]},
    {id:"bdg",short:"Bandung",name:"Pesta Pinus",genre:"Folk dan akustik di bawah pohon",date:"Sabtu, 6 Maret 2027",time:"14.00 WIB",venue:"Lapang Hutan Pinus",city:"Bandung",color:"#FFD23F",ink:"#17143F",stub:"PESTA PINUS",base:275000,
      lineup:[["Kinanti Senja","20.00"],["Trio Kabut","18.30"],["Angga Rimba","17.00"],["Pohon Kelapa","15.15"]]},
    {id:"dps",short:"Bali",name:"Ombak Malam",genre:"Elektronik dan reggae, tepi pantai",date:"Sabtu, 10 April 2027",time:"17.00 WITA",venue:"Pantai Kala Panggung",city:"Denpasar",color:"#3DD6C6",ink:"#0C2A33",stub:"OMBAK MALAM",base:425000,
      lineup:[["Samudra Beat","22.00"],["Nyoman & Garam","20.15"],["Layar Sunyi","18.45"],["DJ Kora","17.30"]]}
  ];
  var TIERS=[];
  var DEF=TIERS;
  var D=BOTB.load();
  /* ---------- denah Balai Sarbini: sektor, baris, kursi (shared/venue-sarbini.json) ---------- */
  var SEC={},ALL=[];
  VENUE.sectors.forEach(function(sc){
    var rows={};
    sc.seats.forEach(function(q){var id=sc.id+"-"+q[0]+"-"+q[1];(rows[q[0]]=rows[q[0]]||[]).push({id:id,n:q[1],x:q[2],y:q[3]});ALL.push({id:id,sec:sc.id,x:q[2],y:q[3]})});
    sc.rowList=Object.keys(rows).map(Number).sort(function(a,b){return a-b}).map(function(r){return {r:r,seats:rows[r]}});
    sc.maxRow=Math.max.apply(null,sc.rowList.map(function(r){return r.seats.length}));
    SEC[sc.id]=sc;
  });
  function short(id){var sc=SEC[id];return sc?sc.name.replace("Sektor ",""):id}
  function seatName(id){var p=String(id).split("-");return p.length===3&&SEC[p[0]]?SEC[p[0]].name+" · baris "+p[1]+" · no. "+p[2]:id}
  /* kuota terjual & kursi terpesan dihitung server (tanpa data pribadi pembeli) */
  var BOOKED={};
  function setBooked(){BOOKED={};(D.booked||[]).forEach(function(s){BOOKED[s]=1})}
  function soldOf(k){return (D.sold||{})[k]||0}
  function taken(id){if(BOOKED[id])return true;if(!D.demoSeats)return false;var s="jkt"+id,h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;h=(h^(h>>>15))>>>0;return h%100<22}
  function freeIn(sec){var sc=SEC[sec];if(!sc)return 0;var n=0;sc.rowList.forEach(function(r){r.seats.forEach(function(q){if(!taken(q.id))n++})});return n}
  function applyData(){
    setBooked();
    var e=EV[0],x=D.event;
    ["name","genre","date","time","venue","city"].forEach(function(k){if(x[k])e[k]=x[k]});
    e.stub=e.name.toUpperCase();
    e.tiers=D.tiers.map(function(t){
      var secs=(t.sectors||[]).filter(function(s){return SEC[s]}),free=secs.reduce(function(a,s){return a+freeIn(s)},0);
      var left=Math.min((+t.quota||0)-soldOf(t.key),secs.length?free:Infinity),out=t.status==="Habis"||left<=0;
      return {key:t.key,name:t.name,desc:t.desc,p:+t.p,col:t.col||"#8B5A2B",sectors:secs,rows:secs.length>0,soldout:out,stock:out?"Habis":t.status,left:left};
    });
  }
  applyData();
  var tv=0;var st={ev:0,tier:0,qty:1,sel:[],sec:null,sup:null,tierSet:false,step:1};
  var $=function(id){return document.getElementById(id)};
  var rp=function(n){return "Rp"+Math.round(n).toLocaleString("id-ID")};
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  var price=function(){var t=TIERS[st.tier];return t.p||EV[st.ev].base*t.mult};

  function renderPicker(){
    if(!$("picker"))return;
    $("picker").innerHTML=EV.map(function(e,i){
      return '<button class="pick" data-i="'+i+'" aria-pressed="'+(i===st.ev)+'">'+e.short+'</button>';
    }).join("");
  }
  /* ---------- langkah 1: pendukung ---------- */
  var SUPCOL=["#1C37E8","#D01A2C","#0E9F96"];
  function supList(){return (D.site.teams||[]).map(function(t){return String(t).toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase()})}).concat(["Umum"])}
  function renderSups(){
    $("sups").innerHTML=supList().map(function(n,i){var um=n==="Umum",c=um?"#17143F":SUPCOL[i%3];
      return '<button class="sup" data-sup="'+esc(n)+'" aria-pressed="'+(st.sup===n)+'" style="--c:'+c+'"><span class="sdot"></span><b>'+esc(n)+'</b><small>'+(um?"Penonton umum / netral":"Pendukung "+esc(n))+'</small></button>'}).join("");
  }
  /* ---------- langkah 2: kategori ---------- */
  function renderTiers(){
    $("tiers").innerHTML=TIERS.map(function(t,i){
      var left=isFinite(t.left)?Math.max(0,t.left):null;
      return '<button class="tier cat'+(t.soldout?' sold':'')+'" data-t="'+i+'" aria-pressed="'+(st.tierSet&&i===st.tier)+'"'+(t.soldout?' aria-disabled="true"':'')+' style="--c:'+esc(t.col)+'"><span class="cbar"></span><b>'+esc(t.name)+(t.soldout?' <em class="sold-tag">Habis</em>':'')+'</b><span>'+esc(t.desc)+'</span><strong>'+rp(t.p)+'<small> / kursi</small></strong><em class="avail">'+(t.soldout?'Tidak tersedia':left!=null?left+' kursi tersedia':esc(t.stock))+'</em></button>';
    }).join("");
  }
  /* ---------- langkah (wizard) ---------- */
  function go(n,noScroll){
    if(n>=2&&!st.sup)n=1;else if(n>=3&&!st.tierSet)n=2;
    st.step=n;
    [1,2,3].forEach(function(k){$("step"+k).hidden=k!==n});
    if(n===3){fixSec();renderSeats();renderMap();update()}
    renderWiz();
    if(!noScroll){var w=$("wiz");if(w&&w.getBoundingClientRect().top<0||n>1)w.scrollIntoView({behavior:"smooth",block:"start"})}
  }
  function renderWiz(){
    var T=TIERS[st.tier];
    $("wz1").textContent=st.sup||"Belum dipilih";
    $("wz2").textContent=st.tierSet?T.name+" · "+rp(T.p):"Belum dipilih";
    $("wz3").textContent=st.sel.length?st.sel.length+" kursi":"Belum dipilih";
    [].forEach.call($("wiz").querySelectorAll("li"),function(li,i){var k=i+1;li.className=(k===st.step?"on":"")+(k<st.step||(k===1&&st.sup)||(k===2&&st.tierSet)?" done":"");li.querySelector("button").disabled=(k===2&&!st.sup)||(k===3&&(!st.sup||!st.tierSet));if(k===st.step)li.querySelector("button").setAttribute("aria-current","step");else li.querySelector("button").removeAttribute("aria-current")});
  }
  $("sups").addEventListener("click",function(x){var b=x.target.closest("[data-sup]");if(!b)return;st.sup=b.dataset.sup;renderSups();go(st.tierSet?3:2)});
  document.addEventListener("click",function(x){var b=x.target.closest("[data-go]");if(b&&!b.disabled)go(+b.dataset.go)});
  function render(){
    var e=EV[st.ev];
    TIERS=e.tiers||DEF;if(st.tier>=TIERS.length)st.tier=0;
    var tk=$("ticket");
    tk.style.setProperty("background",e.bg||e.color);tk.style.color=e.ink;
    tk.style.setProperty("--tk-ink",e.ink);
    document.documentElement.style.setProperty("--tk",e.color);
    document.documentElement.style.setProperty("--tk-ink",e.ink);
    $("tGenre").textContent=e.genre;$("tName").textContent=e.name;
    $("tDate").textContent=e.date;$("tTime").textContent=e.time;
    $("tVenue").textContent=e.venue;$("tCity").textContent=e.city;$("tStub").textContent=e.stub;
    renderPicker();renderSups();renderTiers();go(st.step,true);
  }
  /* sektor aktif: pertama yang masih punya kursi kosong pada kategori terpilih */
  function fixSec(){
    var T=TIERS[st.tier];if(!T||!T.sectors.length){st.sec=null;return}
    if(st.sec&&T.sectors.indexOf(st.sec)>-1)return;
    st.sec=T.sectors.filter(function(s){return freeIn(s)>0})[0]||T.sectors[0];
  }
  function renderSeats(){
    var T=TIERS[st.tier];fixSec();
    if(!T.rows){$("seatBox").innerHTML="";return}
    var sc=SEC[st.sec];
    var tabs=T.sectors.length>1?'<div class="sectabs" role="group" aria-label="Pilih sektor">'+T.sectors.map(function(s){var f=freeIn(s);return '<button data-sec="'+s+'" aria-pressed="'+(s===st.sec)+'"'+(f?'':' disabled')+'>'+esc(SEC[s].name)+'<small>'+(f?f+' kosong':'penuh')+'</small></button>'}).join("")+'</div>':'';
    $("seatBox").innerHTML=tabs+'<div class="seatmap" style="--n:'+sc.maxRow+'"><div class="screen">Panggung</div><p class="sechd">'+esc(sc.name)+' · '+sc.rowList.length+' baris · baris 1 paling dekat panggung</p>'+sc.rowList.map(function(r){
      return '<div class="srow"><i>'+r.r+'</i>'+r.seats.map(function(q){var tk=taken(q.id)||T.soldout;return '<button class="seat" data-s="'+q.id+'" aria-label="'+esc(seatName(q.id))+(tk?', tidak tersedia':'')+'" aria-pressed="'+(!tk&&st.sel.indexOf(q.id)>-1)+'"'+(tk?' disabled':'')+'>'+q.n+'</button>'}).join("")+'</div>'}).join("")+
      '</div><div class="legend"><span><b></b>Kosong</span><span><b style="background:var(--tk);border-color:var(--tk)"></b>Pilihanmu</span><span><b style="background:var(--line);opacity:.45"></b>Terisi</span></div><p class="note">Pilih sampai 6 kursi, boleh dari sektor berbeda dalam kategori yang sama.</p>';
  }
  /* sektor -> kategori: pilih kategori pertama yang belum habis dan memuat sektor itu */
  function tierOfSec(sec){
    var cur=TIERS[st.tier];if(cur&&cur.sectors.indexOf(sec)>-1)return st.tier;
    var first=-1;for(var i=0;i<TIERS.length;i++)if(TIERS[i].sectors.indexOf(sec)>-1){if(first<0)first=i;if(!TIERS[i].soldout)return i}
    return first;
  }
  /* Denah Balai Sarbini: setiap titik = 1 kursi sesuai gambar arsitek, panggung di bawah */
  function renderMap(){
    var e=EV[st.ev],box=$("mapBox");
    if(!e.tiers||!e.tiers.length){box.hidden=true;box.innerHTML="";return}
    box.hidden=false;
    var T=TIERS[st.tier],own={},col={},sel={};
    TIERS.forEach(function(t,i){t.sectors.forEach(function(s){if(!(s in own)){own[s]=i;col[s]=t.col}})});
    T.sectors.forEach(function(s){own[s]=st.tier;col[s]=T.col});
    st.sel.forEach(function(s){sel[s]=1});
    var V=VENUE,vb=V.viewBox,R=V.seatR||5,S=V.stage||{};
    var h='<h3>Denah '+esc(V.name||e.venue)+'</h3><svg class="mapsvg" id="msvg" viewBox="'+vb.join(" ")+'" role="img" aria-label="Denah kursi '+esc(V.name||e.venue)+'. Pilih sektor dari daftar di bawah denah.">';
    if(V.buildingR)h+='<circle r="'+V.buildingR+'" fill="var(--surface)" stroke="var(--line)" stroke-width="3"/><text x="0" y="'+(-V.buildingR+30)+'" text-anchor="middle" font-size="13" fill="var(--muted)">Ruang kontrol</text>';
    if(V.balconyWallR)h+='<circle r="'+V.balconyWallR+'" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="6 6"/>';
    if(V.floorR)h+='<circle r="'+V.floorR+'" fill="none" stroke="var(--line)" stroke-width="2"/>';
    if(S.rect)h+='<rect x="'+S.rect[0]+'" y="'+S.rect[1]+'" width="'+S.rect[2]+'" height="'+S.rect[3]+'" rx="10" fill="var(--line)"/><text x="'+(S.rect[0]+S.rect[2]/2)+'" y="'+(S.rect[1]+S.rect[3]/2+8)+'" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink)" letter-spacing="2">STAGE</text>';
    else if(S.r){var bw=Math.sqrt(S.r*S.r-S.edge*S.edge).toFixed(1);h+='<path d="M-'+bw+' '+S.edge+'A'+S.r+' '+S.r+' 0 0 0 '+bw+' '+S.edge+'Z" fill="var(--line)"/><text x="0" y="'+(S.edge+62)+'" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)" letter-spacing="2">STAGE</text>'}
    V.sectors.forEach(function(sc){
      var mine=own[sc.id]===st.tier,sold=sc.id in own,c=sold?col[sc.id]:"#D7262E",op=!sold?.55:mine?(sc.id===st.sec?1:.75):.3;
      h+='<g class="sec'+(sc.id===st.sec&&mine?' on':'')+'" data-sec="'+sc.id+'" fill="'+c+'" opacity="'+op+'">';
      sc.seats.forEach(function(q){var id=sc.id+"-"+q[0]+"-"+q[1];h+='<circle cx="'+q[2]+'" cy="'+q[3]+'" r="'+(sel[id]?R+1.6:R)+'"'+(sel[id]?' fill="var(--ink)"':taken(id)?' fill-opacity=".28"':'')+'/>'});
      h+='</g><text class="seclbl" x="'+sc.label[0]+'" y="'+(sc.label[1]+5)+'" text-anchor="middle">'+esc(short(sc.id).replace("Balkon ","Blk "))+'</text>';
    });
    (V.stairs||[]).forEach(function(p){h+='<rect x="'+(p[0]-8)+'" y="'+(p[1]-8)+'" width="16" height="16" rx="3" fill="#F5D90A" stroke="#17143F" stroke-width="1.5"/>'});
    var lg={};TIERS.forEach(function(t){(lg[t.col]=lg[t.col]||[]).push(t.name)});
    h+='</svg><div class="legend">'+Object.keys(lg).map(function(c){return '<span><b style="background:'+c+';border-color:'+c+'"></b>'+esc(lg[c].join(", "))+'</span>'}).join("")+'<span><b style="background:#D7262E;border-color:#D7262E;opacity:.6"></b>Tidak dijual</span>'+((V.stairs||[]).length?'<span><b style="background:#F5D90A;border-color:#17143F"></b>Tangga ke lobi</span>':'')+'</div><p class="note">Setiap titik adalah satu kursi ('+ALL.length.toLocaleString("id-ID")+' kursi). Ketuk sektor pada denah untuk memilihnya. Titik pudar berarti kursi sudah terisi.</p>';
    box.innerHTML=h;
  }
  function chooseSec(sec){
    var i=tierOfSec(sec);
    if(i<0){toast(SEC[sec].name+" tidak dijual untuk acara ini.");return}
    if(i!==st.tier){st.tier=i;st.sel=[];st.tierSet=true}
    st.sec=sec;renderTiers();renderSeats();renderMap();update();
    var sb=$("seatBox");if(sb&&sb.scrollIntoView&&window.innerWidth<820)sb.scrollIntoView({behavior:"smooth",block:"start"});
  }
  $("mapBox").addEventListener("click",function(x){
    var svg=$("msvg");if(!svg||!svg.contains(x.target))return;
    var pt=svg.createSVGPoint();pt.x=x.clientX;pt.y=x.clientY;var m=svg.getScreenCTM();if(!m)return;pt=pt.matrixTransform(m.inverse());
    var best=null,bd=1e9;ALL.forEach(function(q){var d=(q.x-pt.x)*(q.x-pt.x)+(q.y-pt.y)*(q.y-pt.y);if(d<bd){bd=d;best=q}});
    if(best&&bd<30*30)chooseSec(best.sec);
  });
  function update(){
    var T=TIERS[st.tier],seated=!!T.rows;
    if(seated)st.qty=st.sel.length;
    $("qtyBox").hidden=seated;$("seatBox").hidden=!seated;
    $("qty").textContent=st.qty;
    $("total").textContent=rp(price()*st.qty);$("qtyTxt").textContent=st.qty?"("+st.qty+" × "+rp(price())+")":"";
    $("s3t").textContent="Pilih kursi "+T.name;
    $("buy").textContent=st.qty?"Checkout "+st.qty+" kursi":"Checkout";
    $("minus").disabled=st.qty<=1;$("plus").disabled=st.qty>=6;
    $("buy").disabled=st.qty<1||!!T.soldout||st.qty>T.left;
    $("note").textContent=T.stock+" · "+(seated?(st.sel.length?"Kursi "+st.sel.join(", "):"Pilih kursi di denah"):st.qty+" × "+rp(price()));
    if($("wz3"))renderWiz();
  }
  $("seatBox").addEventListener("click",function(x){
    var t=x.target.closest("[data-sec]");if(t&&!t.disabled){st.sec=t.dataset.sec;renderSeats();renderMap();return}
    var b=x.target.closest(".seat");if(!b||b.disabled)return;
    var l=b.dataset.s,i=st.sel.indexOf(l);
    if(i>-1){st.sel.splice(i,1);b.setAttribute("aria-pressed","false")}
    else if(st.sel.length<6){st.sel.push(l);b.setAttribute("aria-pressed","true")}
    else toast("Maksimal 6 kursi per transaksi.");
    renderMap();update();
  });
  $("tiers").addEventListener("click",function(x){var b=x.target.closest(".tier");if(!b)return;var i=+b.dataset.t;if(TIERS[i].soldout){toast("Kategori "+TIERS[i].name+" sudah habis.");return}if(i!==st.tier||!st.tierSet){st.sel=[];st.sec=null}st.tier=i;st.tierSet=true;renderTiers();go(3)});
  function toast(m){var t=$("stoast");if(!t){t=document.createElement("div");t.id="stoast";t.className="stoast";t.setAttribute("role","status");document.body.appendChild(t)}t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("on")},2600)}
  $("minus").onclick=function(){if(st.qty>1){st.qty--;update()}};
  $("plus").onclick=function(){if(st.qty<6){st.qty++;update()}};

  function openModal(html){$("modal").innerHTML=html;$("ov").classList.add("open")}
  function closeModal(){$("ov").classList.remove("open")}
  $("ov").addEventListener("click",function(x){if(x.target===$("ov"))closeModal()});
  document.addEventListener("keydown",function(x){if(x.key==="Escape")closeModal()});

  /* ---------- checkout: data pemesan -> pembayaran ---------- */
  $("buy").onclick=function(){
    var e=EV[st.ev],t=TIERS[st.tier],tot=price()*st.qty;
    openModal('<h3 id="mTitle">Checkout</h3>'+
      '<dl class="sumry"><dt>Acara</dt><dd>'+esc(e.name)+' · '+esc(e.date)+'</dd><dt>Pendukung</dt><dd>'+esc(st.sup)+'</dd><dt>Kategori</dt><dd>'+esc(t.name)+'</dd><dt>Kursi</dt><dd>'+st.sel.map(function(x){return esc(seatName(x))}).join("<br>")+'</dd><dt>Harga</dt><dd>'+st.qty+' × '+rp(price())+'</dd><dt class="tt">Total</dt><dd class="tt">'+rp(tot)+'</dd></dl>'+
      '<p class="note" id="tmr">Selesaikan pesanan dalam 10:00</p>'+
      '<label for="fn">Nama lengkap (sesuai KTP)</label><input id="fn" autocomplete="name"><div class="err" id="e1"></div>'+
      '<label for="fk">No. KTP (NIK)</label><input id="fk" inputmode="numeric" maxlength="16" autocomplete="off" placeholder="16 digit"><div class="err" id="e4"></div>'+
      '<label for="fp">No. HP / WhatsApp</label><input id="fp" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx"><div class="err" id="e5"></div>'+
      '<label for="fe">Email</label><input id="fe" type="email" autocomplete="email" inputmode="email"><p class="hint">E-ticket untuk penukaran gelang dikirim ke email ini.</p><div class="err" id="e2"></div>'+
      '<label class="chk"><input type="checkbox" id="tc"><span>Data di atas benar dan saya setuju dengan syarat dan ketentuan tiket dari promotor.</span></label><div class="err" id="e3"></div>'+
      '<div class="row"><button class="ghost" id="cancel">Batal</button><button class="cta" id="pay">Bayar '+rp(tot)+'</button></div>');
    $("cancel").onclick=closeModal;
    $("fk").addEventListener("input",function(){this.value=this.value.replace(/\D/g,"").slice(0,16)});
    var left=600;clearInterval(tv);
    tv=setInterval(function(){
      var el=$("tmr");
      if(!el||!$("ov").classList.contains("open")){clearInterval(tv);return}
      left--;
      if(left<=0){clearInterval(tv);openModal('<h3 id="mTitle">Waktu habis</h3><p class="note">Pesanan dibatalkan otomatis. Pilih tiket lagi untuk mengulang.</p><div class="row"><button class="cta" id="done">Tutup</button></div>');$("done").onclick=closeModal;return}
      el.textContent="Selesaikan pesanan dalam "+Math.floor(left/60)+":"+(left%60<10?"0":"")+left%60;
    },1000);
    $("pay").onclick=function(){
      var n=$("fn").value.trim(),m=$("fe").value.trim(),k=$("fk").value.replace(/\D/g,""),ph=$("fp").value.replace(/\D/g,"").replace(/^62/,"0"),ok=true;
      ["e1","e2","e3","e4","e5"].forEach(function(id){$(id).textContent=""});
      if(n.length<3){$("e1").textContent="Isi nama sesuai KTP, minimal 3 huruf.";ok=false}
      if(!/^\d{16}$/.test(k)){$("e4").textContent="No. KTP (NIK) harus 16 digit angka.";ok=false}
      if(!/^08\d{8,11}$/.test(ph)){$("e5").textContent="Isi no. HP yang valid, contoh: 081234567890.";ok=false}
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){$("e2").textContent="Isi email yang valid, contoh: nama@email.com.";ok=false}
      if(ok&&!$("tc").checked){$("e3").textContent="Centang persetujuan untuk melanjutkan.";ok=false}
      if(!ok)return;
      var btn=$("pay");btn.disabled=true;btn.textContent="Memproses\u2026";
      /* harga, kuota, dan kursi dicek ulang di server */
      BOTB.api("POST","/api/orders",{k:t.key,q:st.qty,n:n,e:m,nik:k,ph:ph,sp:st.sup,seats:t.rows?st.sel.slice():[]}).then(function(o){
        clearInterval(tv);
        openModal('<h3 id="mTitle">Mengarahkan ke pembayaran</h3><p class="note">Pesanan '+esc(o.id)+' dibuat. Kamu akan diarahkan ke halaman pembayaran\u2026</p><div class="code">'+rp(o.p*o.q)+'</div>');
        setTimeout(function(){location.href="checkout.html?order="+encodeURIComponent(o.id)+"&key="+encodeURIComponent(o.key)},900);
      },function(err){
        btn.disabled=false;btn.textContent="Bayar "+rp(tot);
        $("e3").textContent=err.message||"Gagal membuat pesanan. Coba lagi.";
        if(err.status===409)sync();
      });
    };
    $("fn").focus();
  };
  render();
  var EVL=D.events;
  function evCard(v){
    var open=v.s==="open",tag={open:"Tiket dijual",soon:"Segera hadir",done:"Selesai"}[v.s]||"";
    var parts=String(v.n).split(":"),main=(parts[1]||parts[0]).trim(),sub=parts[1]?parts[0].trim():"";
    var price=String(v.p||""),lbl=/^mulai/i.test(price)?"Mulai dari":"Harga";price=price.replace(/^mulai( dari)?\s*/i,"");
    var top=v.img?'<div class="evtop img" role="img" aria-label="Poster '+esc(v.n)+'"><span class="evtag '+v.s+'">'+tag+'</span></div>':
      '<div class="evtop" style="background:linear-gradient(120deg,'+esc(v.g)+')"><span class="evtag '+v.s+'">'+tag+'</span>'+(sub?'<span class="bs">'+esc(sub)+'</span>':'')+'<span class="bt">'+esc(main)+'</span><span class="bd"><b>'+esc(v.b)+'</b>'+esc(v.v)+'</span></div>';
    var body='<div class="evbody"><p class="ct">'+esc(v.c)+'</p><h3 title="'+esc(v.n)+'">'+esc(v.n)+'</h3><p class="by">'+esc(v.v)+'</p><div class="pr"><small>'+lbl+'</small><b>'+esc(price)+'</b></div></div>';
    return open?'<a class="evcard" href="#tiket">'+top+body+'</a>':'<article class="evcard '+esc(v.s)+'">'+top+body+'</article>';
  }
  $("evgrid").innerHTML=EVL.map(evCard).join("");

  /* ---------- beranda: disusun dari pengaturan Layout Beranda di admin ---------- */
  var cdTimer=0,HOMEON=true;
  function renderHome(){
    var L=D.layout||{},H=L.hero||{},out="";
    HOMEON=H.on!==false;
    $("hImg").src=H.img||"img/hero.jpg";
    $("hPill").hidden=H.pill===false;$("hCta").hidden=H.cta===false;
    clearInterval(cdTimer);
    (L.sections||[]).forEach(function(s){
      if(!s.on)return;
      var h='<h2 class="evh">'+esc(s.title)+'</h2>';
      if(s.id==="countdown"){
        out+='<section class="hsec"><div class="wrap">'+h+'<p class="cdsub">'+esc(EV[0].name)+' · '+esc(EV[0].date)+' · '+esc(EV[0].venue)+'</p><div class="cd" id="cd" data-at="'+esc(s.at)+'"></div></div></section>';
      }else if(s.id==="events"){
        var list=EVL.slice(0,+s.max||EVL.length);
        out+='<section class="hsec"><div class="wrap"><div class="hhead">'+h+(EVL.length>list.length?'<a class="more" href="#event">Lihat semua event →</a>':'')+'</div><div class="evgrid">'+list.map(evCard).join("")+'</div></div></section>';
      }else if(s.id==="tiers"){
        out+='<section class="hsec"><div class="wrap">'+h+'<div class="tgrid">'+EV[0].tiers.map(function(t,i){
          return '<a class="tcard'+(t.soldout?' off':'')+'" href="#tiket" data-tier="'+i+'"><i style="background:'+esc(t.col)+'"></i><b>'+esc(t.name)+'</b><span>'+esc(t.desc)+'</span><strong>'+rp(t.p)+'</strong><em>'+esc(t.stock)+'</em></a>'}).join("")+'</div></div></section>';
      }else if(s.id==="promo"){
        out+='<section class="hsec"><div class="wrap"><div class="promo" style="background:linear-gradient(110deg,'+esc(s.c1||"#1C37E8")+','+esc(s.c2||"#D01A2C")+')"><div><h2>'+esc(s.title)+'</h2><p>'+esc(s.text)+'</p></div><a href="#tiket">'+esc(s.btn||"Beli sekarang")+'</a></div></div></section>';
      }
    });
    $("home").innerHTML=out;
    if($("cd")){tickCd();cdTimer=setInterval(tickCd,1000)}
  }
  function tickCd(){
    var el=$("cd");if(!el){clearInterval(cdTimer);return}
    var t=new Date(el.dataset.at).getTime(),left=Math.max(0,Math.floor((t-Date.now())/1000));
    if(!t){el.innerHTML='<p class="cdsub">Tanggal hitung mundur belum diatur.</p>';return}
    if(!left){el.innerHTML='<p class="cdsub">Acara sudah dimulai. Sampai jumpa di venue!</p>';clearInterval(cdTimer);return}
    var u=[[Math.floor(left/86400),"Hari"],[Math.floor(left%86400/3600),"Jam"],[Math.floor(left%3600/60),"Menit"],[left%60,"Detik"]];
    el.innerHTML=u.map(function(x){return '<div><b>'+(x[0]<10?"0":"")+x[0]+'</b><span>'+x[1]+'</span></div>'}).join("");
  }
  $("home").addEventListener("click",function(x){var a=x.target.closest("[data-tier]");if(a){if(!TIERS[+a.dataset.tier].soldout){st.tier=+a.dataset.tier;st.tierSet=true;st.step=st.sup?3:1}st.sel=[];st.sec=null;renderTiers();go(st.step,true)}});
  renderHome();
  var TNC=D.tnc;
  function renderTnc(l){
    $("tncList").innerHTML=TNC[l].map(function(t){return "<li>"+t.replace(/\n/g,"<br>")+"</li>"}).join("");
    $("tncId").setAttribute("aria-pressed",l==="id");$("tncEn").setAttribute("aria-pressed",l==="en");
  }
  $("tncId").onclick=function(){renderTnc("id")};$("tncEn").onclick=function(){renderTnc("en")};
  renderTnc("id");
  var TK=$("tiket"),IN=$("info"),HR=document.querySelector(".hero"),EL=$("event");
  function applySite(){
    var x=D.site,tm=x.teams||[];
    document.title=x.title;
    $("hPre").textContent=x.pre;$("hTr").textContent=x.tribute;$("hPill").textContent=x.pill;$("hCta").textContent=x.cta;
    $("hVs").innerHTML=tm.map(function(t,i){return '<b class="c'+(i%3+1)+'"></b>'}).join("<span>vs</span>");
    [].forEach.call($("hVs").querySelectorAll("b"),function(b,i){b.textContent=tm[i]});
  }
  applySite();
  /* perbarui kuota & kursi dari server secara berkala */
  function sync(){
    return BOTB.refresh().then(function(d){
      if(venueSig(d.venue)!==VSIG&&!$("ov").classList.contains("open")){location.reload();return}
      D=d;applyData();TIERS=EV[st.ev].tiers||DEF;
      st.sel=st.sel.filter(function(l){return !taken(l)});
      renderTiers();renderSeats();renderMap();update();
      if(!$("ov").classList.contains("open")){EVL=D.events;$("evgrid").innerHTML=EVL.map(evCard).join("");renderHome();applySite();TNC=D.tnc;renderTnc($("tncEn").getAttribute("aria-pressed")==="true"?"en":"id")}
    }).catch(function(){});
  }
  setInterval(function(){if(!document.hidden)sync()},30000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)sync()});
  function route(){
    var h=location.hash.slice(1);
    if(h.indexOf("admin")===0){location.replace("admin/");return}
    var home=!(h==="tiket"||h==="info"||h==="event");
    HR.hidden=!home||!HOMEON;$("home").hidden=!home;
    EL.hidden=h!=="event";TK.hidden=h!=="tiket";IN.hidden=h!=="info";
    window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",route);route();
}).catch(function(e){
  console.error(e);
  var b=document.createElement("div");
  b.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;z-index:99;padding:14px 16px;border-radius:12px;background:#D7262E;color:#fff;font:600 15px system-ui";
  b.textContent="Gagal memuat data dari server. Muat ulang halaman ini sebentar lagi.";
  document.body.appendChild(b);
});
