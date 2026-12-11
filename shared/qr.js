/* Pembuat QR Code kecil tanpa dependensi (mode byte, koreksi galat M, versi 1-4: maks. 62 karakter).
   Dipakai di browser (window.QR) dan di server (require). Algoritma mengikuti ISO/IEC 18004. */
(function (root) {
  "use strict";
  // versi: [total codeword, ec per blok, jumlah blok] untuk level M
  var VER = { 1: [26, 10, 1], 2: [44, 16, 1], 3: [70, 26, 1], 4: [100, 18, 2] };
  var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26] };

  function gmul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function rsDivisor(deg) {
    var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
    var root = 1;
    for (i = 0; i < deg; i++) {
      for (var j = 0; j < r.length; j++) { r[j] = gmul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gmul(root, 2);
    }
    return r;
  }
  function rsRemainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gmul(c, f); }); });
    return r;
  }
  function utf8(s) { var out = [], e = unescape(encodeURIComponent(String(s))); for (var i = 0; i < e.length; i++) out.push(e.charCodeAt(i)); return out; }

  function encode(text) {
    var bytes = utf8(text), v;
    for (v = 1; v <= 4; v++) { var V0 = VER[v], dcw0 = V0[0] - V0[1] * V0[2]; if (4 + 8 + bytes.length * 8 <= dcw0 * 8) break; }
    if (v > 4) throw new Error("Teks QR terlalu panjang");
    var V = VER[v], total = V[0], ecLen = V[1], nb = V[2], dcw = total - ecLen * nb, size = 17 + 4 * v;
    // aliran bit
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    var cap = dcw * 8; put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; data.push(b); }
    // blok + koreksi galat, lalu disisipkan
    var div = rsDivisor(ecLen), per = dcw / nb, blocks = [], ecs = [];
    for (i = 0; i < nb; i++) { var blk = data.slice(i * per, (i + 1) * per); blocks.push(blk); ecs.push(rsRemainder(blk, div)); }
    var cw = [];
    for (i = 0; i < per; i++) blocks.forEach(function (bl) { cw.push(bl[i]); });
    for (i = 0; i < ecLen; i++) ecs.forEach(function (e) { cw.push(e[i]); });

    // matriks
    var M = [], F = [];
    for (i = 0; i < size; i++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    function fn(x, y, d) { M[y][x] = d; F[y][x] = true; }
    for (i = 0; i < size; i++) { fn(6, i, i % 2 === 0); fn(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) fn(x, y, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var al = ALIGN[v], last = al.length - 1;
    for (i = 0; i < al.length; i++) for (var j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) fn(al[i] + dx2, al[j] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    function format(mask) {
      var d = (0 << 3) | mask, rem = d; // level M = 00
      for (var t = 0; t < 10; t++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var fb = ((d << 10) | rem) ^ 0x5412, g = function (n) { return ((fb >>> n) & 1) === 1; };
      for (var q = 0; q <= 5; q++) fn(8, q, g(q));
      fn(8, 7, g(6)); fn(8, 8, g(7)); fn(7, 8, g(8));
      for (q = 9; q < 15; q++) fn(14 - q, 8, g(q));
      for (q = 0; q < 8; q++) fn(size - 1 - q, 8, g(q));
      for (q = 8; q < 15; q++) fn(8, size - 15 + q, g(q));
      fn(8, size - 8, true);
    }
    format(0);
    // penempatan data zig-zag
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var jj = 0; jj < 2; jj++) {
        var x = right - jj, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && bi < cw.length * 8) { M[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
      }
    }
    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
      function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; }
    ];
    function applyMask(m) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; }
    function penalty() {
      var p = 0, dark = 0, x, y;
      for (y = 0; y < size; y++) for (var dir = 0; dir < 2; dir++) {
        var run = 1;
        for (x = 1; x <= size; x++) {
          var same = x < size && (dir ? M[x][y] === M[x - 1][y] : M[y][x] === M[y][x - 1]);
          if (same) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; }
        }
      }
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (M[y][x]) dark++;
      return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    }
    var best = 0, bp = Infinity;
    for (var m = 0; m < 8; m++) { applyMask(m); format(m); var pp = penalty(); if (pp < bp) { bp = pp; best = m; } applyMask(m); }
    applyMask(best); format(best);
    return M;
  }
  /* SVG (browser) */
  function svg(text, opt) {
    opt = opt || {}; var M = encode(text), n = M.length, q = 4, d = "";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += "M" + (x + q) + " " + (y + q) + "h1v1h-1z";
    return '<svg viewBox="0 0 ' + (n + 2 * q) + " " + (n + 2 * q) + '" shape-rendering="crispEdges" role="img" aria-label="' + (opt.label || "Kode QR") + '"' + (opt.cls ? ' class="' + opt.cls + '"' : "") + '><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + (opt.color || "#000") + '"/></svg>';
  }
  /* tabel HTML (untuk email: tampil tanpa gambar eksternal) */
  function table(text, px) {
    var M = encode(text), n = M.length, q = 4, s = px || 5, h = '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:#fff;margin:0 auto">';
    for (var y = -q; y < n + q; y++) {
      h += "<tr>";
      for (var x = -q; x < n + q; x++) { var on = y >= 0 && y < n && x >= 0 && x < n && M[y][x]; h += '<td style="width:' + s + "px;height:" + s + "px;padding:0;background:" + (on ? "#000" : "#fff") + '"></td>'; }
      h += "</tr>";
    }
    return h + "</table>";
  }
  var api = { encode: encode, svg: svg, table: table };
  if (typeof module === "object" && module.exports) module.exports = api; else root.QR = api;
})(this);
