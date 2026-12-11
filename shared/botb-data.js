/* Data bersama situs & panel admin Battle of the Bands.
   Sumber data: server (SQLite) lewat API. File ini hanya klien API dengan cache di memori.
   - BOTB.ready(cb, {admin:true})  ambil data dulu, lalu jalankan cb
   - BOTB.load()                   salinan data terakhir (sinkron)
   - BOTB.save(d)                  kirim perubahan ke server (Promise true/false), lalu event "botb:sync" */
(function(){
  var CONFIG=["venues","site","event","tiers","events","tnc","layout"];
  var cache=null,snap=null,admin=false,queue=Promise.resolve();
  function clone(o){return JSON.parse(JSON.stringify(o))}
  function api(method,url,body){
    return fetch(url,{method:method,credentials:"same-origin",headers:body!==undefined?{"Content-Type":"application/json"}:{},body:body!==undefined?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.message||("HTTP "+r.status));e.status=r.status;throw e}return j})});
  }
  function emit(name,detail){window.dispatchEvent(new CustomEvent(name,{detail:detail}))}
  function fetchAll(){
    return api("GET",admin?"/api/admin/data":"/api/public").then(function(d){
      if(!d.orders)d.orders=[];
      cache=d;snap=clone(d);return d;
    });
  }
  function ready(cb,opt){
    admin=!!(opt&&opt.admin);
    return fetchAll().then(function(){if(cb)cb(clone(cache));return clone(cache)});
  }
  function refresh(){return fetchAll().then(function(d){emit("botb:sync",{source:"refresh"});return clone(d)})}
  function load(){return clone(cache)}
  /* bandingkan dengan data terakhir dari server, kirim hanya yang berubah */
  function push(d){
    var ops=[],base=snap||{orders:[]};
    CONFIG.forEach(function(k){if(JSON.stringify(d[k])!==JSON.stringify(base[k]))ops.push(["PUT","/api/admin/config/"+k,{value:d[k]}])});
    var now={},old={};
    (d.orders||[]).forEach(function(o){now[o.id]=o});
    (base.orders||[]).forEach(function(o){old[o.id]=o});
    if((d.orders||[]).length===0&&(base.orders||[]).length>0)ops.push(["DELETE","/api/admin/orders"]);
    else{
      Object.keys(old).forEach(function(id){if(!now[id])ops.push(["DELETE","/api/admin/orders/"+encodeURIComponent(id)])});
      Object.keys(now).forEach(function(id){
        var o=now[id],b=old[id];
        if(!b)ops.push(["POST","/api/admin/orders",o]);
        else if(b.s!==o.s)ops.push(["PATCH","/api/admin/orders/"+encodeURIComponent(id),{s:o.s}]);
      });
    }
    return ops;
  }
  function save(d){
    var want=clone(d);
    cache=clone(d);
    queue=queue.catch(function(){}).then(function(){
      var ops=push(want),errs=[];
      return ops.reduce(function(p,op){return p.then(function(){return api(op[0],op[1],op[2]).catch(function(e){errs.push(e.message);if(e.status===401)throw e})})},Promise.resolve())
        .then(function(){return fetchAll()})
        .then(function(){
          emit("botb:sync",{source:"save"});
          if(errs.length){emit("botb:error",{message:errs.join(" ")});return false}
          return true;
        },function(e){
          if(e.status===401)emit("botb:auth",{});
          return fetchAll().catch(function(){}).then(function(){emit("botb:sync",{source:"save"});emit("botb:error",{message:e.message});return false});
        });
    });
    return queue;
  }
  function reset(){return api("POST","/api/admin/reset",{}).then(fetchAll)}
  function importAll(data){return api("POST","/api/admin/import",{data:data}).then(fetchAll)}
  window.BOTB={api:api,ready:ready,refresh:refresh,load:load,save:save,reset:reset,importAll:importAll,clone:clone};
})();
