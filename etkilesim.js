// Etkilesimli bolumler: Bursa su haritasi ve Selcuk uc boyutlu modeli. Veri web_etk.py ile uretilir, bolume yaklasinca yuklenir.
(() => {
  const $ = (q, k = document) => k.querySelector(q), $$ = (q, k = document) => [...k.querySelectorAll(q)];
  const sinir = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), karis = (a, b, t) => a + (b - a) * t, yumus = t => t * t * (3 - 2 * t);
  const sakin = matchMedia("(prefers-reduced-motion:reduce)").matches, tr = (x, n = 0) => x.toLocaleString("tr-TR", { minimumFractionDigits: n, maximumFractionDigits: n });
  const veri = (e, ad, u = "veri") => window[ad] ? Promise.resolve(window[ad]) : window.VERI_AC ? VERI_AC(ad) : new Promise((r, j) => { const s = document.createElement("script"); s.src = e.dataset[u]; s.onload = () => r(window[ad]); s.onerror = j; document.head.append(s); });
  const yaklas = (e, f) => new IntersectionObserver((l, g) => { if (l[0].isIntersecting) { g.disconnect(); f(); } }, { rootMargin: "200% 0px" }).observe(e);
  const hazirla = i => { i.loading = "eager"; return i.decode(); };

  /* ---------- Bursa: dereler yukselince ---------- */
  const su = $(".su");
  if (su) yaklas(su, async () => {
    const [B] = await Promise.all([veri(su, "BURSA"), ...$$(".su-h img", su).map(hazirla)]);
    const tuval = $("canvas", su), c = tuval.getContext("2d"), [zemin, bina, arka] = $$(".su-h img", su), sec = $("select", su), kay = $("input", su), out = $("output", su), sonuc = $(".su-s", su);
    const EN = B.en, BOY = B.boy, MAH = B.mah, kucuk = innerWidth <= 800;
    // yukseklik rasteri: 1 birim 4 cm, 255 = 10 m'den yuksek; ara degerler komsu dort hucreden bulunur
    const r = await new Promise(o => { const i = new Image(); i.onload = () => o(i); i.src = "data:image/png;base64," + B.hand; }), rw = r.width, rh = r.height;
    const HZ = (() => { const s = Object.assign(document.createElement("canvas"), { width: rw, height: rh }).getContext("2d"); s.drawImage(r, 0, 0); const h = s.getImageData(0, 0, rw, rh).data; return Uint8Array.from({ length: rw * rh }, (_, i) => h[i * 4]); })();
    const yukseklik = (x, y) => { const u = sinir(x / EN * rw - .5, 0, rw - 1.001), v = sinir(y / BOY * rh - .5, 0, rh - 1.001), i = u | 0, j = v | 0, n = j * rw + i; return karis(karis(HZ[n], HZ[n + 1], u - i), karis(HZ[n + rw], HZ[n + rw + 1], u - i), v - j); };
    const renk = Uint32Array.from({ length: 251 }, (_, d) => { const t = Math.min(1, d / 110); return (Math.round(karis(.66, .9, t) * 255) << 24 | Math.round(karis(232, 176, t)) << 16 | Math.round(karis(184, 104, t)) << 8 | Math.round(karis(108, 28, t))) >>> 0; });
    // su yuzeyi yalniz ekranda gorunen yer icin, ekran cozunurlugunde hesaplanir: yaklasinca da keskin kalir
    const sc = document.createElement("canvas"), s = sc.getContext("2d");
    const suCiz = kaba => {
      const w = Math.ceil(W / kaba), h = Math.ceil(H / kaba), L = seviye * 25; if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
      const kare = s.createImageData(w, h), px = new Uint32Array(kare.data.buffer), X = new Int32Array(w), F = new Float32Array(w);
      for (let i = 0; i < w; i++) { const u = sinir((((i + .5) * kaba - W / 2) / g.k + g.x) / EN * rw - .5, 0, rw - 1.001); X[i] = u; F[i] = u - X[i]; }
      for (let j = 0, n = 0; j < h; j++) { const v = sinir((((j + .5) * kaba - H / 2) / g.k + g.y) / BOY * rh - .5, 0, rh - 1.001), a = Math.floor(v), t = v - a, p = a * rw; for (let i = 0; i < w; i++, n++) { const q = p + X[i], f = F[i], z0 = HZ[q] + (HZ[q + 1] - HZ[q]) * f, z1 = HZ[q + rw] + (HZ[q + rw + 1] - HZ[q + rw]) * f, d = L - z0 - (z1 - z0) * t; if (d >= 0) px[n] = renk[d | 0]; } }
      s.putImageData(kare, 0, 0);
    };
    // yakin gorunum: bina, yol ve dereler cizgi olarak cizilir; veri ilk ekrandan sonra arka planda gelir
    let ag = null;
    const coz = m => {
      const u = Uint8Array.from(atob(m), x => x.charCodeAt(0)), l = []; let p = 0, ox = 0, oy = 0;
      const v = () => { let s = 0, k = 0, b; do { b = u[p++]; s |= (b & 127) << k; k += 7; } while (b > 127); return s; }, z = () => { const n = v(); return n & 1 ? -(n + 1 >> 1) : n >> 1; };
      while (p < u.length) { const e = { t: v(), q: new Float32Array(v() * 2), x0: 1e9, y0: 1e9, x1: 0, y1: 0 }; let x = ox, y = oy; for (let i = 0; i < e.q.length; i += 2) { x += z(); y += z(); if (!i) { ox = x; oy = y; } const a = e.q[i] = x / 20, b = e.q[i + 1] = y / 20; e.x0 = Math.min(e.x0, a); e.x1 = Math.max(e.x1, a); e.y0 = Math.min(e.y0, b); e.y1 = Math.max(e.y1, b); } l.push(e); }
      return l;
    };
    veri(su, "BURSA_AG", "ag").then(A => { const bina = coz(A.bina), yol = coz(A.yol); for (const b of bina) b.z = yukseklik((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); ag = { bina, yol }; iste(); }).catch(() => {});
    const YOL = [[.6, "#5E666D"], [1, "#7C858C"], [1.6, "#929BA2"], [2.2, "#A7B0B6"]];
    const agCiz = (l, sec, kapat) => { const x0 = g.x - W / 2 / g.k, x1 = g.x + W / 2 / g.k, y0 = g.y - H / 2 / g.k, y1 = g.y + H / 2 / g.k; c.beginPath(); for (const e of l) if (e.x1 > x0 && e.x0 < x1 && e.y1 > y0 && e.y0 < y1 && sec(e)) { const q = e.q; c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); if (kapat) c.closePath(); } };
    const ara = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }), a = ara.getContext("2d");
    const yollar = MAH.map(m => { const p = new Path2D(); for (const q of m[9]) { for (let i = 0; i < q.length; i += 2) i ? p.lineTo(q[i], q[i + 1]) : p.moveTo(q[i], q[i + 1]); p.closePath(); } return p; });
    const vurus = document.createElement("canvas").getContext("2d");
    const surukle = new Map(); let W, H, O, seviye = 0, secili = -1, ustu = -1, g = null, hedef = null, is = 0;
    const genel = () => { const k = Math.max(W / EN, H / BOY) * (kucuk ? 1.18 : 1), px = W / 2 / k, py = H / 2 / k; return { x: sinir(1700, px, EN - px), y: sinir(kucuk ? 960 : 1010, py, BOY - py), k }; };
    const odak = i => {
      if (i < 0) return genel();
      let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (const q of MAH[i][9]) for (let j = 0; j < q.length; j += 2) { x0 = Math.min(x0, q[j]); x1 = Math.max(x1, q[j]); y0 = Math.min(y0, q[j + 1]); y1 = Math.max(y1, q[j + 1]); }
      const t = genel().k, k = sinir(Math.min(W / (x1 - x0), H / (y1 - y0)) * .62, t, t * 5.5); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k };
    };
    const yazi = (t, x, y, b, kalin = 650) => { c.font = `${kalin} ${b}px Archivo, sans-serif`; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = b * .28; c.strokeStyle = "#0B0D0F"; c.strokeText(t, x, y); c.fillStyle = "#fff"; c.fillText(t, x, y); };
    const ciz = () => {
      is = 0;
      if (hedef) { const f = sakin ? 1 : .13; for (const k of "xy") g[k] = karis(g[k], hedef[k], f); g.k = Math.exp(karis(Math.log(g.k), Math.log(hedef.k), f)); if (Math.abs(g.k / hedef.k - 1) < .002 && Math.abs(g.x - hedef.x) < .5 && Math.abs(g.y - hedef.y) < .5) { g = hedef; hedef = null; } else iste(); }
      const kaba = hedef || surukle.size ? 2 : 1, f = ag ? sinir((g.k * O * EN / zemin.naturalWidth - .9) / .4) : 0, L = seviye * 25; suCiz(kaba);
      const m = [O * g.k, 0, 0, O * g.k, O * (W / 2 - g.x * g.k), O * (H / 2 - g.y * g.k)], ekran = [O * kaba, 0, 0, O * kaba, 0, 0];
      c.setTransform(...m); if (f < 1) c.drawImage(zemin, 0, 0, EN, BOY);
      if (f) {
        c.globalAlpha = f; c.drawImage(arka, 0, 0, EN, BOY); c.lineCap = c.lineJoin = "round";
        for (let t = 0; t < 4; t++) { agCiz(ag.yol, e => e.t === t); c.lineWidth = Math.max(YOL[t][0], .9 / g.k); c.strokeStyle = YOL[t][1]; c.stroke(); }
        c.strokeStyle = "#6F93AD"; for (let t = 4; t < 13; t++) { agCiz(ag.yol, e => e.t === t); c.lineWidth = Math.max(.35 + (t - 4) * .3, .8 / g.k); c.stroke(); } c.globalAlpha = 1;
      }
      c.setTransform(...ekran); c.drawImage(sc, 0, 0);
      if (f < 1) { a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = "source-over"; a.clearRect(0, 0, ara.width, ara.height); a.setTransform(...m); a.drawImage(bina, 0, 0, EN, BOY); a.globalCompositeOperation = "destination-in"; a.setTransform(...ekran); a.drawImage(sc, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - f; c.drawImage(ara, 0, 0); c.globalAlpha = 1; }
      c.setTransform(...m);
      if (f) { c.globalAlpha = f; agCiz(ag.bina, b => b.z > L, true); c.fillStyle = "#B4BABF"; c.fill(); agCiz(ag.bina, b => b.z <= L, true); c.fillStyle = "#FF7A3D"; c.fill(); if (g.k > 2.6) { c.strokeStyle = "#0D0F11"; c.lineWidth = .7 / g.k; c.stroke(); } c.globalAlpha = 1; }
      if (secili >= 0) { const p = new Path2D(); p.rect(-EN, -BOY, EN * 3, BOY * 3); p.addPath(yollar[secili]); c.fillStyle = "rgba(8,10,12,.42)"; c.fill(p, "evenodd"); c.strokeStyle = "#fff"; c.lineWidth = 2.5 / g.k; c.stroke(yollar[secili]); }
      if (ustu >= 0 && ustu !== secili) { c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.5 / g.k; c.stroke(yollar[ustu]); }
      c.setTransform(O, 0, 0, O, 0, 0);
      const E = (x, y) => [(x - g.x) * g.k + W / 2, (y - g.y) * g.k + H / 2], b = sinir(W * .017, 13, 24);
      if (secili < 0) for (const [t, x, y] of [["Nilüfer", 800, 1180], ["Osmangazi", 1690, 1385], ["Yıldırım", 2470, 1400], ["Nilüfer Çayı", 640, 345]]) { const q = E(x, y), f = t === "Nilüfer Çayı" ? b * .82 : b, y2 = t.length * f * .32 + 6; yazi(t, sinir(q[0], y2, W - y2), q[1], f); }
      if (ustu >= 0 && ustu !== secili) { const o = odak(ustu); yazi(MAH[ustu][0], ...E(o.x, o.y), b * .8); }
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const oku = d => { const i = sinir(seviye / .5, 0, d.length - 1), j = Math.min(d.length - 2, Math.floor(i)); return karis(d[j], d[j + 1], i - j); };
    const yuv = x => { const k = x >= 10000 ? 1000 : x >= 1000 ? 100 : 10; return Math.round(x / k) * k; };
    const yaz = () => {
      const m = MAH[secili], n = oku(m ? m[8] : B.kisi), T = m ? m[2] : B.nufus;
      out.textContent = tr(seviye, 1) + " m"; kay.value = seviye; kay.setAttribute("aria-valuetext", tr(seviye, 1) + " metre");
      const d = [["Bu seviyeden alçakta yaşayan, yaklaşık", tr(yuv(n)) + " kişi"], [m ? "Mahalle nüfusuna oranı" : "Üç ilçe nüfusuna oranı", "%" + tr(n / T * 100, 1)]];
      if (m) d.push(["Mahalle nüfusu, 2025", tr(m[2])], ["Taşkın analizinde yüksek tehlikeli alanda yaşayan", m[3] ? `${tr(yuv(m[4]))}–${tr(yuv(m[5]))} kişi` : "yok"], ...(m[7] == null ? [] : [["Açık alana ortanca yürüme mesafesi", tr(Math.round(m[7] / 10) * 10) + " m"]]));
      else d.push(["Haritada kaplanan alan", tr(oku(B.alan)) + " km²"], ["Üç ilçenin nüfusu, 2025", tr(T)]);
      sonuc.innerHTML = d.map(([x, v], i) => `<div class="${i < 1 ? "ana" : ""}"><dt>${x}</dt><dd>${v}</dd></div>`).join("");
    };
    const seviyeYap = v => { seviye = v; yaz(); iste(); };
    const secim = i => { secili = i; sec.value = i < 0 ? "" : i; hedef = odak(i); su.classList.toggle("secili", i >= 0); yaz(); iste(); };
    sec.innerHTML = '<option value="">Üç ilçenin tamamı</option>' + ["Nilüfer", "Osmangazi", "Yıldırım"].map(x => `<optgroup label="${x}">` + MAH.map((m, i) => [m, i]).filter(([m]) => m[1] === x).sort(([p], [q]) => p[0].localeCompare(q[0], "tr")).map(([m, i]) => `<option value="${i}">${m[0]}</option>`).join("") + "</optgroup>").join("");
    let elle = false;
    kay.oninput = () => { elle = true; seviyeYap(+kay.value); }; sec.onchange = () => secim(sec.value === "" ? -1 : +sec.value); $(".su-geri", su).onclick = () => secim(-1);
    const bul = e => { const q = tuval.getBoundingClientRect(), x = (e.clientX - q.left - W / 2) / g.k + g.x, y = (e.clientY - q.top - H / 2) / g.k + g.y; return yollar.findIndex(p => vurus.isPointInPath(p, x, y)); };
    // yaklasma ve kaydirma: imlecin altindaki yer sabit kalir; harita kenarindan disari cikilmaz
    const EN_YAKIN = 14, icinde = t => { const px = W / 2 / t.k, py = H / 2 / t.k; return { k: t.k, x: sinir(t.x, px, EN - px), y: sinir(t.y, py, BOY - py) }; };
    const yakinlas = (f, e) => { const t = hedef || g, k = sinir(t.k * f, genel().k, EN_YAKIN), q = tuval.getBoundingClientRect(), sx = e ? e.clientX - q.left - W / 2 : 0, sy = e ? e.clientY - q.top - H / 2 : 0; hedef = icinde({ k, x: t.x + sx / t.k - sx / k, y: t.y + sy / t.k - sy / k }); iste(); };
    let etkin = false, tasindi = 0;
    $$("[data-y]", su).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1.8 : 1 / 1.8));
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(-sinir(e.deltaY, -160, 160) * .0026), e); }, { passive: false });
    tuval.onpointerdown = e => { etkin = true; if (!surukle.size) tasindi = 0; tuval.setPointerCapture(e.pointerId); surukle.set(e.pointerId, e); };
    tuval.onpointerup = tuval.onpointercancel = e => { surukle.delete(e.pointerId); iste(); };
    tuval.onpointermove = e => {
      const o = surukle.get(e.pointerId);
      if (!o) { if (e.pointerType !== "mouse") return; const i = bul(e); if (i !== ustu) { ustu = i; tuval.style.cursor = i < 0 ? "" : "pointer"; iste(); } return; }
      const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY, n = surukle.size; tasindi += Math.hypot(dx, dy); if (tasindi < 5) return;
      let k = g.k; if (n > 1) { const d = [...surukle].find(([i]) => i !== e.pointerId)[1]; k = sinir(k * Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) / Math.max(1, Math.hypot(o.clientX - d.clientX, o.clientY - d.clientY)), genel().k, EN_YAKIN); }
      hedef = null; g = icinde({ k, x: g.x - dx / n / k, y: g.y - dy / n / k }); ustu = -1; surukle.set(e.pointerId, e); iste();
    };
    tuval.onpointerleave = () => { etkin = false; ustu = -1; iste(); }; tuval.onclick = e => { if (tasindi >= 5) return; const i = bul(e); secim(i === secili ? -1 : i); };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; if (!W) return; O = Math.min(devicePixelRatio || 1, 2); ara.width = tuval.width = W * O; ara.height = tuval.height = H * O; g = odak(secili); hedef = null; iste(); };
    olc(); new ResizeObserver(olc).observe(tuval); yaz(); su.classList.add("hazir");
    // bolum ilk gorundugunde su kendiliginden 3 metreye yukselir
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin) return seviyeYap(3); const t0 = performance.now(), adim = t => { if (elle) return; const u = sinir((t - t0 - 350) / 3200); seviyeYap(Math.round(yumus(u) * 30) / 10); if (u < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });

  /* ---------- Selcuk: plandan modele ---------- */
  const uc = $(".uc");
  if (uc) yaklas(uc, async () => {
    const tuval = $("canvas", uc), gl = tuval.getContext("webgl2", { antialias: true, alpha: false }); if (!gl) return uc.classList.add("yok");
    const ZEMIN = [1, 3, 5].map(i => parseInt(uc.dataset.zemin.slice(i, i + 2), 16) / 255), doku = $(".uc-d", uc), [S] = await Promise.all([veri(uc, "SELCUK"), hazirla(doku)]);
    const ham = Uint8Array.from(atob(S.z), x => x.charCodeAt(0)), kot = new Uint16Array(ham.buffer), nx = S.nx, ny = S.ny, ad = S.ad, mx = S.en / 2, my = S.boy / 2;
    // kose: konum 3, yuzey yonu 3, plan uzerindeki yer 2, (tur, yukselecek boy, kat, sira). x dogu, y kuzey, z yukari, metre
    const V = [], I = []; let n = 0;
    const kose = (x, y, z, a, b, c, tur, boy = 0, kat = 0) => { V.push(x - mx, my - y, z, a, b, c, x / S.en, y / S.boy, tur, boy, kat, y / S.boy); return n++; };
    const yerKot = (x, y) => { const i = sinir((x + mx + S.d) / ad, 0, nx - 1.001), j = sinir((my - y + S.d) / ad, 0, ny - 1.001), a = Math.floor(i), b = Math.floor(j), k = (u, v) => kot[v * nx + u] / 100; return karis(karis(k(a, b), k(a + 1, b), i - a), karis(k(a, b + 1), k(a + 1, b + 1), i - a), j - b); };
    const Z = (i, j) => kot[sinir(j, 0, ny - 1) * nx + sinir(i, 0, nx - 1)] / 100;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = (Z(i - 1, j) - Z(i + 1, j)) / (2 * ad), b = (Z(i, j + 1) - Z(i, j - 1)) / (2 * ad), l = Math.hypot(a, b, 1); kose(i * ad - S.d, j * ad - S.d, Z(i, j), a / l, b / l, 1 / l, 0); }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const p = j * nx + i; I.push(p, p + nx, p + 1, p + 1, p + nx, p + nx + 1); }
    const etek = (l, a, b) => { for (let k = 0; k < l.length - 1; k++) { const [i, j] = l[k], [u, v] = l[k + 1], q = [[i, j, Z(i, j)], [u, v, Z(u, v)], [u, v, -14], [i, j, -14]].map(([x, y, z]) => kose(x * ad - S.d, y * ad - S.d, z, a, b, 0, 3)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } };
    const X = [...Array(nx).keys()], Y = [...Array(ny).keys()];
    etek(X.map(i => [i, 0]), 0, 1); etek(X.map(i => [i, ny - 1]), 0, -1); etek(Y.map(j => [0, j]), -1, 0); etek(Y.map(j => [nx - 1, j]), 1, 0);
    const arazi = I.length;
    S.bina.forEach((b, s) => {
      const [kat, z0, z1] = b, h = kat * 3 + .5, q = b.slice(3).map(v => v / 10), m = q.length / 2, t = (z0 + z1) / 2, dip = Math.min(z0 - .6, t);
      for (let i = 0; i < m; i++) { const k = (i + 1) % m, [x, y, u, v] = [q[2 * i], q[2 * i + 1], q[2 * k], q[2 * k + 1]], l = Math.hypot(u - x, v - y) || 1, a = (v - y) / l, c = (u - x) / l;
        const p = [kose(x, y, dip, a, c, 0, 1, 0, kat), kose(u, v, dip, a, c, 0, 1, 0, kat), kose(u, v, t, a, c, 0, 1, h, kat), kose(x, y, t, a, c, 0, 1, h, kat)]; I.push(p[0], p[1], p[2], p[0], p[2], p[3]); }
      const ilk = n; for (let i = 0; i < m; i++) kose(q[2 * i], q[2 * i + 1], t, 0, 0, 1, 1, h, kat); for (const k of S.ucgen[s]) I.push(ilk + k);
    });
    const F = (1 + Math.sqrt(5)) / 2, T20 = [[-1, F, 0], [1, F, 0], [-1, -F, 0], [1, -F, 0], [0, -1, F], [0, 1, F], [0, -1, -F], [0, 1, -F], [F, 0, -1], [F, 0, 1], [-F, 0, -1], [-F, 0, 1]].map(p => p.map(v => v / Math.hypot(1, F)));
    const Y20 = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
    for (let i = 0; i < S.agacz.length; i++) { const r = 1.7 + (i * 37 % 10) * .11, ilk = n; for (const [a, b, c] of T20) kose(S.agac[2 * i] / 10 + a * r, S.agac[2 * i + 1] / 10 - b * r, S.agacz[i] / 10, a, b, c, 2, r * 1.5 + c * r * 1.25); for (const k of Y20) I.push(ilk + k); }

    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, k] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, "#version 300 es\nprecision highp float;" + k); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } ["k", "n", "u", "b"].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i).name; o[a] = gl.getUniformLocation(p, a); } return [p, o]; };
    const ORTAK = "layout(location=0) in vec3 k;layout(location=1) in vec3 n;layout(location=2) in vec2 u;layout(location=3) in vec4 b;uniform float g;float buyu(){return b.x<.5||b.x>2.5?1.:smoothstep(0.,1.,clamp(g*1.7-b.w*.7,0.,1.));}vec3 yer(){return vec3(k.xy,k.z+b.y*buyu());}";
    const [p1, u1] = prog(ORTAK + "uniform mat4 G;void main(){gl_Position=G*vec4(yer(),1.);}", "void main(){}");
    const [p2, u2] = prog(ORTAK + "uniform mat4 K,G;out vec3 N;out vec2 U;out vec3 P;flat out vec4 B;out vec4 L;void main(){vec3 p=yer();N=n;U=u;P=p;B=b;L=G*vec4(p+n*.9,1.);gl_Position=K*vec4(p,1.);}",
      `uniform vec3 gunes;uniform float g,renkli,guc;uniform sampler2D plan;uniform highp sampler2DShadow golge;in vec3 N;in vec2 U;in vec3 P;flat in vec4 B;in vec4 L;out vec4 o;
      vec3 kat(float k){return k<1.5?vec3(.8):k<2.5?vec3(.953,.851,.643):k<3.5?vec3(.914,.631,.357):k<4.5?vec3(.788,.357,.227):vec3(.494,.141,.2);}
      void main(){vec3 c;float yazi=0.;
      if(B.x<.5){bool ic=all(greaterThan(U,vec2(0.)))&&all(lessThan(U,vec2(1.)));c=ic?mix(texture(plan,U).rgb,texture(plan,U).rgb*vec3(.88,.87,.84),g):vec3(mix(1.,.8,g));yazi=1.-g;}
      else if(B.x<1.5)c=mix(N.z>.5?vec3(1.,.985,.95):vec3(.97,.94,.9),kat(B.z),renkli);else if(B.x<2.5)c=vec3(.52,.62,.42);else c=vec3(.62,.61,.58);
      vec3 q=L.xyz/L.w*.5+.5;float s=0.;vec2 a=1./vec2(textureSize(golge,0));for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(golge,vec3(q.xy+vec2(i,j)*a,q.z-.0009));s/=9.;
      vec3 M=normalize(N);float d=max(dot(M,gunes),0.)*s;vec3 isik=mix(vec3(.4,.42,.47),vec3(.5,.53,.58),M.z*.5+.5)+vec3(1.,.95,.86)*d*guc;
      o=vec4(mix(c*isik,c,yazi),1.);}`);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24], [4, 32]].forEach(([b, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, b, gl.FLOAT, false, 48, o); });
    const adet = I.length; V.length = I.length = 0;
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, doku); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const GB = Math.min(innerWidth <= 800 ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), gt = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, GB, GB); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, gt, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST);

    const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
    const birim = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, dik = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const bak = (e, z, y) => { const x = birim(dik(y, z)), u = dik(z, x); return [x[0], u[0], z[0], 0, x[1], u[1], z[1], 0, x[2], u[2], z[2], 0, -ic(x, e), -ic(u, e), -ic(z, e), 1]; };
    // kamera: aci kuzeyden saat yonunde bakilan yer, egim ufuktan yukseklik; plan 0 iken tepeden ve kuzey yukari
    const kam = { aci: 70, egim: 34, uz: 1, x: 0, y: 0 }, BAS = { ...kam }; let git = null, son = null, D = { plan: 0, saat: 10, ay: 6, renkli: 0 }; let W, H, is = 0, gor = false, elle = false, don = !sakin, onceki = 0;
    const gunesYonu = () => { const f = 37.95 * Math.PI / 180, e = (D.ay === 6 ? 23.44 : -23.44) * Math.PI / 180, a = (D.saat - 12) * 15 * Math.PI / 180, s = Math.sin(f) * Math.sin(e) + Math.cos(f) * Math.cos(e) * Math.cos(a); return [-Math.cos(e) * Math.sin(a), Math.cos(f) * Math.sin(e) - Math.sin(f) * Math.cos(e) * Math.cos(a), s]; };
    const ciz = t => {
      is = 0; if (!W) return;
      if (git) { const f = sakin ? 1 : .14; for (const k of ["x", "y", "aci", "egim"]) kam[k] = karis(kam[k], git[k], f); kam.uz = Math.exp(karis(Math.log(kam.uz), Math.log(git.uz), f)); if (Math.abs(kam.uz / git.uz - 1) < .004 && Math.hypot(kam.x - git.x, kam.y - git.y) < .5 && Math.abs(kam.aci - git.aci) < .1) git = null; else iste(); }
      if (don && D.plan > .98 && gor) { kam.aci += Math.min(50, t - onceki || 0) * .004; iste(); } onceki = t;
      const p = yumus(D.plan), G = gunesYonu(), gz = birim(G), R = Math.hypot(mx + S.d, my + S.d) + 10;
      const isik = carp([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 1600, 0, 0, 0, 0, 1], bak([gz[0] * 10, gz[1] * 10, 50 + gz[2] * 10], gz, Math.abs(gz[2]) > .99 ? [0, 1, 0] : [0, 0, 1]));
      gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, GB, GB); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p1); gl.uniformMatrix4fv(u1.G, false, isik); gl.uniform1f(u1.g, D.plan); gl.drawElements(gl.TRIANGLES, D.plan > .002 ? adet : arazi, gl.UNSIGNED_INT, 0);
      let aci = kam.aci % 360; if (aci > 180) aci -= 360; aci = karis(0, aci, p) * Math.PI / 180; const eg = karis(89.5, kam.egim, p) * Math.PI / 180, oran = W / H, fov = 30 * Math.PI / 180, tt = Math.tan(fov / 2);
      const dikey = (my + 70) / tt, yatay = (mx + 60) / tt / oran, egik = Math.max(560 / tt, (oran > 1 ? 1060 : 800) / tt / oran), uz = karis(Math.max(dikey, yatay), egik * kam.uz, p);
      const z = [Math.sin(aci) * Math.cos(eg) * -1, -Math.cos(aci) * Math.cos(eg), Math.sin(eg)], h = [kam.x * p, kam.y * p, karis(20, 25, p * (kam.uz >= 1 ? 1 : 0)) * (kam.uz >= 1 ? 1 : 0) + (kam.uz < 1 ? karis(yerKot(kam.x, kam.y), 25, sinir((kam.uz - .3) / .7)) : 0)], e = h.map((v, i) => v + z[i] * uz), ust = [Math.sin(aci), Math.cos(aci), 0].map((v, i) => i < 2 ? v * Math.sin(eg) : Math.cos(eg));
      e[2] = Math.max(e[2], karis(-99, yerKot(e[0], e[1]) + 14, p)); son = { e, z, ust, tt, oran, uz };
      const ya = uz * .08, uk = uz + 3000, bakis = [1 / tt / oran, 0, 0, 0, 0, 1 / tt, 0, 0, 0, 0, -(uk + ya) / (uk - ya), -1, 0, 0, -2 * uk * ya / (uk - ya), 0];
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tuval.width, tuval.height); gl.clearColor(...ZEMIN, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p2);
      gl.uniformMatrix4fv(u2.K, false, carp(bakis, bak(e, z, ust))); gl.uniformMatrix4fv(u2.G, false, isik); gl.uniform3fv(u2.gunes, gz); gl.uniform1f(u2.g, D.plan); gl.uniform1f(u2.renkli, D.renkli); gl.uniform1f(u2.guc, .5 / Math.max(.45, gz[2])); gl.uniform1i(u2.plan, 0); gl.uniform1i(u2.golge, 1);
      gl.drawElements(gl.TRIANGLES, D.plan > .002 ? adet : arazi, gl.UNSIGNED_INT, 0);
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const kay = $(".uc-plan", uc), saat = $(".uc-saat", uc), so = $("output", uc), kt = $(".uc-kat", uc);
    const yaz = () => { const d = Math.asin(gunesYonu()[2]) * 180 / Math.PI, m = Math.round(D.saat * 60); so.textContent = `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}, güneş ${Math.round(d)}° yukarıda`; };
    kay.oninput = () => { elle = true; D.plan = +kay.value / 100; iste(); }; saat.oninput = () => { D.saat = +saat.value; yaz(); iste(); };
    $$("[data-ay]", uc).forEach(b => b.onclick = () => { D.ay = +b.dataset.ay; $$("[data-ay]", uc).forEach(x => x.setAttribute("aria-pressed", x === b)); yaz(); iste(); });
    kt.onclick = () => { D.renkli = +!D.renkli; kt.setAttribute("aria-pressed", !!D.renkli); uc.classList.toggle("renkli", !!D.renkli); iste(); };
    const yakin = f => yaklasNokta(f); $$("[data-y]", uc).forEach(b => b.onclick = () => yakin(b.dataset.y > 0 ? .6 : 1 / .6));
    // ekrandaki noktanin arazideki yeri: isin adim adim izlenir
    const nokta = ev => {
      const q = tuval.getBoundingClientRect(), a = ((ev.clientX - q.left) / q.width * 2 - 1) * son.tt * son.oran, b = (1 - (ev.clientY - q.top) / q.height * 2) * son.tt, sg = birim(dik(son.ust, son.z)), yk = dik(son.z, sg), d = birim([0, 1, 2].map(i => sg[i] * a + yk[i] * b - son.z[i]));
      for (let t = 20; t < 6000; t += Math.max(3, t * .006)) { const x = son.e[0] + d[0] * t, y = son.e[1] + d[1] * t; if (son.e[2] + d[2] * t <= yerKot(x, y)) return Math.abs(x) < mx + S.d && Math.abs(y) < my + S.d ? [x, y] : null; } return null;
    };
    const EN_YAKIN = .09, EN_UZAK = 1.35;
    // f < 1 yaklastirir; imlecin altindaki yer sabit kalsin diye hedef o noktaya dogru kayar
    const yaklasNokta = (f, ev) => { don = false; const k = git || kam, uz = sinir(k.uz * f, EN_YAKIN, EN_UZAK), n = ev && D.plan > .5 && f < 1 ? nokta(ev) : null, r = 1 - uz / k.uz; git = { ...kam, ...k, uz }; if (n) { git.x = karis(k.x, n[0], r); git.y = karis(k.y, n[1], r); } if (f > 1 && uz > .8) { const c = sinir((EN_UZAK - uz) / .55); git.x *= c; git.y *= c; } iste(); };
    const kaydir = (dx, dy) => { const o = 2 * son.tt * son.uz / H, a = kam.aci * Math.PI / 180; don = false; git = null; kam.x = sinir(kam.x - (Math.cos(a) * dx - Math.sin(a) * dy) * o, -mx, mx); kam.y = sinir(kam.y + (Math.sin(a) * dx + Math.cos(a) * dy) * o, -my, my); iste(); };
    let etkin = false, ilk = null; const pt = new Map();
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yaklasNokta(Math.exp(sinir(e.deltaY, -160, 160) * .0022), e); }, { passive: false });
    tuval.ondblclick = e => yaklasNokta(.42, e); tuval.oncontextmenu = e => e.preventDefault(); tuval.onpointerleave = () => etkin = false;
    $(".uc-bas", uc).onclick = () => { don = false; let a = kam.aci % 360; if (a - BAS.aci > 180) a -= 360; if (a - BAS.aci < -180) a += 360; kam.aci = a; git = { ...BAS }; iste(); };
    tuval.onpointerdown = e => { don = false; git = null; etkin = true; if (e.pointerType === "touch") { const t = performance.now(); if (ilk && t - ilk[0] < 320 && Math.hypot(e.clientX - ilk[1], e.clientY - ilk[2]) < 28 && !pt.size) { yaklasNokta(.42, e); ilk = null; return; } ilk = [t, e.clientX, e.clientY]; } tuval.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); };
    tuval.onpointermove = e => { const o = pt.get(e.pointerId); if (!o) return; if (pt.size === 1 && (e.buttons & 2 || e.shiftKey)) kaydir(e.clientX - o[0], e.clientY - o[1]); else if (pt.size === 1) { kam.aci += (e.clientX - o[0]) * .28; kam.egim = sinir(kam.egim + (e.clientY - o[1]) * .18, 12, 85); } else { const d = [...pt].find(([k]) => k !== e.pointerId)[1]; kam.uz = sinir(kam.uz * Math.hypot(o[0] - d[0], o[1] - d[1]) / Math.max(1, Math.hypot(e.clientX - d[0], e.clientY - d[1])), EN_YAKIN, EN_UZAK); kaydir((e.clientX - o[0]) / 2, (e.clientY - o[1]) / 2); } pt.set(e.pointerId, [e.clientX, e.clientY]); iste(); };
    tuval.onpointerup = tuval.onpointercancel = e => pt.delete(e.pointerId);
    tuval.onkeydown = e => { const a = { ArrowLeft: -6, ArrowRight: 6 }[e.key]; if (a) { don = false; kam.aci += a; iste(); e.preventDefault(); } if (e.key === "+" || e.key === "-") yakin(e.key === "+" ? 1 / 1.35 : 1.35); };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; const o = Math.min(devicePixelRatio || 1, 2); tuval.width = W * o; tuval.height = H * o; iste(); };
    olc(); new ResizeObserver(olc).observe(tuval); yaz(); uc.classList.add("hazir");
    new IntersectionObserver(l => { gor = l[0].isIntersecting; if (gor) { onceki = performance.now(); iste(); } }).observe(tuval);
    // bolum ilk gorundugunde binalar plandan yukselir
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin) { D.plan = 1; kay.value = 100; return iste(); } const t0 = performance.now(), adim = t => { if (elle) return; const u = sinir((t - t0 - 900) / 3600); D.plan = u; kay.value = u * 100; iste(); if (u < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .5 }).observe(tuval);
  });

  /* ---------- Deprem: bina verisi, enkaz ve acik yollar, 500 deneme ---------- */
  const dp = $(".dp");
  if (dp) yaklas(dp, async () => {
    const D = await veri(dp, "DEPREM"), tuval = $("canvas", dp), c = tuval.getContext("2d"), mw = $(".dp-mw", dp), ye = $(".dp-ye", dp), [oMw, oYe] = $$("output", dp), sonuc = $(".dp-s", dp), sayi = $(".dp-n", dp), tablo = $(".dp-t", dp), kunye = $(".dp-k", dp), basla = $(".dp-bas", dp);
    const DENEME = 500, ACIKLIK = 3.5, KAT_M = 3, YAYILIM = .4, KATI = .3, EG = .55, nB = D.bina.length, nY = D.yol.length;
    // yikilma olasiligi PlanX eklentisindeki gibi: Hazus 6.1 betonarme cerceve (C1) tam hasar egrileri, ortanca ivme (g).
    // satir: yapilasma donemi (1985 ve oncesi, 1986-2000, 2001-2018, sonrasi), sutun: 1-3, 4-7, 8+ kat
    const EGRI = [[.36, .43, .35], [.45, .54, .44], [.77, .89, .74], [1.37, 1.61, 1.35]], BETA = .64, IVME = .35, DONEM = ["1985 ve öncesi", "1986–2000", "2001–2018", "Yenilenen"], KATSINIF = ["1–3 kat", "4–7 kat", "8+ kat"];
    const normal = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) * .3989423 * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
    const olas = (d, k) => normal(Math.log(IVME * Math.exp(.8 * (M - 7)) / EGRI[d][k]) / BETA);
    const RENK = [["#5A4A86", "#443668", "#382C57"], ["#A596CC", "#8575B0", "#73649C"], ["#E3DDF1", "#BEB5D6", "#A89EC4"], ["#A9D6B4", "#7FB48D", "#6BA07A"]];
    // D.bina: en yakin yol, taban alani, kat, katin kaynagi (0 OSM kaydi, 1 uydu tahmini, 2 varsayim), yapilasma yili, koseler
    const rast = (i, t) => { const s = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return s - Math.floor(s); };
    const B = D.bina.map(([yol, alan, kat, kay, yil, ...q]) => { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let j = 0; j < q.length; j += 2) { q[j] /= 10; q[j + 1] /= 10; x0 = Math.min(x0, q[j]); x1 = Math.max(x1, q[j]); y0 = Math.min(y0, q[j + 1]); y1 = Math.max(y1, q[j + 1]); }
      return { yol, alan, q, kat, kay, yil, h: kat * KAT_M, donem: yil <= 1985 ? 0 : yil <= 2000 ? 1 : 2, ks: kat < 4 ? 0 : kat < 8 ? 1 : 2, x: (x0 + x1) / 2, y: (y0 + y1) / 2, alt: y1, dar: Math.min(x1 - x0, y1 - y0) }; });
    // yenileme en eski donemden baslar; ayni donem icinde sira rastgeledir
    [...B.keys()].sort((a, b) => B[a].donem - B[b].donem || rast(a, 1) - rast(b, 1)).forEach((i, n) => { B[i].sira = (n + .5) / nB; });
    const donem = b => b.sira < Y ? 3 : b.donem;
    const L = D.yol.map(([u, v, a, b, w, ...q]) => ({ u, v, a: a / 10, b: b / 10, w, q: q.map(v => v / 10), boy: Math.hypot(q[q.length - 2] - q[0], q[q.length - 1] - q[1]) / 10 })), TOP = L.reduce((t, l) => t + l.boy, 0);
    const ara = [...B.keys()].sort((a, b) => B[a].alt - B[b].alt), giris = new Set(D.giris), P = new Float32Array(nB), sol = new Float32Array(nY), sag = new Float32Array(nY), ata = new Int32Array(D.dugum);
    const kok = i => { while (ata[i] !== i) i = ata[i] = ata[ata[i]]; return i; };
    // bir deneme: hangi bina yikilir, enkaz hangi yolu kapatir, hangi binaya ana yoldan ulasilamaz
    const dene = (zar, yik, kap, kop) => {
      sol.fill(0); sag.fill(0); let hacim = 0, yikilan = 0, kapali = 0, uzak = 0;
      for (let i = 0; i < nB; i++) if (yik[i] = zar(i) < P[i] ? 1 : 0) { yikilan++; hacim += B[i].alan * B[i].h * KATI; }
      for (let j = 0; j < D.cift.length; j += 4) { const i = D.cift[j + 1]; if (!yik[i]) continue; const y = D.cift[j], l = L[y], s = D.cift[j + 2], t = B[i].h * YAYILIM - Math.max(0, D.cift[j + 3] / 10 - (s ? l.b : l.a)); if (t > 0) { const k = s ? sag : sol; if (t > k[y]) k[y] = t; } }
      for (let i = 0; i < ata.length; i++) ata[i] = i; let ana = -1;
      for (let y = 0; y < nY; y++) { const l = L[y], g = l.a + l.b, k = g - sol[y] - sag[y] < Math.min(ACIKLIK, g - .1); kap[y] = k ? 1 : 0; if (k) kapali += l.boy; else ata[kok(l.u)] = kok(l.v); }
      for (const g of giris) { if (ana < 0) ana = kok(g); else ata[kok(g)] = ana = kok(ana); }
      for (let y = 0; y < nY; y++) kop[y] = kap[y] || kok(L[y].u) !== kok(ana) ? 1 : 0;
      for (let i = 0; i < nB; i++) if (kop[B[i].yol] && !bas[B[i].yol]) uzak++;
      return { hacim, yikilan, kapali: kapali / TOP, uzak };
    };
    const u8 = n => new Uint8Array(n), bas = u8(nY); { const a = u8(nB), b = u8(nY), k = u8(nY); dene(() => 1, a, b, k); bas.set(k); }
    const yik = u8(nB), kap = u8(nY), kop = u8(nY), zar = Float32Array.from({ length: nB }, Math.random), oran = new Float32Array(nY); let ort = null, M = 7, Y = 0, gorunum = "veri", secili = -1, t0 = -1, is = 0, W, H, O, sayac = 0;
    const olasilik = () => { for (let i = 0; i < nB; i++) P[i] = olas(donem(B[i]), B[i].ks); };
    // denemeler biriktirilir: n sayida yeni deneme eklenir, oranlar o ana kadarki denemelerin ortalamasidir
    const topla = new Float32Array(nY), toplaB = new Uint16Array(nB), sonYik = u8(nB), gecK = u8(nY), gecU = u8(nY); let R = [], oyna = -1, tekS = null;
    const biriktir = n => { while (n-- > 0 && R.length < DENEME) { R.push(dene(Math.random, sonYik, gecK, gecU)); for (let y = 0; y < nY; y++) topla[y] += gecK[y]; for (let i = 0; i < nB; i++) toplaB[i] += sonYik[i]; } for (let y = 0; y < nY; y++) oran[y] = topla[y] / R.length; };
    const coklu = () => { R = []; topla.fill(0); toplaB.fill(0); oyna = -1; biriktir(DENEME); ozet(); };
    const ozet = () => { const N = R.length;
      const al = f => { const s = R.map(r => r[f]).sort((x, y) => x - y); return [s.reduce((x, y) => x + y, 0) / N, s[Math.floor(N * .05)], s[Math.floor(N * .95)]]; };
      ort = { kapali: al("kapali"), uzak: al("uzak"), yikilan: al("yikilan"), hacim: al("hacim") };
    };
    const yuv = x => { const k = x >= 10000 ? 1000 : x >= 1000 ? 100 : 1; return tr(Math.round(x / k) * k); };
    const yaz = () => {
      oMw.textContent = tr(M, 1); oYe.textContent = "%" + tr(Y * 100); mw.setAttribute("aria-valuetext", "Büyüklük " + tr(M, 1)); ye.setAttribute("aria-valuetext", "Yüzde " + tr(Y * 100));
      const ar = (d, k = 1) => `<small>${yuv(d[1] * k)}–${yuv(d[2] * k)}</small>`;
      dp.dataset.g = gorunum; basla.textContent = gorunum === "tek" ? "Yeniden dene" : "Depremi başlat"; kunyeYaz();
      if (gorunum === "veri") {
        const n = [0, 0, 0, 0]; for (const b of B) n[donem(b)]++; sayi.textContent = "";
        tablo.innerHTML = `<caption>${tr(M, 1)} büyüklüğünde yıkılma olasılığı</caption><tr><th>Yapılaşma dönemi</th><th>Bina</th>${KATSINIF.map(k => `<th>${k}</th>`).join("")}</tr>` + DONEM.map((d, i) => `<tr><td><i style="background:${RENK[i][0]}"></i>${d}</td><td>${n[i]}</td>${KATSINIF.map((_, k) => `<td>%${tr(olas(i, k) * 100)}</td>`).join("")}</tr>`).join(""); return;
      }
      const tek = gorunum === "tek", v = f => tek ? [tekS[f]] : ort[f], N = R.length; sayi.textContent = tek ? "" : N < DENEME ? `Deneme ${N} / ${DENEME}` : `${DENEME} denemenin ortalaması`;
      sonuc.innerHTML = `<div class="ana"><dt>${tek ? "Bu denemede kapanan yol" : `Kapanan yol, ${N} denemenin ortalaması`}</dt><dd>%${tr(v("kapali")[0] * 100)}</dd></div>` + [["Ambulansın ulaşamadığı bina", v("uzak")], [`Yıkılan bina, toplam ${nB}`, v("yikilan")], ["Enkaz, m³", v("hacim")]].map(([a, d]) => `<div><dt>${a}</dt><dd>${yuv(d[0])} ${tek ? "" : ar(d)}</dd></div>`).join("");
    };
    // secilen binanin kunyesi: hangi veri, hangi olasilik, ne oldu
    const kunyeYaz = () => {
      kunye.hidden = secili < 0; if (secili < 0) return; const b = B[secili], N = R.length;
      const son = gorunum === "tek" ? (yik[secili] ? "Bu denemede yıkıldı." : kop[b.yol] && !bas[b.yol] ? "Ayakta kaldı, ambulans ulaşamadı." : "Bu denemede ayakta kaldı.") : gorunum === "cok" ? `${N} denemenin ${toplaB[secili]} tanesinde yıkıldı.` : "";
      kunye.innerHTML = `<b>${b.kat} kat, ${b.h} m</b><dl><dt>Kat bilgisi</dt><dd>${["OSM kaydı", "uydu tahmini", "varsayım"][b.kay]}</dd><dt>Yapılaşma</dt><dd>${donem(b) > 2 ? "yenilendi" : b.yil <= 1985 ? DONEM[0] : b.yil}</dd><dt>Yıkılma olasılığı</dt><dd>%${tr(P[secili] * 100)}</dd><dt>Enkaz mesafesi</dt><dd>${tr(b.h * YAYILIM, 1)} m</dd></dl>${son && `<p>${son}</p>`}`;
      const o = olcek(), x = (b.x - D.en / 2) * o + W / 2, y = (b.y - b.h * EG - D.boy / 2) * o + H / 2, w = kunye.offsetWidth, h = kunye.offsetHeight; kunye.style.left = sinir(x + 24 + w > W ? x - 24 - w : x + 24, 8, Math.max(8, W - w - 8)) + "px"; kunye.style.top = sinir(y - h / 2, 8, Math.max(8, H - h - 8)) + "px";
    };
    const RAMPA = [[72, 128, 96], [232, 190, 84], [178, 34, 34]], renk = t => { const i = t < .5 ? 0 : 1, f = (t - i * .5) * 2; return `rgb(${RAMPA[i].map((v, j) => Math.round(karis(v, RAMPA[i + 1][j], f)))})`; };
    const yolu = q => { c.beginPath(); for (let i = 0; i < q.length; i += 2) i ? c.lineTo(q[i], q[i + 1]) : c.moveTo(q[i], q[i + 1]); };
    // binalar egik izdusumle cizilir: cati yukari kayar, guney duvarlari gorunur
    const bina = (b, h, cati, d1, d2) => {
      const q = b.q, n = q.length, z = h * EG;
      if (z > .1) for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, dx = q[j] - q[i]; if (dx * b.yon <= 0) continue; c.fillStyle = Math.abs(dx) > Math.abs(q[j + 1] - q[i + 1]) ? d1 : d2; c.beginPath(); c.moveTo(q[i], q[i + 1]); c.lineTo(q[j], q[j + 1]); c.lineTo(q[j], q[j + 1] - z); c.lineTo(q[i], q[i + 1] - z); c.fill(); }
      c.fillStyle = cati; c.beginPath(); for (let i = 0; i < n; i += 2) i ? c.lineTo(q[i], q[i + 1] - z) : c.moveTo(q[i], q[i + 1] - z); c.closePath(); c.fill(); c.stroke();
    };
    for (const b of B) { let a = 0; for (let i = 0; i < b.q.length; i += 2) { const j = (i + 2) % b.q.length; a += b.q[i] * b.q[j + 1] - b.q[j] * b.q[i + 1]; } b.yon = a > 0 ? -1 : 1; }
    const moloz = B.map((b, i) => Array.from({ length: Math.min(26, 6 + b.alan / 14 | 0) }, (_, k) => { const m = b.q.length / 2, j = Math.floor(rast(i * 31 + k, 3) * m) * 2, r = rast(i * 17 + k, 4), e = (rast(i * 13 + k, 5) * 1.5 - .5) * b.h * YAYILIM, x = karis(b.q[j], b.q[(j + 2) % b.q.length], r), y = karis(b.q[j + 1], b.q[(j + 3) % b.q.length], r), u = Math.hypot(x - b.x, y - b.y) || 1; return [x + (x - b.x) / u * e, y + (y - b.y) / u * e, .5 + rast(k, i) * 1.1]; }));
    const olcek = () => Math.max(W / D.en, H / D.boy) * 1.02;
    const ciz = t => {
      is = 0; if (!W) return; const s = t0 < 0 ? 9 : sakin ? 9 : (t - t0) / 1000, olc = olcek(), sars = s < 2.6 && gorunum === "tek" ? Math.sin(s * 46) * 1.5 * Math.min(1, s * 3) * sinir((2.6 - s) / 1.4) : 0;
      if (s < 5.2 && gorunum === "tek") iste();
      // ilk denemeler tek tek gosterilir, sonra hizlanir; hepsi yaklasik 6 saniye
      if (oyna >= 0) { const g = (t - oyna) / 1000, hedef = g < 2.4 ? Math.floor(g / .3) + 1 : 9 + Math.floor(((g - 2.4) / 3.4) ** 2 * (DENEME - 9)); if (hedef > R.length) { biriktir(hedef - R.length); ozet(); yaz(); } if (R.length >= DENEME) oyna = -1; iste(); }
      c.setTransform(O, 0, 0, O, 0, 0); c.fillStyle = "#D9D4CA"; c.fillRect(0, 0, W, H); c.setTransform(O * olc, 0, 0, O * olc, O * ((W - D.en * olc) / 2 + sars), O * ((H - D.boy * olc) / 2 + sars * .4)); c.lineCap = "round"; c.lineJoin = "round";
      for (const g of [1.4, 0]) { c.strokeStyle = g ? "#BDB6A9" : "#FBFAF7"; for (const l of L) { c.lineWidth = Math.min(l.w, l.a + l.b) + g; yolu(l.q); c.stroke(); } }
      const tek = gorunum === "tek", hiz = b => tek && t0 >= 0 ? sinir((s - 1 - Math.hypot(b.x, b.y - D.boy) / 620) / .8) : 0;
      if (tek && t0 >= 0) { c.fillStyle = "#A9825F"; c.strokeStyle = "#A9825F"; for (const i of ara) if (yik[i]) { const h = hiz(B[i]); if (h <= 0) continue; c.globalAlpha = h; c.lineWidth = B[i].h * YAYILIM * 2 * h; yolu(B[i].q); c.closePath(); c.fill(); c.stroke(); } c.globalAlpha = 1; }
      const ac = sinir((s - 3) / 1.2);
      if (tek && t0 >= 0 && ac > 0) { c.globalAlpha = ac; for (const [k, r, w] of [[0, "#6D7F8C", .3], [1, "#B22222", .5]]) { c.strokeStyle = r; for (let y = 0; y < nY; y++) if (k ? kap[y] : kop[y] && !kap[y] && !bas[y]) { c.lineWidth = Math.max(2.4, L[y].w * w); yolu(L[y].q); c.stroke(); } } c.globalAlpha = 1; }
      if (gorunum === "cok") for (let y = 0; y < nY; y++) { c.strokeStyle = renk(oran[y]); c.lineWidth = Math.max(3, L[y].w * .55); yolu(L[y].q); c.stroke(); }
      const cok = gorunum === "cok"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = .35; for (const i of ara) { const b = B[i], oy = oyna >= 0, h = oy ? sonYik[i] : tek && yik[i] ? hiz(b) : 0; if (h >= 1) { if (oy) { c.fillStyle = c.strokeStyle = "#A9825F"; c.lineWidth = 2.4; yolu(b.q); c.closePath(); c.fill(); c.stroke(); c.lineWidth = .35; } else for (const [x, y, r] of moloz[i]) { c.fillStyle = r > 1 ? "#7E5D42" : "#C9AB8C"; c.fillRect(x - r, y - r * .7, r * 2, r * 1.4); } continue; }
        const u = i === secili, z = b.h * (cok ? .25 : 1 - h * h); [c.strokeStyle, c.lineWidth] = u ? ["#000", 1.6] : ["#5F5780", .35]; c.globalAlpha = cok && !u ? .55 : 1; bina(b, z, ...RENK[donem(b)]); c.globalAlpha = 1;
        const yz = W < 600 ? Math.min(b.dar * .75, 10 / olc) : Math.min(b.dar * .62, 8.5); if (!cok && h < .05 && yz * olc >= (W < 600 ? 7 : 8.5)) { c.font = `700 ${yz}px Archivo, sans-serif`; c.fillStyle = donem(b) ? "#17112B" : "#fff"; c.fillText(b.kat, b.x, b.y - z * EG + yz * .04); } }
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const hesapla = () => { olasilik(); coklu(); tekS = dene(i => zar[i], yik, kap, kop); yaz(); iste(); };
    const sirala = () => { if (!sayac) sayac = requestAnimationFrame(() => { sayac = 0; hesapla(); }); };
    const goster = g => { gorunum = g; $$("[data-g]", dp).forEach(b => b.setAttribute("aria-pressed", b.dataset.g === g)); if (g === "cok" && !sakin) { R = []; topla.fill(0); toplaB.fill(0); oyna = performance.now(); biriktir(1); ozet(); } else if (R.length < DENEME) { oyna = -1; biriktir(DENEME); ozet(); } yaz(); iste(); };
    mw.oninput = () => { M = +mw.value; sirala(); }; ye.oninput = () => { Y = +ye.value / 100; sirala(); };
    basla.onclick = () => { for (let i = 0; i < nB; i++) zar[i] = Math.random(); hesapla(); t0 = performance.now(); goster("tek"); };
    $$("[data-g]", dp).forEach(b => b.onclick = () => { if (t0 < 0 && b.dataset.g === "tek") t0 = performance.now(); goster(b.dataset.g); });
    // imlecin ustundeki bina: once catisi, sonra tabani; ondeki bina once bakilir
    const vurus = (q, x, y) => { let r = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > y !== q[j + 1] > y && x < (q[j] - q[i]) * (y - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) r = !r; return r; };
    const bul = e => { const r = tuval.getBoundingClientRect(), o = olcek(), x = (e.clientX - r.left - W / 2) / o + D.en / 2, y = (e.clientY - r.top - H / 2) / o + D.boy / 2; for (let n = nB; n--;) { const i = ara[n], b = B[i], z = gorunum === "tek" && yik[i] && t0 >= 0 ? 0 : b.h * EG * (gorunum === "cok" ? .25 : 1); if (vurus(b.q, x, y + z) || vurus(b.q, x, y)) return i; } return -1; };
    const binaSec = i => { if (i === secili) return; secili = i; tuval.style.cursor = i < 0 ? "" : "pointer"; kunyeYaz(); iste(); };
    tuval.onpointermove = e => { if (e.pointerType === "mouse") binaSec(bul(e)); }; tuval.onpointerleave = e => { if (e.pointerType === "mouse") binaSec(-1); }; tuval.onclick = e => binaSec(bul(e));
    const olcu = () => { W = tuval.clientWidth; H = tuval.clientHeight; O = Math.min(devicePixelRatio || 1, 2); tuval.width = W * O; tuval.height = H * O; iste(); };
    olcu(); new ResizeObserver(olcu).observe(tuval); hesapla(); dp.classList.add("hazir");
  });
})();
