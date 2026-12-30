// Etkilesimli bolumler: Bursa su haritasi, Selcuk uc boyutlu modeli, deprem, golge, 15 dakika, kat cubugu, yapilasan yerler ve cati gunesi. Veri web_etk.py ile uretilir, bolume yaklasinca yuklenir.
(() => {
  const $ = (q, k = document) => k.querySelector(q), $$ = (q, k = document) => [...k.querySelectorAll(q)];
  const sinir = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), karis = (a, b, t) => a + (b - a) * t, yumus = t => t * t * (3 - 2 * t);
  const sakin = matchMedia("(prefers-reduced-motion:reduce)").matches, tr = (x, n = 0) => x.toLocaleString("tr-TR", { minimumFractionDigits: n, maximumFractionDigits: n });
  // harita verisi gorsellerin onune alinir; indirme kesilirse iki kez daha denenir
  const veri = (e, ad, u = "veri", kez = 0) => window[ad] ? Promise.resolve(window[ad]) : window.VERI_AC ? VERI_AC(ad) : new Promise((r, j) => { const s = document.createElement("script"); s.fetchPriority = "high"; s.src = e.dataset[u] + (kez ? "&" + Date.now() : ""); s.onload = () => window[ad] ? r(window[ad]) : j(new Error("veri eksik")); s.onerror = () => { s.remove(); if (kez > 1) j(new Error("veri inmedi")); else setTimeout(() => veri(e, ad, u, kez + 1).then(r, j), 1500 * (kez + 1)); }; document.head.append(s); });
  // bolum acilana kadar haritanin yerinde bilgi, acilamazsa nedeni ve yeniden deneme dugmesi durur
  const bekle = (e, f, yazi = "Harita yükleniyor", yer = "") => { const k = $(".su-h, .uc-h, .gy-h", e), b = document.createElement("p"); b.className = "bekle " + yer; b.setAttribute("role", "status"); b.textContent = yazi; k.append(b); f().then(() => b.remove(), h => { console.warn(h); b.innerHTML = (yer ? "Diğer mahalleler gelmedi." : "Harita açılamadı.") + '<small></small><button type="button">Yeniden dene</button>'; $("small", b).textContent = String(h && h.message || h).slice(0, 120); $("button", b).onclick = () => { b.remove(); bekle(e, f, yazi, yer); }; }); };
  const yaklas = (e, f) => new IntersectionObserver((l, g) => { if (l[0].isIntersecting) { g.disconnect(); bekle(e, f); } }, { rootMargin: "200% 0px" }).observe(e);
  const hazirla = i => { i.loading = "eager"; return i.decode(); };
  // WebGL ortak: golgelendirici derleme, 4x4 carpim (sutun oncelikli), bakis matrisi
  const prog = (gl, v, f) => { const p = gl.createProgram(); for (const [t, k] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, "#version 300 es\nprecision highp float;" + k); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } ["k", "n", "u", "b"].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i).name; o[a] = gl.getUniformLocation(p, a); } return [p, o]; };
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  const birim = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, dik = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const bak = (e, z, y) => { const x = birim(dik(y, z)), u = dik(z, x); return [x[0], u[0], z[0], 0, x[1], u[1], z[1], 0, x[2], u[2], z[2], 0, -ic(x, e), -ic(u, e), -ic(z, e), 1]; };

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

    const ORTAK = "layout(location=0) in vec3 k;layout(location=1) in vec3 n;layout(location=2) in vec2 u;layout(location=3) in vec4 b;uniform float g;float buyu(){return b.x<.5||b.x>2.5?1.:smoothstep(0.,1.,clamp(g*1.7-b.w*.7,0.,1.));}vec3 yer(){return vec3(k.xy,k.z+b.y*buyu());}";
    const [p1, u1] = prog(gl, ORTAK + "uniform mat4 G;void main(){gl_Position=G*vec4(yer(),1.);}", "void main(){}");
    const [p2, u2] = prog(gl, ORTAK + "uniform mat4 K,G;out vec3 N;out vec2 U;out vec3 P;flat out vec4 B;out vec4 L;void main(){vec3 p=yer();N=n;U=u;P=p;B=b;L=G*vec4(p+n*.9,1.);gl_Position=K*vec4(p,1.);}",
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

  /* ---------- Golge: metroya golgeli yol ve agac dikilecek sokaklar ---------- */
  const gy = $(".gy");
  if (gy) yaklas(gy, async () => {
    const D = await veri(gy, "GOLGE"), tuval = $("canvas", gy), c = tuval.getContext("2d"), saat = $(".gy-sa", gy), metre = $(".gy-me", gy), [oSa, oMe] = $$("output", gy), tablo = $(".gy-t", gy), sonuc = $(".gy-s", gy), ozet = $(".gy-o", gy);
    const EN = D.en, BOY = D.boy, HIZ = 75, ALFA = 3, GOZ = 1.2, ADIM = 1.5, TAC_ALT = 2, YENI = { h: 8, r: 2.5, ara: 6 }; // hiz m/dk; guneste 1 m, guneste ALFA m sayilir
    const B = D.bina.map(([h, kay, ...q]) => { q = q.map(v => v / 10); let a = 0; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1]; if (a < 0) { const t = []; for (let i = q.length - 2; i >= 0; i -= 2) t.push(q[i], q[i + 1]); q = t; } return { h: h / 10, kay, q }; });
    const A = []; for (let i = 0; i < D.agac.length; i += 3) { const h = D.agac[i + 2] / 10; A.push([D.agac[i] / 10, D.agac[i + 1] / 10, h, sinir(h * .3, 1.5, 4)]); }
    const nD = D.dugum.length / 2, DX = i => D.dugum[i * 2] / 10, DY = i => D.dugum[i * 2 + 1] / 10, TUR = D.metro.map(m => m[3]);
    const Y = D.yol.map(([u, v, w, ozel, gecit, ad, ...q]) => { q = q.map(k => k / 10); let l = 0; for (let i = 2; i < q.length; i += 2) l += Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]); return { u, v, w: w / 10, ozel, gecit, ad, q, l }; }), nY = Y.length;
    const kom = Array.from({ length: nD }, () => []); Y.forEach((e, i) => { kom[e.u].push(i); kom[e.v].push(i); });

    // yukseklik izgarasi: 1 m hucre, ceyrek metre birim; binalar ve agac taclari ayri tutulur
    const bh = new Uint8Array(EN * BOY), ah0 = new Uint8Array(EN * BOY); let ah = ah0;
    for (const b of B) { const q = b.q, n = q.length, z = Math.min(255, Math.round(b.h * 4)); let y0 = 1e9, y1 = -1e9; for (let i = 1; i < n; i += 2) { y0 = Math.min(y0, q[i]); y1 = Math.max(y1, q[i]); }
      for (let j = Math.max(0, Math.floor(y0)); j < Math.min(BOY, y1); j++) { const y = j + .5, k = []; for (let a = 0, p = n - 2; a < n; p = a, a += 2) if (q[a + 1] > y !== q[p + 1] > y) k.push(q[a] + (y - q[a + 1]) / (q[p + 1] - q[a + 1]) * (q[p] - q[a])); k.sort((m, o) => m - o); for (let m = 0; m + 1 < k.length; m += 2) for (let i = Math.max(0, Math.round(k[m])); i < Math.min(EN, Math.round(k[m + 1])); i++) if (bh[j * EN + i] < z) bh[j * EN + i] = z; } }
    const tacla = (g, l) => { for (const [x, y, h, r] of l) { const z = Math.round(h * 4); for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(BOY - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(EN - 1, x + r); i++) if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 <= r * r && g[j * EN + i] < z) g[j * EN + i] = z; } };
    tacla(ah0, A); const ENB = bh.reduce((a, b) => a > b ? a : b) / 4;

    // gunesin yeri: 21 Temmuz, Turkiye saati; aci gunesten kuzeye gore, saat yonunde
    const gunes = s => { const N = 202 + (s - 3) / 24, g = 2 * Math.PI / 365 * (N - 1), d = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g), dn = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), f = 40.2205 * Math.PI / 180, t = ((s * 60 + dn + 4 * 28.904 - 180) / 4 - 180) * Math.PI / 180;
      const yuk = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(t)), az = Math.PI + Math.atan2(Math.sin(t), Math.cos(t) * Math.sin(f) - Math.tan(d) * Math.cos(f)); return { yuk, az, x: Math.sin(az), y: -Math.cos(az), tan: Math.tan(yuk) }; };
    // bir noktadan gunese dogru yurunur; isini kesen bina ya da tac varsa nokta golgededir. -1: nokta binanin icinde
    const golgeMi = (x, y, g) => { let i = x | 0, j = y | 0; if (i < 0 || j < 0 || i >= EN || j >= BOY || bh[j * EN + i] > 8) return -1; const son = (ENB - GOZ) / g.tan; for (let d = ADIM; d < son; d += ADIM) { i = x + g.x * d | 0; j = y + g.y * d | 0; if (i < 0 || j < 0 || i >= EN || j >= BOY) return 0; const p = j * EN + i, z = GOZ + d * g.tan; if (bh[p] > z * 4 || z > TAC_ALT && ah[p] > z * 4) return 1; } return 0; };
    // yolun ornek noktalari: sokakta iki kaldirim ayri olculur, yuruyen golgeli olani secer
    const NT = []; Y.forEach((e, i) => { const n = Math.max(1, Math.round(e.l / 4)); for (let k = 0; k < n; k++) { let d = (k + .5) / n * e.l, a = 0; for (; a < e.q.length - 4; a += 2) { const s = Math.hypot(e.q[a + 2] - e.q[a], e.q[a + 3] - e.q[a + 1]); if (d <= s) break; d -= s; } const dx = e.q[a + 2] - e.q[a], dy = e.q[a + 3] - e.q[a + 1], s = Math.hypot(dx, dy) || 1, x = e.q[a] + dx / s * d, y = e.q[a + 1] + dy / s * d; if (e.w) NT.push(i, 0, x - dy / s * e.w, y + dx / s * e.w, i, 1, x + dy / s * e.w, y - dx / s * e.w); else NT.push(i, 0, x, y); } });
    const golgele = (g, N = NT) => { const t = new Float32Array(nY * 2), n = new Float32Array(nY * 2), o = new Float32Array(nY), yan = new Uint8Array(nY); for (let k = 0; k < N.length; k += 4) { const v = golgeMi(N[k + 2], N[k + 3], g); if (v < 0) continue; const p = N[k] * 2 + N[k + 1]; t[p] += v; n[p]++; } for (let i = 0; i < nY; i++) { const a = n[i * 2] ? t[i * 2] / n[i * 2] : -1, b = n[i * 2 + 1] ? t[i * 2 + 1] / n[i * 2 + 1] : -1; yan[i] = b > a ? 1 : 0; o[i] = 1 - Math.max(a, b); if (a < 0 && b < 0) o[i] = 0; } return { gunes: o, yan }; };
    // en az maliyetli yollar: istasyon girislerinden butun dugumlere. Site ici ozel yola girilince bir daha cikilmaz: kisi yalniz kendi sitesinin yolunu kullanir
    // durum i: dugume sokaktan, i + nD: ozel yoldan varildi
    const yollar = (kaynak, mal) => { const u = new Float64Array(nD * 2).fill(1e12), ge = new Int32Array(nD * 2).fill(-1), on = new Int32Array(nD * 2), h = []; const it = (k, i) => { h.push([k, i]); let a = h.length - 1; while (a) { const p = a - 1 >> 1; if (h[p][0] <= h[a][0]) break; [h[p], h[a]] = [h[a], h[p]]; a = p; } }, al = () => { const r = h[0], s = h.pop(); if (h.length) { h[0] = s; let a = 0; for (;;) { let b = a * 2 + 1; if (b >= h.length) break; if (b + 1 < h.length && h[b + 1][0] < h[b][0]) b++; if (h[a][0] <= h[b][0]) break; [h[a], h[b]] = [h[b], h[a]]; a = b; } } return r; };
      for (const k of kaynak) { u[k] = 0; it(0, k); } while (h.length) { const [k, i] = al(); if (k > u[i]) continue; for (const e of kom[i % nD]) { if (i >= nD && !Y[e].ozel) continue; const j = (Y[e].u === i % nD ? Y[e].v : Y[e].u) + (Y[e].ozel ? nD : 0), m = k + mal(e); if (m < u[j]) { u[j] = m; ge[j] = e; on[j] = i; it(m, j); } } } return { u, ge, on }; };
    const uzak = (t, i) => Math.min(t.u[i], t.u[i + nD]);
    const iz = (t, i) => { const l = []; if (t.u[i + nD] < t.u[i]) i += nD; while (t.ge[i] >= 0) { l.push(t.ge[i]); i = t.on[i]; } return l; };
    const olcu = (l, o) => { let m = 0, s = 0; for (const e of l) { m += Y[e].l; s += Y[e].l * o[e]; } return { m, dk: m / HIZ, gunes: s / HIZ }; };
    const kisaMal = e => Y[e].l, KISA = TUR.map(k => yollar(k, kisaMal)), TUM = yollar(TUR.flat(), kisaMal);
    const yakinIst = i => KISA.reduce((b, t, k) => uzak(t, i) < uzak(KISA[b], i) ? k : b, 0);

    // konutlardan metroya en kisa yollarda her yol parcasini kullanan kat alani
    const akis = new Float64Array(nY); let evT = 0; const EVLER = D.ev.filter(([i]) => uzak(TUM, i) < 1e9); for (const [i, m2] of EVLER) { evT += m2; for (const e of iz(TUM, i)) akis[e] += m2; }
    const NA = []; for (let k = 0; k < NT.length; k += 4) if (akis[NT[k]] > 0) NA.push(NT[k], NT[k + 1], NT[k + 2], NT[k + 3]); // yalniz konutlardan metroya yurunen yollar
    const ortGunes = o => { let t = 0; for (let e = 0; e < nY; e++) t += akis[e] * Y[e].l * o[e]; return t / evT / HIZ; }, ortDk = Y.reduce((t, e, i) => t + akis[i] * e.l, 0) / evT / HIZ;
    // dikim sirasi: 12.00-16.00 arasinda guneste yuruyen sayisi en cok olan yol once gelir
    const ogle = new Float32Array(nY), ogYan = new Float32Array(nY); for (const s of [12, 13, 14, 15, 16]) { const r = golgele(gunes(s)); for (let i = 0; i < nY; i++) { ogle[i] += r.gunes[i] / 5; ogYan[i] += r.yan[i] / 5; } }
    const G14 = gunes(14), aday = [...Y.keys()].filter(i => !Y[i].ozel && !Y[i].gecit && ogle[i] > .15).sort((a, b) => akis[b] * ogle[b] - akis[a] * ogle[a]);
    const dik = i => { const e = Y[i], l = [], y = ogYan[i] > .5 ? -1 : 1; let art = YENI.ara / 2; for (let a = 0; a < e.q.length - 2; a += 2) { const dx = e.q[a + 2] - e.q[a], dy = e.q[a + 3] - e.q[a + 1], s = Math.hypot(dx, dy); for (; art < s; art += YENI.ara) { const x = e.q[a] + dx / s * art - dy / s * e.w * y + G14.x, z = e.q[a + 1] + dy / s * art + dx / s * e.w * y + G14.y; if (!bh[(z | 0) * EN + (x | 0)]) l.push([x, z, YENI.h, YENI.r]); } art -= s; } return l; };
    const dikili = l => { const g = ah0.slice(); tacla(g, l); return g; };

    let W, H, O, g = null, hedef = null, is = 0, S = 17, G = gunes(17), O0 = null, gorunum = "yol", bas = -1, rota = null, M = 500, secim = null, golgeYol = null, tacYol = null, yeniYol = null, etkin = false, tasindi = 0, elle = false, sayac = 0, sonAd = ""; const surukle = new Map(), rastO = new Map();
    const rotala = () => { const k = yakinIst(bas), a = iz(KISA[k], bas), t = yollar(TUR[k], e => Y[e].l * (1 + (ALFA - 1) * O0.gunes[e])), b = iz(t, bas); rota = { k, kisa: a, golge: b, a: olcu(a, O0.gunes), b: olcu(b, O0.gunes) }; };
    const planla = () => {
      let m = 0; const sec = []; for (const i of aday) { if (m >= M) break; sec.push(i); m += Y[i].l; }
      const l = sec.flatMap(dik); ah = dikili(l); const o = golgele(G, NA); ah = ah0;
      const once = ortGunes(O0.gunes), sonra = ortGunes(o.gunes), sokak = new Map(); for (const i of sec) if (D.ad[Y[i].ad]) sokak.set(D.ad[Y[i].ad], (sokak.get(D.ad[Y[i].ad]) || 0) + Y[i].l);
      secim = { sec, l, m, once, sonra, sokak: [...sokak].sort((a, b) => b[1] - a[1]).slice(0, 3) };
    };
    // kiyas: ayni uzunlukta, rastgele secilen sokaklara dikim; 40 denemenin ortalamasi, besi bir arada hesaplanir ki sayfa takilmasin
    const rastgele = (bitti, kac = 40) => {
      const ben = ++sayac, ad = S + "|" + M, g = G, m = M; if (rastO.has(ad)) return; let t = 7, n = 0, top = 0; const r = () => (t = t * 16807 % 2147483647) / 2147483647, once = ortGunes(golgele(g, NA).gunes);
      const tur = () => { if (ben !== sayac) return; for (let k = 0; k < 5 && n < kac; k++, n++) { const l = aday.slice(), sec = []; for (let i = 0, s = 0; s < m && i < l.length; i++) { const j = i + (r() * (l.length - i) | 0); [l[i], l[j]] = [l[j], l[i]]; sec.push(l[i]); s += Y[l[i]].l; } ah = dikili(sec.flatMap(dik)); top += 1 - ortGunes(golgele(g, NA).gunes) / once; ah = ah0; } if (n < kac) setTimeout(tur); else { rastO.set(ad, top / kac * 100); bitti(); } }; setTimeout(tur, 180);
    };
    // golgeler: binanin tabani ile catisinin yere dusen izi arasinda kalan alan. closePath kullanilmaz: buyuk yolda her cagri butun yolu tarar (kare basina 800 ms), dolgu parcalari zaten kapatir
    const golgeCiz = () => {
      const p = new Path2D(), k = { x: -G.x / G.tan, y: -G.y / G.tan };
      for (const b of B) { const q = b.q, dx = k.x * b.h, dy = k.y * b.h, n = q.length; for (let i = 0; i < n; i += 2) { const x = q[i] + dx, y = q[i + 1] + dy; i ? p.lineTo(x, y) : p.moveTo(x, y); } for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const s = (q[i] - q[j]) * dy - (q[i + 1] - q[j + 1]) * dx, [a, e] = s > 0 ? [j, i] : [i, j]; p.moveTo(q[a], q[a + 1]); p.lineTo(q[e], q[e + 1]); p.lineTo(q[e] + dx, q[e + 1] + dy); p.lineTo(q[a] + dx, q[a + 1] + dy); } }
      golgeYol = p; tacYol = tacIz(A, k);
    };
    const tacIz = (l, k = { x: -G.x / G.tan, y: -G.y / G.tan }) => { const m = new Map(); for (const [x, y, h, r] of l) { const w = Math.round(r * 2); if (!m.has(w)) m.set(w, new Path2D()); const p = m.get(w); p.moveTo(x + k.x * TAC_ALT, y + k.y * TAC_ALT); p.lineTo(x + k.x * (h - r * .6) + .01, y + k.y * (h - r * .6)); } return m; };
    const YESIL = new Path2D(), SU = [new Path2D(), new Path2D()], EV = [new Path2D(), new Path2D()], TAC = new Path2D(), YOL = new Map(); const kapali = (p, q, b = 1) => { for (let i = 0; i < q.length; i += 2) i ? p.lineTo(q[i] / b, q[i + 1] / b) : p.moveTo(q[i] / b, q[i + 1] / b); };
    for (const [t, ...q] of D.su) { kapali(SU[t], q, 10); if (t) SU[1].closePath(); } for (const q of D.yesil) { kapali(YESIL, q, 10); YESIL.closePath(); } for (const b of B) { const p = EV[b.kay ? 1 : 0]; kapali(p, b.q); p.closePath(); } for (const [x, y, , r] of A) { TAC.moveTo(x + r, y); TAC.arc(x, y, r, 0, 7); } for (const [w, ...q] of D.arac) { if (!YOL.has(w)) YOL.set(w, new Path2D()); kapali(YOL.get(w), q, 10); }
    const YAYA = new Path2D(); for (const e of Y) if (!e.w) kapali(YAYA, e.q);
    const cizgi = l => { const p = new Path2D(); for (const e of l) kapali(p, Y[e].q); return p; };
    const AK = [[.02, 1.5], [.05, 2.5], [.1, 4], [.2, 6], [2, 9]].map(([u], k, d) => { const a = k ? d[k - 1][0] : .004; return [cizgi([...Y.keys()].filter(i => akis[i] / evT > a && akis[i] / evT <= u)), d[k][1]]; });
    // degismeyen katmanlar hazir tutulur; kaydirici surulurken yalniz degisen katman cizilir
    const katman = [0, 1, 2, 3].map(() => { const t = document.createElement("canvas"); return { t, c: t.getContext("2d"), ad: "" }; }), [zemin, golgeK, yeniK, ustK] = katman, hazirla = (k, ad, m, f) => { if (k.ad === ad) return; k.ad = ad; const c = k.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, k.t.width, k.t.height); c.setTransform(...m); c.lineCap = c.lineJoin = "round"; f(c); };
    const ciz = () => {
      is = 0; if (!W) return;
      if (hedef) { const f = sakin ? 1 : .15; for (const k of "xy") g[k] = karis(g[k], hedef[k], f); g.k = Math.exp(karis(Math.log(g.k), Math.log(hedef.k), f)); if (Math.abs(g.k / hedef.k - 1) < .002 && Math.abs(g.x - hedef.x) < .3 && Math.abs(g.y - hedef.y) < .3) { g = hedef; hedef = null; } else iste(); }
      const m = [O * g.k, 0, 0, O * g.k, O * (W / 2 - g.x * g.k), O * (H / 2 - g.y * g.k)], px = 1 / g.k, yer = [g.k, g.x, g.y, tuval.width, tuval.height].join(), agacli = gorunum === "agac" && secim; if (!golgeYol) golgeCiz();
      hazirla(zemin, yer, m, c => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#F2E3C4"; c.fillRect(0, 0, tuval.width, tuval.height); c.restore(); c.fillStyle = "#D3DDAE"; c.fill(YESIL); c.fillStyle = c.strokeStyle = "#9CC3D3"; c.lineWidth = 5; c.stroke(SU[0]); c.fill(SU[1]); c.strokeStyle = "#FFFBF1"; for (const [w, p] of YOL) if (w) { c.lineWidth = w; c.stroke(p); } if (YOL.has(0)) { c.strokeStyle = "#8B857A"; c.lineWidth = 2; c.stroke(YOL.get(0)); } c.strokeStyle = "#FFFBF1"; c.lineWidth = 2.2; c.stroke(YAYA); });
      const tacCiz = (c, t) => { for (const [w, p] of t) { c.lineWidth = w; c.stroke(p); } };
      hazirla(golgeK, yer, m, c => { c.fillStyle = c.strokeStyle = "#2B3552"; c.fill(golgeYol); tacCiz(c, tacYol); });
      if (agacli) hazirla(yeniK, yer, m, c => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(golgeK.t, 0, 0); c.restore(); c.strokeStyle = "#2B3552"; tacCiz(c, yeniYol); });
      hazirla(ustK, yer + gorunum, m, c => {
        if (agacli) { c.strokeStyle = "#B4381A"; c.globalAlpha = .75; for (const [p, w] of AK) { c.lineWidth = Math.max(w, w * .7 * px); c.stroke(p); } c.globalAlpha = 1; }
        c.fillStyle = "#6E9A57"; c.fill(TAC); c.lineWidth = .6 * px; c.strokeStyle = "#7D7566"; c.fillStyle = "#FFFFFF"; c.fill(EV[0]); c.stroke(EV[0]); c.fillStyle = "#DDD6C8"; c.fill(EV[1]); c.stroke(EV[1]);
      });
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(zemin.t, 0, 0); c.globalAlpha = .46; c.drawImage((agacli ? yeniK : golgeK).t, 0, 0); c.globalAlpha = 1; c.drawImage(ustK.t, 0, 0); c.setTransform(...m); c.lineCap = c.lineJoin = "round";
      if (gorunum === "agac" && secim) { c.fillStyle = "#0B5D3B"; c.beginPath(); for (const [x, y, , r] of secim.l) { const q = Math.max(r, 2.6 * px); c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); } c.fill(); }
      if (gorunum === "yol" && rota) { const p = cizgi(rota.kisa), q = cizgi(rota.golge), o = cizgi(rota.golge.filter(e => rota.kisa.includes(e))); c.strokeStyle = "#fff"; c.lineWidth = 9 * px; c.stroke(p); c.stroke(q); c.lineWidth = 5 * px; c.strokeStyle = "#0B5D3B"; c.stroke(q); c.strokeStyle = "#C8321A"; c.stroke(p); c.strokeStyle = "#0B5D3B"; c.lineCap = "butt"; c.setLineDash([9 * px, 9 * px]); c.stroke(o); c.setLineDash([]); c.lineCap = "round"; } // iki yolun birlestigi yer iki renkli kesik cizgidir
      c.setTransform(O, 0, 0, O, 0, 0); const E = (x, y) => [(x - g.x) * g.k + W / 2, (y - g.y) * g.k + H / 2], b = sinir(W * .013, 13, 19); c.textBaseline = "middle";
      const etiket = (t, x, y, zemin, yazi) => { c.font = `650 ${b}px Archivo, sans-serif`; const w = c.measureText(t).width + b * 1.1, h = b * 1.9, X = sinir(x - w / 2, 6, W - w - 6), Z = sinir(y - h - b * .9, 6, H - h - 6); c.fillStyle = zemin; c.fillRect(X, Z, w, h); c.beginPath(); c.moveTo(x - 6, Z + h - 1); c.lineTo(x + 6, Z + h - 1); c.lineTo(x, Z + h + 8); c.fill(); c.fillStyle = yazi; c.textAlign = "left"; c.fillText(t, X + b * .55, Z + h / 2 + 1); };
      D.metro.forEach(([t, x, y], i) => { const q = E(x / 10, y / 10); if (q[0] > -20 && q[0] < W + 20 && q[1] > -20 && q[1] < H + 40) { c.fillStyle = "#14120F"; c.beginPath(); c.arc(...q, 6, 0, 7); c.fill(); etiket("Metro: " + t, q[0], q[1], "#14120F", "#fff"); } });
      if (gorunum === "yol" && bas >= 0) { const q = E(DX(bas), DY(bas)); c.fillStyle = "#14120F"; c.beginPath(); c.arc(...q, 8, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(...q, 3.5, 0, 7); c.fill(); etiket("Başlangıç", q[0], q[1], "#fff", "#14120F"); }
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const dk = x => tr(Math.round(x * 2) / 2, x < 9.75 && Math.round(x * 2) % 2 ? 1 : 0), saatY = x => `${tr(Math.floor(x))}.${String(Math.round(x % 1 * 60)).padStart(2, "0")}`;
    const yaz = () => {
      gy.dataset.g = gorunum; oSa.textContent = saatY(S); saat.setAttribute("aria-valuetext", "Saat " + saatY(S)); oMe.textContent = tr(M) + " m"; metre.setAttribute("aria-valuetext", tr(M) + " metre");
      if (gorunum === "yol") { if (!rota) return; const { a, b, k } = rota, ayni = dk(a.gunes) === dk(b.gunes) || a.gunes < b.gunes, tek = rota.kisa.join() === rota.golge.join();
        ozet.innerHTML = ayni ? `<small>${D.metro[k][0]} istasyonuna</small><b>${tek ? "En kısa yol, en gölgeli yol" : "İki yol arasında belirgin fark yok"}</b>` : `<small>Gölgeli yolda güneşte geçen süre</small><b>${dk(a.gunes)} dakika yerine ${dk(b.gunes)} dakika</b>`;
        tablo.innerHTML = `<tr><th></th><th><i style="background:#C8321A"></i>En kısa yol</th><th><i style="background:#3FA777"></i>Gölgeli yol</th></tr>` + [["Yürüme", x => dk(x.dk) + " dk"], ["Güneşte", x => dk(x.gunes) + " dk"], ["Uzunluk", x => tr(Math.round(x.m / 10) * 10) + " m"], ["Gölge payı", x => "%" + tr((1 - x.gunes / x.dk) * 100)]].map(([t, f]) => `<tr><td>${t}</td><td>${f(a)}</td><td>${f(b)}</td></tr>`).join(""); return; }
      if (!secim) return; const { once, sonra, l, sokak } = secim, rast = rastO.get(S + "|" + M), az = once ? (once - sonra) / once * 100 : 0;
      ozet.innerHTML = `<small>Metroya yürürken güneşte geçen süre</small><b>%${tr(az)} azalır</b>`;
      sonuc.innerHTML = [["Ortalama yürüyüşte", `${tr(once, 1)} dk yerine ${tr(sonra, 1)} dk`], ["Ağaçlar rastgele sokaklara dikilseydi", rast === undefined ? "…" : `%${tr(rast)} azalırdı`], ["Yeni ağaç, yaklaşık", tr(Math.round(l.length / 5) * 5)]].map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("") + (sokak.length ? `<div class="gy-ad"><dt>Öncelikli sokaklar</dt><dd>${sokak.map(x => x[0]).join(", ")}</dd></div>` : "");
    };
    const hesapla = () => { const ad = S + gorunum; if (ad !== sonAd) { sonAd = ad; G = gunes(S); O0 = golgele(G, gorunum === "yol" ? NT : NA); golgeYol = null; golgeK.ad = ""; } yeniK.ad = ""; if (gorunum === "yol") rotala(); else { planla(); yeniYol = tacIz(secim.l); rastgele(yaz); } yaz(); iste(); };
    let bekle = 0; const sirala = () => { if (!bekle) bekle = requestAnimationFrame(() => { bekle = 0; hesapla(); }); };
    // acilis noktasi: saat 17.00'de golgeli yolun en cok ise yaradigi konut
    O0 = golgele(gunes(17)); { let en = 0; const T = TUR.map(k => yollar(k, e => Y[e].l * (1 + (ALFA - 1) * O0.gunes[e]))); for (const [i] of EVLER) { const k = yakinIst(i), a = olcu(iz(KISA[k], i), O0.gunes), b = olcu(iz(T[k], i), O0.gunes), f = a.gunes - b.gunes; if (a.m > 350 && b.m < a.m * 1.2 && f > en) { en = f; bas = i; } } if (bas < 0) bas = EVLER[0][0]; }
    const kucuk = () => W < 600, enAz = () => Math.max(W / EN, H / BOY), icinde = t => { const px = W / 2 / t.k, py = H / 2 / t.k; return { k: t.k, x: sinir(t.x, px, EN - px), y: sinir(t.y, py, BOY - py) }; }, EN_YAKIN = 9;
    const odak = () => { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; if (gorunum === "agac") { [x0, y0, x1, y1] = kucuk() ? [900, 300, 1400, 800] : [190, 60, 1480, 1100]; } else for (const l of [rota.kisa, rota.golge]) for (const e of l) for (let i = 0; i < Y[e].q.length; i += 2) { x0 = Math.min(x0, Y[e].q[i]); x1 = Math.max(x1, Y[e].q[i]); y0 = Math.min(y0, Y[e].q[i + 1]); y1 = Math.max(y1, Y[e].q[i + 1]); }
      const alt = kucuk() ? 0 : H * .13; return icinde({ k: sinir(Math.min(W / (x1 - x0 + 1), (H - alt) / (y1 - y0 + 1)) * (kucuk() ? .62 : .7), enAz(), 3.2), x: (x0 + x1) / 2 + (kucuk() && gorunum === "yol" ? 45 : 0), y: (y0 + y1) / 2 + alt * .3 / enAz() }); };
    const yakinlas = (f, e) => { const t = hedef || g, k = sinir(t.k * f, enAz(), EN_YAKIN), q = tuval.getBoundingClientRect(), sx = e ? e.clientX - q.left - W / 2 : 0, sy = e ? e.clientY - q.top - H / 2 : 0; hedef = icinde({ k, x: t.x + sx / t.k - sx / k, y: t.y + sy / t.k - sy / k }); iste(); };
    const goster = v => { gorunum = v; $$("[data-g]", gy).forEach(b => b.setAttribute("aria-pressed", b.dataset.g === v)); hesapla(); hedef = odak(); iste(); };
    $$("[data-g]", gy).forEach(b => b.onclick = () => goster(b.dataset.g)); $$("[data-y]", gy).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1.8 : 1 / 1.8));
    saat.oninput = () => { elle = true; S = +saat.value; sirala(); }; metre.oninput = () => { M = +metre.value; sirala(); };
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(-sinir(e.deltaY, -160, 160) * .0026), e); }, { passive: false });
    tuval.onpointerdown = e => { etkin = true; if (!surukle.size) tasindi = 0; tuval.setPointerCapture(e.pointerId); surukle.set(e.pointerId, e); }; tuval.onpointerup = tuval.onpointercancel = e => { surukle.delete(e.pointerId); }; tuval.onpointerleave = () => { etkin = false; };
    tuval.onpointermove = e => { const o = surukle.get(e.pointerId); if (!o) return; const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY, n = surukle.size; tasindi += Math.hypot(dx, dy); if (tasindi < 5) return; let k = g.k; if (n > 1) { const d = [...surukle].find(([i]) => i !== e.pointerId)[1]; k = sinir(k * Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) / Math.max(1, Math.hypot(o.clientX - d.clientX, o.clientY - d.clientY)), enAz(), EN_YAKIN); } hedef = null; g = icinde({ k, x: g.x - dx / n / k, y: g.y - dy / n / k }); surukle.set(e.pointerId, e); iste(); };
    tuval.onclick = e => { if (tasindi >= 5 || gorunum !== "yol") return; const q = tuval.getBoundingClientRect(), x = (e.clientX - q.left - W / 2) / g.k + g.x, y = (e.clientY - q.top - H / 2) / g.k + g.y; let en = 80; for (let i = 0; i < nD; i++) { const d = Math.hypot(DX(i) - x, DY(i) - y); if (d < en && uzak(TUM, i) < 1e9) { en = d; bas = i; } } if (en < 80) { rotala(); yaz(); iste(); } };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; if (!W) return; O = Math.min(devicePixelRatio || 1, 2); tuval.width = W * O; tuval.height = H * O; for (const k of katman) { k.t.width = tuval.width; k.t.height = tuval.height; k.ad = ""; } g = odak(); hedef = null; iste(); };
    hesapla(); olc(); new ResizeObserver(olc).observe(tuval); gy.classList.add("hazir");
    gy.hesap = { EVLER, KISA, TUM, uzak, iz, olcu, yakinIst, yollar, TUR, dik, dikili, ALFA, ah0, setAh: v => { ah = v; }, rastgele, rastO, gunes, golgeMi, golgele, ortGunes, ortDk, Y, B, A, D, evT, akis, aday, bh, planla: (m, s) => { M = m; S = s; G = gunes(s); O0 = golgele(G); planla(); return secim; }, rota: (i, s) => { bas = i; S = s; G = gunes(s); O0 = golgele(G); rotala(); return rota; } }; // denetim icin (uretim/denetim/golge.py)
    // bolum ilk gorundugunde gun sabahtan ogleden sonraya akar
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin) return; const t0 = performance.now(), adim = t => { if (elle || gorunum !== "yol") return; const u = sinir((t - t0 - 300) / 3400); S = Math.round((8 + 9 * yumus(u)) * 6) / 6; saat.value = S; hesapla(); if (u < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });

  /* ---------- 15 dakika: ayni evden kim nereye yurur ---------- */
  const ob = $(".ob");
  if (ob) yaklas(ob, async () => {
    const D = await veri(ob, "ONBES"), tuval = $("canvas", ob), c = tuval.getContext("2d"), kayS = $(".ob-sa", ob), oS = $("output", ob), tablo = $(".gy-t", ob), ozet = $(".gy-o", ob), liste = $(".ob-l", ob), lejK = $(".ob-kayip", ob), uyari = $(".ob-u", ob);
    const EN = D.en, BOY = D.boy, KISI = ["genc", "yasli", "bebek"], AD = { genc: "Genç yetişkin", yasli: "75 yaşında", bebek: "Bebek arabalı" }, RENK = { var: "#1F4FA3", kayip: "#E2562B" };
    // parca: iki ucu, boyu, merdiven mi, kisi basina ileri ve geri sure (sn); -: gecilemez
    const Y = D.yol.map(([u, v, l, m, ...r]) => { const q = [r[6] / 10, r[7] / 10]; let x = r[6], y = r[7]; for (let i = 8; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; q.push(x / 10, y / 10); } return { u, v, l: l / 10, m, s: r.slice(0, 6).map(t => t / 10), q }; }), nY = Y.length;
    const X = [], Z = []; for (const e of Y) { X[e.u] = e.q[0]; Z[e.u] = e.q[1]; X[e.v] = e.q[e.q.length - 2]; Z[e.v] = e.q[e.q.length - 1]; } const nD = X.length;
    const kom = Array.from({ length: nD }, () => []); Y.forEach((e, i) => { kom[e.u].push(i); kom[e.v].push(i); });
    // bir uctan digerine sure; duz: yokus sayilmaz. Bebek arabasi merdivenden gecemez
    const sure = (e, bas, k, yokus) => { const p = KISI.indexOf(k); if (e.m && k === "bebek") return 1e9; if (yokus) return e.s[p * 2 + (bas === e.u ? 0 : 1)]; return e.l / (e.m ? D.hiz.merdiven * (k === "yasli" ? D.hiz.yasli / D.hiz.genc : 1) : D.hiz[k]); };
    const ara = (b, k, yokus, donus) => { const t = new Float64Array(nD).fill(1e9), h = [[0, b]]; t[b] = 0; while (h.length) { const r = h[0], s = h.pop(); if (h.length) { h[0] = s; let a = 0; for (;;) { let n = a * 2 + 1; if (n >= h.length) break; if (n + 1 < h.length && h[n + 1][0] < h[n][0]) n++; if (h[a][0] <= h[n][0]) break; [h[a], h[n]] = [h[n], h[a]]; a = n; } }
      const [z, i] = r; if (z > t[i] || z > 900) continue; for (const n of kom[i]) { const e = Y[n], j = e.u === i ? e.v : e.u, m = z + sure(e, donus ? j : i, k, yokus); if (m < t[j]) { t[j] = m; h.push([m, j]); let a = h.length - 1; while (a) { const p = a - 1 >> 1; if (h[p][0] <= h[a][0]) break; [h[p], h[a]] = [h[a], h[p]]; a = p; } } } } return t; };
    // gidisin de donusun de sureyi asmadigi yer ulasilmis sayilir
    const enUzun = (b, k, yokus) => { const g = ara(b, k, yokus, false), d = ara(b, k, yokus, true); return g.map((x, i) => Math.max(x, d[i])); };
    const say = (t, dk) => { const s = dk * 60; let km = 0; for (const e of Y) if (t[e.u] <= s && t[e.v] <= s) km += e.l; const y = D.tesis.map(q => t[q[4]] <= s); return { km: km / 1000, y, ecz: y.filter((v, i) => v && !D.tesis[i][0]).length, okul: y.filter((v, i) => v && D.tesis[i][0]).length }; };

    const uygun = new Set(D.uygun); let W, H, O, g = null, hedef = null, is = 0, S = 15, kisi = "yasli", yokus = true, bas = D.bas, T = null, R = null, etkin = false, tasindi = 0, elle = false; const surukle = new Map();
    const hesapla = () => { T = {}; for (const k of KISI) T[k] = enUzun(bas, k, yokus); T.duz = yokus ? enUzun(bas, "genc", false) : T.genc; };
    const sayilar = () => { R = {}; for (const k of [...KISI, "duz"]) R[k] = say(T[k], S); };
    const kiyas = () => kisi === "genc" ? "duz" : "genc";
    const yaz = () => {
      sayilar(); const r = R[kisi], o = R[kiyas()], az = o.km ? Math.round((1 - r.km / o.km) * 100) : 0, genc = kisi === "genc"; oS.textContent = S + " dakika"; kayS.setAttribute("aria-valuetext", S + " dakika");
      ozet.innerHTML = genc && !yokus ? `<small>Gencin ulaştığı sokak</small><b>${tr(r.km)} km</b>` : `<small>${genc ? "Yokuş yüzünden ulaşılan sokak" : "Ulaşılan sokak, gence göre"}</small><b>${az > 0 ? `%${tr(az)} daha az` : "Aynı"}</b>`;
      tablo.innerHTML = "<tr><th></th><th>Sokak</th><th>Eczane</th><th>Okul</th></tr>" + KISI.map(k => `<tr${k === kisi ? ' class="sec"' : ""}><td>${AD[k]}</td><td>${tr(R[k].km, R[k].km < 10 ? 1 : 0)} km</td><td>${R[k].ecz}</td><td>${R[k].okul}</td></tr>`).join("");
      const kay = D.tesis.filter((q, i) => o.y[i] && !r.y[i]).map(q => q[1]); liste.hidden = genc && !yokus; liste.innerHTML = `<b>${genc ? "Yokuş yüzünden ulaşamadığı" : "Gencin ulaşıp bu kişinin ulaşamadığı"}:</b> ${kay.length ? kay.slice(0, 2).join(", ") + (kay.length > 2 ? ` ve ${kay.length - 2} yer daha` : "") : "eczane ya da okul yok"}`;
      lejK.hidden = genc && !yokus; lejK.lastChild.textContent = genc ? "Yokuş olmasa ulaşacağı sokak" : "Yalnız gencin ulaştığı sokak"; $$("[data-k]", ob).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === kisi)); $$("[data-e]", ob).forEach(b => b.setAttribute("aria-pressed", (b.dataset.e === "1") === yokus));
    };
    const cizgi = (p, q) => { p.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); };
    const YOL = new Path2D(), MERD = new Path2D(), EGRI = [new Path2D(), new Path2D()]; for (const e of Y) cizgi(e.m ? MERD : YOL, e.q); for (const [h, ...r] of D.egri) { const q = [r[0] / 10, r[1] / 10]; let x = r[0], y = r[1]; for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; q.push(x / 10, y / 10); } cizgi(EGRI[h % 100 ? 0 : 1], q); }
    const kab = new Image(); kab.src = "data:image/webp;base64," + D.kab; await kab.decode();
    const zemin = document.createElement("canvas"), zc = zemin.getContext("2d"); let zAd = "";
    const ciz = () => {
      is = 0; if (!W) return;
      if (hedef) { const f = sakin ? 1 : .15; for (const k of "xy") g[k] = karis(g[k], hedef[k], f); g.k = Math.exp(karis(Math.log(g.k), Math.log(hedef.k), f)); if (Math.abs(g.k / hedef.k - 1) < .002 && Math.abs(g.x - hedef.x) < .5 && Math.abs(g.y - hedef.y) < .5) { g = hedef; hedef = null; } else iste(); }
      const m = [O * g.k, 0, 0, O * g.k, O * (W / 2 - g.x * g.k), O * (H / 2 - g.y * g.k)], px = 1 / g.k, ad = [g.k, g.x, g.y, zemin.width, zemin.height].join(), s = S * 60;
      if (ad !== zAd) { zAd = ad; zc.setTransform(...m); zc.imageSmoothingQuality = "high"; zc.drawImage(kab, 0, 0, EN, BOY); zc.fillStyle = "#F3EEE499"; zc.fillRect(0, 0, EN, BOY); zc.lineCap = zc.lineJoin = "round"; zc.strokeStyle = "#8A7B62"; zc.globalAlpha = .55; EGRI.forEach((p, i) => { zc.lineWidth = (i ? 1.5 : .7) * px; zc.stroke(p); }); zc.globalAlpha = 1; zc.strokeStyle = "#A79F92"; zc.lineWidth = Math.max(7, 2.6 * px); zc.stroke(YOL); zc.strokeStyle = "#FFFFFF"; zc.lineWidth = Math.max(5.4, 1.6 * px); zc.stroke(YOL); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(zemin, 0, 0); c.setTransform(...m); c.lineCap = c.lineJoin = "round";
      const a = new Path2D(), b = new Path2D(), t = T[kisi], o = T[kiyas()]; for (const e of Y) { if (t[e.u] <= s && t[e.v] <= s) cizgi(a, e.q); else if (o[e.u] <= s && o[e.v] <= s) cizgi(b, e.q); }
      c.strokeStyle = RENK.kayip; c.lineWidth = Math.max(6, 2.6 * px); c.stroke(b); c.strokeStyle = RENK.var; c.lineWidth = Math.max(8, 3.8 * px); c.stroke(a);
      c.strokeStyle = "#14120F"; c.lineCap = "butt"; c.lineWidth = Math.max(5, 5 * px); c.setLineDash([1.6 * px, 1.8 * px]); c.stroke(MERD); c.setLineDash([]);
      c.setTransform(O, 0, 0, O, 0, 0); c.textAlign = "center"; c.textBaseline = "middle"; const E = (x, y) => [(x - g.x) * g.k + W / 2, (y - g.y) * g.k + H / 2], n = sinir(W * .012, 12, 17);
      const r = sinir(g.k * 26, 8, 13); D.tesis.forEach(([tur, , x, y], i) => { const q = E(x / 10, y / 10); if (q[0] < -20 || q[1] < -20 || q[0] > W + 20 || q[1] > H + 20) return; const v = R[kisi].y[i], y2 = !v && R[kiyas()].y[i]; c.beginPath(); tur ? c.rect(q[0] - r * .9, q[1] - r * .9, r * 1.8, r * 1.8) : c.arc(...q, r, 0, 7); c.fillStyle = v ? RENK.var : y2 ? RENK.kayip : "#FFFFFF"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = v || y2 ? "#fff" : "#8A8275"; c.stroke(); c.fillStyle = v || y2 ? "#fff" : "#6B6357"; c.font = `700 ${r * 1.25}px Archivo, sans-serif`; c.fillText(tur ? "O" : "E", q[0], q[1] + .5); });
      // mahalle adi, isaretlerin ve baslangicin uzerine gelmeyecegi en yakin yere yazilir
      const dolu = [...D.tesis.map(q => E(q[2] / 10, q[3] / 10)), E(X[bas], Z[bas])]; c.lineJoin = "round"; c.font = `600 ${n}px Archivo, sans-serif`; for (const [t, x, y] of D.mah) { const [u, v] = E(x / 10, y / 10), w = c.measureText(t).width / 2 + r, d = [0, -1, 1, -2, 2, -3, 3].map(i => v + i * n * 1.1).find(z => dolu.every(([a, b]) => Math.abs(a - u) > w || Math.abs(b - z) > n * .6 + r)); if (d === undefined || u - w < 4 || u + w > W - 4) continue; c.lineWidth = 4; c.strokeStyle = "#F7F3EAE6"; c.strokeText(t, u, d); c.fillStyle = "#4A4338"; c.fillText(t, u, d); }
      const q = E(X[bas], Z[bas]), w = n * 1.9; c.fillStyle = "#14120F"; c.beginPath(); c.arc(...q, 9, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(...q, 4, 0, 7); c.fill(); c.font = `650 ${n}px Archivo, sans-serif`; const e = c.measureText("Başlangıç").width + n * 1.1, x0 = sinir(q[0] - e / 2, 6, W - e - 6); c.fillStyle = "#14120F"; c.fillRect(x0, q[1] + 15, e, w); c.fillStyle = "#fff"; c.fillText("Başlangıç", x0 + e / 2, q[1] + 15 + w / 2 + 1);
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const kucuk = () => W < 600, enAz = () => Math.max(W / EN, H / BOY), icinde = t => { const px = W / 2 / t.k, py = H / 2 / t.k; return { k: t.k, x: sinir(t.x, px, EN - px), y: sinir(t.y, py, BOY - py) }; }, EN_YAKIN = 3;
    const odak = () => { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let i = 0; i < nD; i++) if (T.duz[i] <= 900) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Z[i]); y1 = Math.max(y1, Z[i]); } const alt = kucuk() ? 0 : H * .15, k = sinir(Math.min(W / (x1 - x0 + 1), (H - alt) / (y1 - y0 + 1)) * .9, enAz(), EN_YAKIN); return icinde({ k, x: (x0 + x1) / 2, y: (y0 + y1) / 2 + alt / 2 / k }); };
    const yakinlas = (f, e) => { const t = hedef || g, k = sinir(t.k * f, enAz(), EN_YAKIN), q = tuval.getBoundingClientRect(), sx = e ? e.clientX - q.left - W / 2 : 0, sy = e ? e.clientY - q.top - H / 2 : 0; hedef = icinde({ k, x: t.x + sx / t.k - sx / k, y: t.y + sy / t.k - sy / k }); iste(); };
    $$("[data-k]", ob).forEach(b => b.onclick = () => { bitir(); kisi = b.dataset.k; yaz(); iste(); }); $$("[data-e]", ob).forEach(b => b.onclick = () => { bitir(); yokus = b.dataset.e === "1"; hesapla(); yaz(); iste(); }); $$("[data-y]", ob).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1.6 : 1 / 1.6));
    const bitir = () => { if (!elle) { elle = true; S = +kayS.value; } }; kayS.oninput = () => { elle = true; S = +kayS.value; yaz(); iste(); };
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(-sinir(e.deltaY, -160, 160) * .0026), e); }, { passive: false });
    tuval.onpointerdown = e => { etkin = true; if (!surukle.size) tasindi = 0; tuval.setPointerCapture(e.pointerId); surukle.set(e.pointerId, e); }; tuval.onpointerup = tuval.onpointercancel = e => { surukle.delete(e.pointerId); }; tuval.onpointerleave = () => { etkin = false; };
    tuval.onpointermove = e => { const o = surukle.get(e.pointerId); if (!o) return; const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY, n = surukle.size; tasindi += Math.hypot(dx, dy); if (tasindi < 5) return; let k = g.k; if (n > 1) { const d = [...surukle].find(([i]) => i !== e.pointerId)[1]; k = sinir(k * Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) / Math.max(1, Math.hypot(o.clientX - d.clientX, o.clientY - d.clientY)), enAz(), EN_YAKIN); } hedef = null; g = icinde({ k, x: g.x - dx / n / k, y: g.y - dy / n / k }); surukle.set(e.pointerId, e); iste(); };
    let kapat = 0; const sec = i => { bas = i; hesapla(); yaz(); iste(); };
    tuval.onclick = e => { if (tasindi >= 5) return; const q = tuval.getBoundingClientRect(), x = (e.clientX - q.left - W / 2) / g.k + g.x, y = (e.clientY - q.top - H / 2) / g.k + g.y; let en = 160, i = -1; for (let j = 0; j < nD; j++) { const d = Math.hypot(X[j] - x, Z[j] - y); if (d < en) { en = d; i = j; } }
      clearTimeout(kapat); uyari.hidden = i >= 0 && uygun.has(i); if (!uyari.hidden) { uyari.textContent = i < 0 ? "Burada sokak yok, sokağa yakın bir yere dokunun." : "Bu noktanın 15 dakikalık çevresi haritanın dışına taşıyor, ortaya yakın bir yere dokunun."; kapat = setTimeout(() => { uyari.hidden = true; }, 4200); return; } bitir(); sec(i); };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; if (!W) return; O = Math.min(devicePixelRatio || 1, 2); zemin.width = tuval.width = W * O; zemin.height = tuval.height = H * O; zAd = ""; g = odak(); hedef = null; iste(); };
    hesapla(); yaz(); olc(); new ResizeObserver(olc).observe(tuval); ob.classList.add("hazir");
    ob.hesap = { D, Y, X, Z, enUzun, say, sec, durum: () => ({ R, S, kisi, yokus, bas }) }; // denetim icin (uretim/denetim/onbes.py)
    // bolum ilk gorundugunde sure sifirdan 15 dakikaya ilerler
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin) return; const t0 = performance.now(), adim = t => { if (elle) return; const u = sinir((t - t0 - 300) / 2600), s = Math.max(1, Math.round(15 * u)); if (s !== S) { S = s; yaz(); iste(); } if (u < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });

  /* ---------- Kat cubugu: ornek adada kat artinca nufus, donati, otopark ve gunes ---------- */
  const kc = $(".kc");
  if (kc) yaklas(kc, async () => {
    // olculer ve katsayilar uretim/kat.py ile aynidir, kaynaklari orada yazar. x dogu, y kuzey, metre; kendi adasinin guneybati kosesi (0,0)
    const EN = 120, BOY = 70, YOL = 12, CEK = 5, BE = 20, BB = 14, KM = 3, ONCE = 5, HANE = 3.06, DONATI = [["Park ve yeşil alan", 10, [.36, .6, .33]], ["Okul", 6.6, [.33, .5, .74]], ["Sağlık", 1.6, [.86, .4, .44]], ["Sosyal ve kültürel tesis", 1.5, [.6, .45, .72]], ["İbadet yeri", .75, [.38, .66, .66]]], KISI_M2 = DONATI.reduce((t, d) => t + d[1], 0);
    const XS = [0, 1, 2, 3, 4].map(i => CEK + i * (BE + (EN - 2 * CEK - 5 * BE) / 4)), BINA = [CEK, BOY - CEK - BB].flatMap(y => XS.map(x => [x, y])), AVLU = 192;
    const say = k => { const daire = BINA.length * 2 * k, kisi = daire * HANE, ek = Math.max(0, daire - BINA.length * 2 * ONCE) * HANE; return { daire, kisi, ek, alan: ek * KISI_M2, ara: (k * KM + ONCE * KM) / 2 + 7 }; };
    // 21 Ekim'de gunesin yonu; saat Turkiye saatidir, gunes tepeye 12.49'da gelir
    const gunes = s => { const f = 40.2 * Math.PI / 180, e = -10.6 * Math.PI / 180, a = (s - 12.81) * 15 * Math.PI / 180; return [-Math.cos(e) * Math.sin(a), Math.cos(f) * Math.sin(e) - Math.sin(f) * Math.cos(e) * Math.cos(a), Math.sin(f) * Math.sin(e) + Math.cos(f) * Math.cos(e) * Math.cos(a)]; };
    // kuzeydeki komsu siranin zemin kat guney cephesine gun boyu gelen gunes, saat
    const komsuGunes = k => { const yc = BOY + YOL + CEK, kutu = [...BINA.map(([x, y]) => [x, y, k * KM]), ...XS.map(x => [x, yc, ONCE * KM])]; let top = 0;
      const kapali = (p, g) => kutu.some(([x, y, h]) => { let a = 1e-6, b = 1e9; for (const [q, d, u, v] of [[p[0], g[0], x, x + BE], [p[1], g[1], y, y + BB], [1.5, g[2], 0, h]]) { if (Math.abs(d) < 1e-12) { if (q < u || q > v) return false; continue; } const m = (u - q) / d, n = (v - q) / d; a = Math.max(a, Math.min(m, n)); b = Math.min(b, Math.max(m, n)); } return a < b; });
      for (let m = 365; m < 1080; m += 10) { const g = gunes(m / 60 + .81); if (g[2] <= .0523 || g[1] >= 0) continue; for (const x of XS) for (let i = 0; i < 8; i++) if (!kapali([x + (i + .5) * BE / 8, yc - .01], g)) top += 1 / 240; } return top; };
    const GUN = {}, gunSaat = k => GUN[k] ??= komsuGunes(k);

    const tuval = $("canvas", kc), kayK = $(".kc-ka", kc), kayS = $(".kc-sa", kc), [oK, oS] = $$("output", kc), ozet = $(".gy-o", kc), tablo = $(".gy-t", kc), lej = $(".kc-l", kc), et = $$(".kc-e", kc);
    let kat = 10, K = 10, saat = 14, elle = false, iste = () => {};
    const yaz = () => {
      const a = say(ONCE), b = say(kat), pay = Math.round(b.alan / EN / BOY * 100), tas = b.daire - AVLU; oK.textContent = kat; const m = Math.round(saat * 60); oS.textContent = `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}`; kayK.setAttribute("aria-valuetext", kat + " kat"); kayS.setAttribute("aria-valuetext", "Saat " + oS.textContent);
      ozet.innerHTML = b.ek ? `<small>Eklenen ${tr(b.ek)} kişiye gereken yeni kamu alanı</small><b>${tr(b.alan)} m²</b>` : "<small>Eklenen nüfus</small><b>Yok</b>";
      const sat = (t, x, y, kotu) => `<tr${kotu ? ' class="sec"' : ""}><td>${t}</td><td>${x}</td><td>${y}</td></tr>`;
      tablo.innerHTML = `<tr><th></th><th>5 kat</th><th>${kat} kat</th></tr>` + sat("Nüfus", tr(a.kisi), tr(b.kisi)) + sat("Otomobil yeri", tr(a.daire), tr(b.daire)) + sat("Sokağa taşan otomobil", "0", tr(Math.max(0, tas)), tas > 0) + sat("Komşunun güneşi", tr(gunSaat(ONCE), 1) + " sa", tr(gunSaat(kat), 1) + " sa") + sat("Gereken bina aralığı", tr(a.ara, 0) + " m", tr(b.ara, b.ara % 1 ? 1 : 0) + " m", b.ara > 22);
      lej.innerHTML = DONATI.map(([t, m, r]) => `<li><i style="background:rgb(${r.map(v => Math.round(v * 255))})"></i>${t} <b>${tr(b.ek * m)} m²</b></li>`).join("");
      et[1].textContent = !b.ek ? "Yandaki boş ada" : pay > 100 ? `Boş ada yetmiyor, ${tr(b.alan - EN * BOY)} m² açıkta` : `Boş adanın %${tr(pay)}’${{ 15: "i", 30: "u", 45: "i", 60: "ı", 74: "ü", 89: "u" }[pay] || "i"} doldu`;
    };
    kayK.oninput = () => { elle = true; kat = +kayK.value; yaz(); iste(); }; kayS.oninput = () => { saat = +kayS.value; yaz(); iste(); }; yaz();
    kc.hesap = { say, gunSaat, KISI_M2, durum: () => ({ kat, saat }) }; // denetim icin (uretim/denetim/kat.py)

    const gl = tuval.getContext("webgl2", { antialias: true, alpha: false }); if (!gl) return kc.classList.add("yok", "hazir");
    // kose: konum 3, yuzey yonu 3, renk 3, (pencere sirasi, tur). tur 0 duz, 1 cephe, 2 kendi binasinin cephesi, 3 zemin
    const kutu = (V, x0, y0, z0, x1, y1, z1, r, tur = 0) => { const yuz = (p, n, a) => { const c = Math.max(1, Math.round(a / 3.33)), f = [0, c, c, 0]; for (const i of [0, 1, 2, 0, 2, 3]) V.push(...p[i], ...n, ...r, f[i], n[2] ? (tur === 3 ? 3 : 0) : tur === 3 ? 0 : tur); };
      yuz([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], x1 - x0); yuz([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], y1 - y0); yuz([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], [0, 1, 0], x1 - x0); yuz([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [-1, 0, 0], y1 - y0); yuz([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], x1 - x0); };
    const agac = (V, x, y, r) => { const p = (i, j) => { const a = i * Math.PI / 4, b = (j / 4 - .5) * Math.PI; return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) for (const n of [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1)]) V.push(x + n[0] * r, y + n[1] * r, r * 1.7 + n[2] * r * 1.2, ...n, .4, .54, .32, 0, 0); };
    const rast = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }, KALDIRIM = [.8, .79, .76], CIM = [.66, .73, .56], BEYAZ = [.93, .92, .89];
    const sabit = []; kutu(sabit, -900, -900, -1, 1020, 970, 0, [.6, .61, .61], 3);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * (EN + YOL), y = j * (BOY + YOL), kendi = !i && !j, bos = i === 1 && !j; kutu(sabit, x, y, 0, x + EN, y + BOY, .15, KALDIRIM); if (bos) { kutu(sabit, x + 1.5, y + 1.5, .15, x + EN - 1.5, y + BOY - 1.5, .2, [.83, .79, .68]); continue; }
      kutu(sabit, x + 1.5, y + 1.5, .15, x + EN - 1.5, y + BOY - 1.5, .2, CIM); if (kendi) kutu(sabit, x + 1, y + CEK + BB, .2, x + EN - 1, y + BOY - CEK - BB, .24, [.55, .56, .57]); else { BINA.forEach(([a, b]) => kutu(sabit, x + a, y + b, .2, x + a + BE, y + b + BB, ONCE * KM, BEYAZ, 1)); if (Math.abs(i) < 3 && Math.abs(j) < 3) for (let n = 0; n < 9; n++) agac(sabit, x + 8 + n * 13 + rast(n + i * 9 + j * 31) * 4, y + 26 + rast(n * 3 + i + j * 7) * 18, 2.2 + rast(n + 5) * 1.2); } }
    // degisen parcalar: kendi binalari, otomobiller, bos adada acilan alanlar
    const PARK = Array.from({ length: 60 }, (_, i) => [EN + YOL + 4 + (i / 60) * 60, 5 + rast(i + 40) * 60, 2 + rast(i + 90) * 1.5]), OTO = [[.86, .87, .88], [.95, .95, .94], [.33, .35, .38], [.62, .65, .68], [.72, .74, .76]];
    const oto = (V, x, y, yan, r) => { const [a, b] = yan ? [4.5, 1.8] : [1.8, 4.5], k = yan ? [1, .15] : [.15, 1]; kutu(V, x, y, .5, x + a, y + b, 1.05, r); kutu(V, x + k[0], y + k[1], 1.05, x + a - k[0], y + b - k[1], 1.6, r.map(v => v * .55)); };
    const degisen = () => { const V = []; BINA.forEach(([x, y]) => kutu(V, x, y, .2, x + BE, y + BB, K * KM, BEYAZ, 2)); const n = Math.round(BINA.length * 2 * K);
      for (let i = 0; i < n; i++) if (i < AVLU) { const s = [1, 2, 0, 3][Math.floor(i / 48)]; oto(V, (i % 48) * 2.5 + .35, [19, 30, 35, 46][s] + .25, false, OTO[Math.floor(rast(i) * 5)]); } else { const j = i - AVLU, s = Math.floor(j / 21); oto(V, 3 + (j % 21) * 5.5, [BOY + .4, BOY + YOL - 2.2, -2.2][s], true, [.86, .2, .14]); }
      let x = EN + YOL, sol = EN; const ek = Math.max(0, K - ONCE) * BINA.length * 2 * HANE; SERIT = DONATI.map(([, m, r]) => { const g = Math.min(sol, ek * m / BOY), o = [x, g]; if (g > .02) kutu(V, x, 0, .15, x + g, BOY, .32, r); x += g; sol -= g; return o; }); for (const [a, b, r] of PARK) if (a + r < SERIT[0][0] + SERIT[0][1]) agac(V, a, b, r); return V; };
    let SERIT = [];
    const [p1, u1] = prog(gl, "layout(location=0) in vec3 k;uniform mat4 G;void main(){gl_Position=G*vec4(k,1.);}", "void main(){}");
    const [p2, u2] = prog(gl, "layout(location=0) in vec3 k;layout(location=1) in vec3 n;layout(location=2) in vec3 r;layout(location=3) in vec2 f;uniform mat4 K,G;out vec3 N;out vec3 R;out vec2 F;out vec3 P;out vec4 L;void main(){N=n;R=r;F=f;P=k;L=G*vec4(k+n*.25,1.);gl_Position=K*vec4(k,1.);}",
      `uniform vec3 gunes,sis;uniform highp sampler2DShadow golge;in vec3 N;in vec3 R;in vec2 F;in vec3 P;in vec4 L;out vec4 o;
      float bant(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
      void main(){vec3 c=R;if(F.y>.5&&F.y<2.5){if(F.y>1.5&&P.z>${ONCE * KM}.)c=vec3(.93,.52,.36);vec2 q=vec2(F.x,P.z/${KM}.),w=fwidth(q);float p=bant(fract(q.x),.24,.76,w.x)*bant(fract(q.y),.3,.8,w.y);p=mix(p,.26,smoothstep(.25,.6,max(w.x,w.y)));c=mix(c,vec3(.27,.33,.4),p*.85);}
      vec3 q=L.xyz*.5+.5;float s=0.;vec2 a=1./vec2(textureSize(golge,0));for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(golge,vec3(q.xy+vec2(i,j)*a,q.z-.0006));s/=9.;if(any(greaterThan(abs(L.xy),vec2(1.))))s=1.;
      vec3 M=normalize(N);float d=max(dot(M,gunes),0.)*s;vec3 i=mix(vec3(.46,.5,.58),vec3(.52,.56,.63),M.z*.5+.5)+vec3(1.,.93,.8)*d*(.52/max(.42,gunes.z));
      o=vec4(mix(c*i,sis,smoothstep(190.,400.,length((P.xy-vec2(126.,35.))*vec2(1.,1.15)))),1.);}`);
    const dizi = () => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); }); return { v, b, n: 0 }; }, yukle = (d, V) => { gl.bindBuffer(gl.ARRAY_BUFFER, d.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); d.n = V.length / 11; };
    const A = dizi(), B = dizi(); yukle(A, sabit); sabit.length = 0;
    const GB = Math.min(innerWidth <= 800 ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), gt = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, gt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, GB, GB); for (const [a, b] of [["COMPARE_MODE", "COMPARE_REF_TO_TEXTURE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + a], gl[b]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, gt, 0); gl.drawBuffers([gl.NONE]); gl.enable(gl.DEPTH_TEST);

    const SIS = [.874, .886, .878], kam = { aci: 0, egim: 40, uz: 1 }, not = $(".gy-not", kc); let W, H, alt = 0, is = 0, git = null, cizilen = -1;
    const ciz = () => {
      is = 0; if (!W) return; if (K !== kat) { K = sakin || Math.abs(K - kat) < .01 ? kat : karis(K, kat, .2); iste(); } if (git) { kam.uz = Math.exp(karis(Math.log(kam.uz), Math.log(git), sakin ? 1 : .18)); if (Math.abs(kam.uz / git - 1) < .004) git = null; else iste(); }
      if (cizilen !== K) { yukle(B, degisen()); cizilen = K; }
      const g = gunes(saat), R = 300, isik = carp([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 700, 0, 0, 0, 0, 1], bak([126, 35, 0], g, [0, 0, 1])), hep = () => { for (const d of [A, B]) { gl.bindVertexArray(d.v); gl.drawArrays(gl.TRIANGLES, 0, d.n); } };
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, GB, GB); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p1); gl.uniformMatrix4fv(u1.G, false, isik); hep();
      const a = kam.aci * Math.PI / 180, eg = kam.egim * Math.PI / 180, oran = W / H, tt = Math.tan(14 * Math.PI / 180), uz = Math.max(138 / tt / oran, 82 / tt / (1 - alt)) * kam.uz, z = [-Math.sin(a) * Math.cos(eg), -Math.cos(a) * Math.cos(eg), Math.sin(eg)], e = [126, 38, 8].map((v, i) => v + z[i] * uz), ust = [Math.sin(a) * Math.sin(eg), Math.cos(a) * Math.sin(eg), Math.cos(eg)], ya = uz * .1, uk = uz + 1500;
      const M = carp([1 / tt / oran, 0, 0, 0, 0, 1 / tt, 0, 0, 0, -alt, -(uk + ya) / (uk - ya), -1, 0, 0, -2 * uk * ya / (uk - ya), 0], bak(e, z, ust));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tuval.width, tuval.height); gl.clearColor(...SIS, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p2); gl.uniformMatrix4fv(u2.K, false, M); gl.uniformMatrix4fv(u2.G, false, isik); gl.uniform3fv(u2.gunes, g); gl.uniform3fv(u2.sis, SIS); gl.uniform1i(u2.golge, 0); hep();
      [[60, 35, K * KM + 15], [EN + YOL + 60, 76, 8]].forEach(([x, y, h], i) => { const w = M[3] * x + M[7] * y + M[11] * h + M[15], u = (M[0] * x + M[4] * y + M[8] * h + M[12]) / w, v = (M[1] * x + M[5] * y + M[9] * h + M[13]) / w, g = et[i].offsetWidth / 2 + 6; et[i].style.transform = `translate(${sinir((u + 1) / 2 * W, g, W - g)}px,${sinir((1 - v) / 2 * H, 20, H - 20)}px) translate(-50%,-50%)`; });
    };
    iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const yakinlas = f => { git = sinir((git || kam.uz) * f, .3, 1.5); iste(); }; $$("[data-y]", kc).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1 / 1.5 : 1.5));
    let etkin = false; const pt = new Map(); tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(sinir(e.deltaY, -160, 160) * .0022)); }, { passive: false }); tuval.onpointerleave = () => { etkin = false; };
    tuval.onpointerdown = e => { etkin = true; git = null; tuval.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); }; tuval.onpointerup = tuval.onpointercancel = e => pt.delete(e.pointerId);
    tuval.onpointermove = e => { const o = pt.get(e.pointerId); if (!o) return; if (pt.size === 1) { kam.aci += (e.clientX - o[0]) * .28; kam.egim = sinir(kam.egim + (e.clientY - o[1]) * .18, 14, 85); } else { const d = [...pt].find(([k]) => k !== e.pointerId)[1]; kam.uz = sinir(kam.uz * Math.hypot(o[0] - d[0], o[1] - d[1]) / Math.max(1, Math.hypot(e.clientX - d[0], e.clientY - d[1])), .3, 1.5); } pt.set(e.pointerId, [e.clientX, e.clientY]); iste(); };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; const o = Math.min(devicePixelRatio || 1, 2); tuval.width = W * o; tuval.height = H * o; if (!kam.aci) kam.aci = W < H * 1.2 ? 306 : 334; alt = getComputedStyle(not).position === "absolute" ? sinir((not.offsetHeight - 30) / H, 0, .5) : 0; iste(); };
    if (!sakin) { kat = K = ONCE; kayK.value = ONCE; yaz(); } olc(); new ResizeObserver(olc).observe(tuval); kc.classList.add("hazir");
    // bolum ilk gorundugunde kat 5'ten 10'a cikar
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin) return; const t0 = performance.now(), adim = t => { if (elle) return; const u = sinir((t - t0 - 900) / 4200), k = Math.round(ONCE + 5 * u); if (k !== kat) { kat = k; kayK.value = k; yaz(); iste(); } if (u < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });

  /* ---------- Bos arazi: 2018-2026 arasinda yapilasan yerler ---------- */
  const yy = $(".yy");
  if (yy) yaklas(yy, async () => {
    const gor = $$(".gy-h img", yy), [D] = await Promise.all([veri(yy, "YAPILASMA"), ...gor.map(hazirla)]), tuval = $(".gy-h canvas", yy), c = tuval.getContext("2d"), kayY = $(".yy-y", yy), oY = $("output", yy), ozet = $(".gy-o", yy), cubuk = $$(".yy-b i", yy), kart = $(".yy-c", yy), ciftler = $$("canvas", kart), not = $(".yy-n", kart);
    const EN = D.en, BOY = D.boy, ILK = 2018, SON = 2026, EK = { 2019: "da", 2020: "de", 2021: "de", 2022: "de", 2023: "te", 2024: "te", 2025: "te", 2026: "da" };
    // piksel degeri: 0 isaretsiz, 1 = 2019 ... 8 = 2026
    const r = new Image(); r.src = "data:image/png;base64," + D.yil; await r.decode();
    const P = (() => { const s = Object.assign(document.createElement("canvas"), { width: EN, height: BOY }).getContext("2d"); s.drawImage(r, 0, 0); const h = s.getImageData(0, 0, EN, BOY).data; return Uint8Array.from({ length: EN * BOY }, (_, i) => h[i * 4]); })();
    // kenardan komsu pikseller bir yerdir
    const no = new Int32Array(EN * BOY).fill(-1), YER = [];
    for (let b = 0; b < P.length; b++) if (P[b] && no[b] < 0) {
      const y = { p: [b], n: Array(9).fill(0), x0: EN, y0: BOY, x1: 0, y1: 0 }, k = YER.length; no[b] = k;
      for (let q = 0; q < y.p.length; q++) { const i = y.p[q], x = i % EN, z = i / EN | 0; y.n[P[i]]++; y.x0 = Math.min(y.x0, x); y.x1 = Math.max(y.x1, x + 1); y.y0 = Math.min(y.y0, z); y.y1 = Math.max(y.y1, z + 1); for (const j of [x ? i - 1 : -1, x < EN - 1 ? i + 1 : -1, i - EN, i + EN]) if (j >= 0 && j < P.length && P[j] && no[j] < 0) { no[j] = k; y.p.push(j); } }
      YER.push(y);
    }
    const top = Array(9).fill(0); for (const y of YER) for (let i = 1; i < 9; i++) top[i] += y.n[i] / 100; const enCok = Math.max(...top);
    const kenar = y => {
      if (y.k) return y.k; const p = y.k = new Path2D(), k = no[y.p[0]];
      for (const i of y.p) { const x = i % EN, z = i / EN | 0; if (!x || no[i - 1] !== k) { p.moveTo(x, z); p.lineTo(x, z + 1); } if (x === EN - 1 || no[i + 1] !== k) { p.moveTo(x + 1, z); p.lineTo(x + 1, z + 1); } if (!z || no[i - EN] !== k) { p.moveTo(x, z); p.lineTo(x + 1, z); } if (z === BOY - 1 || no[i + EN] !== k) { p.moveTo(x, z + 1); p.lineTo(x + 1, z + 1); } }
      return p;
    };
    let W, H, O, g = null, hedef = null, is = 0, Y = SON, zemin = 0, secili = -1, etkin = false, tasindi = 0, elle = false, boyali = 0; const surukle = new Map();
    // isaretler yalniz yil degisince yeniden boyanir; o yil eklenenler sari
    const kat = Object.assign(document.createElement("canvas"), { width: EN, height: BOY }), kc = kat.getContext("2d");
    const boya = () => { if (boyali === Y) return; boyali = Y; const kare = kc.createImageData(EN, BOY), px = new Uint32Array(kare.data.buffer), n = Y - ILK; for (const y of YER) for (const i of y.p) if (P[i] <= n) px[i] = P[i] === n ? 0xFF1FD8FF : 0xFF5A14F0; kc.putImageData(kare, 0, 0); };
    const yaz = () => { oY.textContent = Y; const t = top.slice(1, Y - ILK + 1).reduce((a, b) => a + b, 0); ozet.innerHTML = `<small>2018’den bu yana yapılaşan yer</small><b>${tr(t)} hektar</b>`; cubuk.forEach((e, i) => { e.style.height = Math.max(3, top[i + 1] / enCok * 100) + "%"; e.parentNode.className = i + 1 === Y - ILK ? "bu" : i + 1 < Y - ILK ? "" : "sonra"; }); $$("[data-z]", yy).forEach(b => b.setAttribute("aria-pressed", +b.dataset.z === zemin)); };
    const ciz = () => {
      is = 0; if (!W) return;
      if (hedef) { const f = sakin ? 1 : .15; for (const k of "xy") g[k] = karis(g[k], hedef[k], f); g.k = Math.exp(karis(Math.log(g.k), Math.log(hedef.k), f)); if (Math.abs(g.k / hedef.k - 1) < .002 && Math.abs(g.x - hedef.x) < .3 && Math.abs(g.y - hedef.y) < .3) { g = hedef; hedef = null; } else iste(); }
      boya(); c.setTransform(O * g.k, 0, 0, O * g.k, O * (W / 2 - g.x * g.k), O * (H / 2 - g.y * g.k)); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(gor[zemin], 0, 0, EN, BOY);
      // yaklastikca boya saydamlasir, alttaki goruntu secilir
      c.globalAlpha = karis(.88, .42, sinir((g.k - 1.2) / 3)); c.imageSmoothingEnabled = g.k * O < 1.5; c.drawImage(kat, 0, 0); c.globalAlpha = 1;
      if (secili >= 0) { const p = kenar(YER[secili]); c.lineCap = "square"; c.strokeStyle = "#14120F"; c.lineWidth = 5 / g.k; c.stroke(p); c.strokeStyle = "#fff"; c.lineWidth = 2.5 / g.k; c.stroke(p); }
      const y = [2000, 1000, 500, 200].find(m => m / 10 * g.k < Math.min(W * .3, 190)) || 100, u = y / 10 * g.k, x0 = 18, y0 = 26, t = y < 1000 ? y + " m" : y / 1000 + " km";
      c.setTransform(O, 0, 0, O, 0, 0); c.font = "650 13px Archivo, sans-serif"; c.textAlign = "left"; c.lineJoin = "round"; for (const [s, w] of [["#14120F", 5], ["#fff", 2.5]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + u, y0); c.stroke(); } c.strokeStyle = "#14120F"; c.lineWidth = 3; c.strokeText(t, x0, y0 + 19); c.fillStyle = "#fff"; c.fillText(t, x0, y0 + 19);
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const sec = k => {
      secili = k; const y = YER[k], m = y.p.length, a = y.n.map((v, i) => v >= m * .2 ? i + ILK : 0).filter(Boolean), i0 = a[0], i1 = a[a.length - 1], b = Math.max(36, (y.x1 - y.x0) * 1.7, (y.y1 - y.y0) * 1.7), x = (y.x0 + y.x1) / 2 - b / 2, z = (y.y0 + y.y1) / 2 - b / 2, n = m / 100;
      ciftler.forEach((e, i) => { const w = e.width = e.height = Math.round(e.clientWidth * Math.min(devicePixelRatio || 1, 2)) || 320, q = e.getContext("2d"), f = w / b; q.setTransform(f, 0, 0, f, -x * f, -z * f); q.imageSmoothingQuality = "high"; q.drawImage(gor[i], 0, 0, EN, BOY); q.strokeStyle = "#fff"; q.lineWidth = 2.2 * w / 300 / f; q.lineCap = "square"; q.stroke(kenar(y)); });
      not.innerHTML = `<b>${i0 === i1 ? `${i0}’${EK[i0]}` : `${i0}–${i1} arasında`} yapılaştı,</b> ${n < 10 ? tr(n, 1) : tr(n)} hektar`; iste();
    };
    const enAz = () => Math.max(W / EN, H / BOY), EN_YAKIN = 6, icinde = t => { const px = W / 2 / t.k, py = H / 2 / t.k; return { k: t.k, x: sinir(t.x, px, EN - px), y: sinir(t.y, py, BOY - py) }; };
    const yakinlas = (f, e) => { const t = hedef || g, k = sinir(t.k * f, enAz(), EN_YAKIN), q = tuval.getBoundingClientRect(), sx = e ? e.clientX - q.left - W / 2 : 0, sy = e ? e.clientY - q.top - H / 2 : 0; hedef = icinde({ k, x: t.x + sx / t.k - sx / k, y: t.y + sy / t.k - sy / k }); iste(); };
    const yil = v => { Y = v; kayY.value = v; kayY.setAttribute("aria-valuetext", v); yaz(); iste(); };
    kayY.oninput = () => { elle = true; yil(+kayY.value); }; $$("[data-z]", yy).forEach(b => b.onclick = () => { zemin = +b.dataset.z; yaz(); iste(); }); $$("[data-y]", yy).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1.7 : 1 / 1.7));
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(-sinir(e.deltaY, -160, 160) * .0026), e); }, { passive: false });
    tuval.onpointerdown = e => { etkin = true; if (!surukle.size) tasindi = 0; tuval.setPointerCapture(e.pointerId); surukle.set(e.pointerId, e); }; tuval.onpointerup = tuval.onpointercancel = e => { surukle.delete(e.pointerId); }; tuval.onpointerleave = () => { etkin = false; };
    tuval.onpointermove = e => { const o = surukle.get(e.pointerId); if (!o) return; const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY, n = surukle.size; tasindi += Math.hypot(dx, dy); if (tasindi < 5) return; let k = g.k; if (n > 1) { const d = [...surukle].find(([i]) => i !== e.pointerId)[1]; k = sinir(k * Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) / Math.max(1, Math.hypot(o.clientX - d.clientX, o.clientY - d.clientY)), enAz(), EN_YAKIN); } hedef = null; g = icinde({ k, x: g.x - dx / n / k, y: g.y - dy / n / k }); surukle.set(e.pointerId, e); iste(); };
    // parmakla isabet kolay olsun diye 14 ekran pikseli icindeki en yakin isaret secilir
    tuval.onclick = e => {
      if (tasindi >= 5) return; elle = true; const q = tuval.getBoundingClientRect(), x = (e.clientX - q.left - W / 2) / g.k + g.x, y = (e.clientY - q.top - H / 2) / g.k + g.y, R = 14 / g.k; let en = R, k = -1;
      for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(BOY - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(EN - 1, x + R); i++) { const n = j * EN + i, d = Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1)); if (no[n] >= 0 && P[n] <= Y - ILK && d < en) { en = d; k = no[n]; } }
      if (k >= 0) sec(k);
    };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; if (!W) return; O = Math.min(devicePixelRatio || 1, 2); tuval.width = W * O; tuval.height = H * O; g = icinde({ k: enAz(), x: D.bas[0], y: D.bas[1] }); hedef = null; if (secili >= 0) sec(secili); iste(); };
    yaz(); olc(); yy.classList.add("hazir"); sec(no[D.bas[1] * EN + D.bas[0]]); new ResizeObserver(olc).observe(tuval);
    yy.hesap = { YER, top, sec, yil, no }; // denetim icin (uretim/denetim/uydu_ekran.py)
    // bolum ilk gorundugunde yillar 2018'den 2026'ya ilerler
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin || elle) return; const t0 = performance.now(), adim = t => { if (elle) return; const v = Math.round(sinir(ILK + (t - t0 - 500) / 480, ILK, SON)); if (v !== Y) yil(v); if (v < SON) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });

  /* ---------- Cati gunesi: secilen binanin catisina panel dizilir ---------- */
  const ct = $(".ct");
  if (ct) yaklas(ct, async () => {
    let D = await veri(ct, "CATI_YAKIN", "yakin"); const tuval = $(".gy-h canvas", ct), c = tuval.getContext("2d"), kayD = $(".ct-d", ct), oD = $("output", ct), ozet = $(".gy-o", ct), not = $(".ct-n", ct), cubuk = $$(".yy-b i", ct);
    // olculer uretim/cati_site.py ile aynidir: egim, panel, kenar payi, duz catida sira arasi, yuz esigi
    const EN = D.en, BOY = D.boy, EGIM = 18, DUZ = 10, PEN = 1.13, PBOY = 1.76, KW = .44, KENAR = .5, ARA = .5, ESIK = .8, PAY = 1e-6, AY = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
    const ac = (r, a = 0) => { let x = r[a], y = r[a + 1]; const q = [[x / 10, y / 10]]; for (let i = a + 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; q.push([x / 10, y / 10]); } return q; };
    const cizgi = (p, q, kapa) => { p.moveTo(...q[0]); for (let i = 1; i < q.length; i++) p.lineTo(...q[i]); if (kapa) p.closePath(); }, kutu = q => { const x = q.map(a => a[0]), y = q.map(a => a[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
    let BINA, YESIL, DIS, YOL, ADLI; const GOZ = new Map();
    // cizim icin 400 m'lik gozler: yalniz gorunenler boyanir
    const goz = (b, k, f) => { const a = Math.floor((k[0] + k[2]) / 800) + "," + Math.floor((k[1] + k[3]) / 800); if (!GOZ.has(a)) GOZ.set(a, { b: new Path2D(), k: [1e9, 1e9, -1e9, -1e9] }); const g = GOZ.get(a); f(g[b]); g.k = [Math.min(g.k[0], k[0]), Math.min(g.k[1], k[1]), Math.max(g.k[2], k[2]), Math.max(g.k[3], k[3])]; };
    const kur = () => {
      BINA = D.bina.map(r => { const q = ac(r); return { q, k: kutu(q) }; }); GOZ.clear();
      for (const b of BINA) goz("b", b.k, p => cizgi(p, b.q, true));
      YESIL = new Path2D(); DIS = new Path2D(); YOL = new Map(); ADLI = []; D.yesil.forEach(r => cizgi(YESIL, ac(r), true)); DIS.rect(0, 0, EN, BOY); D.sinir.forEach(r => cizgi(DIS, ac(r), true));
      for (const r of D.yol) { const q = ac(r, 2), g = r[0]; if (!YOL.has(g)) YOL.set(g, new Path2D()); cizgi(YOL.get(g), q); if (r[1] >= 0) { let l = 0; const s = q.slice(1).map((p, i) => l += Math.hypot(p[0] - q[i][0], p[1] - q[i][1])), i = s.findIndex(v => v >= l / 2), a = q[i], b = q[i + 1], t = 1 - (s[i] - l / 2) / Math.hypot(b[0] - a[0], b[1] - a[1]); let e = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(e) > Math.PI / 2) e += Math.PI; ADLI.push({ ad: D.ad[r[1]], l, e, g, x: karis(a[0], b[0], t), y: karis(a[1], b[1], t) }); } }
      ADLI.sort((a, b) => b.g - a.g || b.l - a.l);
    };
    kur();

    // en kucuk alanli cevreleyen dikdortgen
    const dortgen = q => {
      const s = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]), yari = l => { const o = []; for (const p of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); }, h = [...yari(s), ...yari([...s].reverse())]; let en = null;
      h.forEach((a, i) => { const b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = [-u[1], u[0]], U = h.map(p => p[0] * u[0] + p[1] * u[1]), V = h.map(p => p[0] * w[0] + p[1] * w[1]), u0 = Math.min(...U), v0 = Math.min(...V), L = Math.max(...U) - u0, B = Math.max(...V) - v0; if (!en || L * B < en.a - 1e-9) en = { a: L * B, u, w, L, B, o: [u0 * u[0] + v0 * w[0], u0 * u[1] + v0 * w[1]] }; });
      return en.L >= en.B ? en : { a: en.a, u: en.w, w: [-en.u[0], -en.u[1]], L: en.B, B: en.L, o: [en.o[0] + en.u[0] * en.L, en.o[1] + en.u[1] * en.L] };
    };
    const yonu = n => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360, eksi = n => [-n[0], -n[1]];
    const yuzler = (q, bicim) => {
      const { o, u, w, L, B } = dortgen(q), P = (a, b) => [o[0] + u[0] * a + w[0] * b, o[1] + u[1] * a + w[1] * b], k = [P(0, 0), P(L, 0), P(L, B), P(0, B)];
      if (bicim === "duz") { const n = [eksi(w), w, u, eksi(u)].reduce((a, b) => { const x = +Math.abs(yonu(a) - 180).toFixed(6), y = +Math.abs(yonu(b) - 180).toFixed(6); return y < x || y === x && yonu(b) < yonu(a) ? b : a; }); return [{ p: k, n }]; }
      const d = bicim === "kirma" ? B / 2 : 0, a = P(d, B / 2), b = P(L - d, B / 2), y = [{ p: [k[0], k[1], b, a], n: eksi(w) }, { p: [k[2], k[3], a, b], n: w }]; if (d) y.push({ p: [k[1], k[2], b], n: u }, { p: [k[3], k[0], a], n: eksi(u) }); return y;
    };
    const ayT = {}; for (const e in D.ay) ayT[e] = D.ay[e].map(a => a.reduce((x, y) => x + y, 0));
    const aylik = (e, y) => { const i = Math.floor(y / 15) % 24, t = y / 15 - Math.floor(y / 15), a = D.ay[e][i], b = D.ay[e][(i + 1) % 24]; return a.map((v, j) => karis(v, b[j], t)); };
    // dikdortgenin (s, u ekseninde) bir dogru parcasina uzakligi
    const uzak = (r, a, b) => {
      let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]]; let kes = true;
      for (const [p, q] of [[-d[0], a[0] - r[0]], [d[0], r[2] - a[0]], [-d[1], a[1] - r[1]], [d[1], r[3] - a[1]]]) { if (!p) { if (q < 0) kes = false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p); } if (kes && t0 <= t1) return 0;
      const l = d[0] * d[0] + d[1] * d[1]; let en = 1e9; for (const p of [a, b]) en = Math.min(en, Math.hypot(Math.max(r[0] - p[0], 0, p[0] - r[2]), Math.max(r[1] - p[1], 0, p[1] - r[3])));
      for (const x of [r[0], r[2]]) for (const y of [r[1], r[3]]) { const t = l ? sinir(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / l) : 0; en = Math.min(en, Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y)); } return en;
    };
    const icte = (q, x, y) => { let i = false; for (let a = 0, b = q.length - 1; a < q.length; b = a++) if (q[a][1] > y !== q[b][1] > y && x < (q[b][0] - q[a][0]) * (y - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) i = !i; return i; };
    const diz = (q, bicim) => {
      const eg = bicim === "duz" ? DUZ : EGIM, enb = Math.max(...ayT[eg]);
      return yuzler(q, bicim).map(({ p, n }) => {
        const yon = yonu(n), a = aylik(eg, yon), top = a.reduce((x, y) => x + y, 0), yuz = { p, n, yon, ay: a, top, panel: [] }; if (top < ESIK * enb) return yuz;
        const u = [n[1], -n[0]], T = z => z.map(v => [v[0] * n[0] + v[1] * n[1], v[0] * u[0] + v[1] * u[1]]), f = T(p), k = T(q), [s0, u0, s1, u1] = kutu(f), sk = alan(p) > 1500 ? 1 : 4, kes = Math.cos(eg * Math.PI / 180);
        const uygun = r => { for (const z of [f, k]) { if (!icte(z, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2)) return false; for (let i = 0; i < z.length; i++) if (uzak(r, z[i], z[(i + 1) % z.length]) < KENAR - PAY) return false; } return true; };
        for (const [x, b] of bicim === "duz" ? [[PEN, PBOY]] : [[PBOY, PEN], [PEN, PBOY]]) { const e = x * kes, ad = e + (bicim === "duz" ? ARA : 0); for (let i = 0; i < sk; i++) for (let j = 0; j < sk; j++) { const l = []; for (let s = s1 - KENAR - e - i * ad / 4; s > s0; s -= ad) for (let v = u0 + KENAR + j * b / 4; v < u1; v += b) { const r = [s, v, s + e, v + b]; if (uygun(r)) l.push(r); } if (l.length > yuz.panel.length) yuz.panel = l; } }
        yuz.panel = yuz.panel.map(r => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(([s, v]) => [s * n[0] + v * u[0], s * n[1] + v * u[1]])); return yuz;
      });
    };
    const alan = q => Math.abs(q.reduce((t, a, i) => { const b = q[(i + 1) % q.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

    let W, H, O, g = null, hedef = null, is = 0, secili = D.bas, bicim = "kirma", dolu = .3, Y = [], oran = 1, etkin = false, tasindi = 0, elle = false; const surukle = new Map();
    // dolu alan mahyadan baslayarak dusulur; paneller sacaktan yukari siralidir
    const kalan = y => Math.round(y.panel.length * (1 - dolu));
    const sonuc = () => { const a = Array(12).fill(0); let n = 0; for (const y of Y) { const k = kalan(y); n += k; y.ay.forEach((v, i) => a[i] += v * k * KW); } return { n, a, top: a.reduce((x, y) => x + y, 0) }; };
    const yuv = (x, b) => tr(Math.round(x / b) * b);
    const yaz = () => {
      const r = sonuc(), b = Math.max(...r.a, 1), z = r.a.indexOf(Math.max(...r.a)), m = r.a.indexOf(Math.min(...r.a)); oD.textContent = "%" + Math.round(dolu * 100); kayD.setAttribute("aria-valuetext", oD.textContent);
      ozet.innerHTML = `<small>Yılda üretilebilecek elektrik</small><b>${r.n ? yuv(r.top, 100) + " kWh" : "Panel sığmıyor"}</b>`;
      not.innerHTML = `<b>${tr(r.n)} panel, ${tr(r.n * KW, 1)} kW.</b> Taban ${tr(alan(BINA[secili].q))} m².` + (r.n ? ` En çok ${AY[z]} ayında ${yuv(r.a[z], 10)}, en az ${AY[m]} ayında ${yuv(r.a[m], 10)} kWh.` : "");
      cubuk.forEach((e, i) => { e.style.height = Math.max(2, r.a[i] / b * 100) + "%"; }); $$("[data-c]", ct).forEach(e => e.setAttribute("aria-pressed", e.dataset.c === bicim));
    };
    const hesapla = () => { Y = diz(BINA[secili].q, bicim); yaz(); iste(); };
    const ciz = () => {
      is = 0; if (!W) return;
      if (hedef) { const f = sakin ? 1 : .15; for (const k of "xy") g[k] = karis(g[k], hedef[k], f); g.k = Math.exp(karis(Math.log(g.k), Math.log(hedef.k), f)); if (Math.abs(g.k / hedef.k - 1) < .002 && Math.abs(g.x - hedef.x) * g.k < .5 && Math.abs(g.y - hedef.y) * g.k < .5) { g = hedef; hedef = null; } else iste(); }
      const px = 1 / g.k, G = [g.x - W / 2 * px, g.y - H / 2 * px, g.x + W / 2 * px, g.y + H / 2 * px], gorunur = k => k[0] < G[2] && k[2] > G[0] && k[1] < G[3] && k[3] > G[1];
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#EFE9DE"; c.fillRect(0, 0, tuval.width, tuval.height); c.setTransform(O * g.k, 0, 0, O * g.k, O * (W / 2 - g.x * g.k), O * (H / 2 - g.y * g.k)); c.lineCap = c.lineJoin = "round";
      c.fillStyle = "#D3DEBF"; c.fill(YESIL); for (const [r, ek] of [["#CFC4B2", 1.6], ["#FFFFFF", 0]]) for (const [w, p] of YOL) { if (w < 5 && g.k < .8 || w < 8 && g.k < .3) continue; c.strokeStyle = r; c.lineWidth = Math.max(w, 1.4 * px) + ek * px; c.stroke(p); }
      c.fillStyle = "#B9AC99"; c.strokeStyle = "#94866F"; c.lineWidth = px; for (const z of GOZ.values()) if (gorunur(z.k)) { c.fill(z.b); if (g.k > 1.2) c.stroke(z.b); }
      c.fillStyle = "#EFE9DEB0"; c.fill(DIS, "evenodd");
      const S = BINA[secili], T = new Path2D(); cizgi(T, S.q, true); c.save(); c.clip(T); for (const y of Y) { const p = new Path2D(); cizgi(p, y.p, true); c.fillStyle = y.panel.length ? "#D9724A" : "#9A5B45"; c.fill(p); c.strokeStyle = "#FBE9DD"; c.lineWidth = Math.min(.35, 1.6 * px); c.stroke(p); } c.restore();
      for (const y of Y) { const n = Math.round(kalan(y) * oran); c.fillStyle = "#1F4FA3"; c.strokeStyle = "#DCE6FA"; c.lineWidth = Math.min(.1, px); for (const p of y.panel.slice(0, n)) { const q = new Path2D(); cizgi(q, p, true); c.fill(q); c.stroke(q); } }
      c.strokeStyle = "#14120F"; c.lineWidth = 2.6 * px; c.stroke(T);
      c.setTransform(O, 0, 0, O, 0, 0); c.textAlign = "center"; c.textBaseline = "middle"; const E = (x, y) => [(x - g.x) * g.k + W / 2, (y - g.y) * g.k + H / 2], yazi = (t, r) => { c.lineWidth = 4; c.strokeStyle = "#FFFFFFE6"; c.strokeText(t, 0, 0); c.fillStyle = r; c.fillText(t, 0, 0); };
      if (g.k < 1.3) { const n = sinir(W * .012, 12, 17); c.font = `650 ${n}px Archivo, sans-serif`; for (const [t, x, y] of D.mah) { const [u, v] = E(x / 10, y / 10), w = c.measureText(t).width / 2; if (u - w < 4 || u + w > W - 4 || v < 14 || v > H - 14) continue; c.setTransform(O, 0, 0, O, O * u, O * v); yazi(t, "#3B352B"); } }
      else { const yer = []; c.font = "600 12.5px Archivo, sans-serif"; const [sx, sy] = E((S.k[0] + S.k[2]) / 2, (S.k[1] + S.k[3]) / 2); yer.push([sx, sy, Math.hypot(S.k[2] - S.k[0], S.k[3] - S.k[1]) / 2 * g.k * .85]); for (const a of ADLI) { if (a.x < G[0] || a.x > G[2] || a.y < G[1] || a.y > G[3]) continue; const w = c.measureText(a.ad).width / 2; if (a.l * g.k < w * 2.1) continue; const [u, v] = E(a.x, a.y); if (u < w * .6 || u > W - w * .6 || yer.some(q => Math.hypot(q[0] - u, q[1] - v) < q[2] + w * .8 + (q[3] === a.ad ? 220 : 0))) continue; yer.push([u, v, w * .8, a.ad]); const s = Math.cos(a.e), i = Math.sin(a.e); c.setTransform(O * s, O * i, -O * i, O * s, O * u, O * v); yazi(a.ad, "#4A4338"); } }
      c.setTransform(O, 0, 0, O, 0, 0); const m = [1000, 500, 200, 100, 50, 20, 10].find(m => m * g.k < Math.min(W * .3, 170)) || 5, u = m * g.k, x0 = 18, y0 = 26, t = m < 1000 ? m + " m" : "1 km"; c.font = "650 13px Archivo, sans-serif"; c.textAlign = "left"; c.lineCap = "butt"; c.strokeStyle = "#14120F"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + u, y0); c.stroke(); c.lineWidth = 3; c.strokeStyle = "#FFFFFFE6"; c.strokeText(t + ", kuzey yukarıda", x0, y0 + 17); c.fillStyle = "#14120F"; c.fillText(t + ", kuzey yukarıda", x0, y0 + 17);
    };
    const iste = () => { if (!is) is = requestAnimationFrame(ciz); };
    const EN_YAKIN = 14, enAz = () => Math.max(W / EN, H / BOY), icinde = t => { const px = W / 2 / t.k, py = H / 2 / t.k; return { k: t.k, x: sinir(t.x, px, EN - px), y: sinir(t.y, py, BOY - py) }; };
    // alt nota binmesin diye secilen bina ortanin biraz ustune alinir
    const odak = () => { const k = BINA[secili].k, z = sinir(Math.min(W, H) * .36 / Math.max(k[2] - k[0], k[3] - k[1]), 2, 7.5); return icinde({ k: z, x: (k[0] + k[2]) / 2, y: (k[1] + k[3]) / 2 + (W < 600 ? 0 : H * .08) / z }); };
    const yakinlas = (f, e) => { const t = hedef || g, k = sinir(t.k * f, enAz(), EN_YAKIN), q = tuval.getBoundingClientRect(), sx = e ? e.clientX - q.left - W / 2 : 0, sy = e ? e.clientY - q.top - H / 2 : 0; hedef = icinde({ k, x: t.x + sx / t.k - sx / k, y: t.y + sy / t.k - sy / k }); iste(); };
    const dur = () => { elle = true; oran = 1; };
    $$("[data-c]", ct).forEach(b => b.onclick = () => { dur(); bicim = b.dataset.c; hesapla(); }); kayD.oninput = () => { dur(); dolu = kayD.value / 100; yaz(); iste(); }; $$("[data-y]", ct).forEach(b => b.onclick = () => yakinlas(b.dataset.y > 0 ? 1.7 : 1 / 1.7));
    tuval.addEventListener("wheel", e => { if (!etkin && !e.ctrlKey) return; e.preventDefault(); yakinlas(Math.exp(-sinir(e.deltaY, -160, 160) * .0026), e); }, { passive: false });
    tuval.onpointerdown = e => { etkin = true; if (!surukle.size) tasindi = 0; tuval.setPointerCapture(e.pointerId); surukle.set(e.pointerId, e); }; tuval.onpointerup = tuval.onpointercancel = e => { surukle.delete(e.pointerId); }; tuval.onpointerleave = () => { etkin = false; };
    tuval.onpointermove = e => { const o = surukle.get(e.pointerId); if (!o) return; const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY, n = surukle.size; tasindi += Math.hypot(dx, dy); if (tasindi < 5) return; let k = g.k; if (n > 1) { const d = [...surukle].find(([i]) => i !== e.pointerId)[1]; k = sinir(k * Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) / Math.max(1, Math.hypot(o.clientX - d.clientX, o.clientY - d.clientY)), enAz(), EN_YAKIN); } hedef = null; g = icinde({ k, x: g.x - dx / n / k, y: g.y - dy / n / k }); surukle.set(e.pointerId, e); iste(); };
    const sec = i => { secili = i; hesapla(); if (g.k < 3) { hedef = odak(); iste(); } };
    // icine dokunulan bina, yoksa 14 ekran pikseli icindeki en yakini
    tuval.onclick = e => {
      if (tasindi >= 5) return; const q = tuval.getBoundingClientRect(), x = (e.clientX - q.left - W / 2) / g.k + g.x, y = (e.clientY - q.top - H / 2) / g.k + g.y, R = 14 / g.k; let en = R, s = -1;
      BINA.forEach(({ q, k }, i) => { if (x < k[0] - R || x > k[2] + R || y < k[1] - R || y > k[3] + R) return; let d = 0; if (!icte(q, x, y)) { d = 1e9; q.forEach((a, j) => { d = Math.min(d, uzak([x, y, x, y], a, q[(j + 1) % q.length])); }); } if (d < en) { en = d; s = i; } }); if (s >= 0) { dur(); sec(s); }
    };
    const olc = () => { W = tuval.clientWidth; H = tuval.clientHeight; if (!W) return; O = Math.min(devicePixelRatio || 1, 2); tuval.width = W * O; tuval.height = H * O; g = odak(); hedef = null; iste(); };
    hesapla(); olc(); new ResizeObserver(olc).observe(tuval); ct.classList.add("hazir");
    // once acilistaki binanin cevresi cizildi; 12 mahallenin tamami arkadan gelir, secili bina korunur
    bekle(ct, async () => { const d = await veri(ct, "CATI"); secili = D.no[secili]; D = d; kur(); iste(); ct.classList.add("tam"); }, "Diğer mahalleler yükleniyor", "kose");
    ct.hesap = { get BINA() { return BINA; }, diz, sec, sonuc, ayT, durum: () => ({ g, secili, bicim, dolu }), ayar: (b, d) => { dur(); bicim = b; dolu = d; hesapla(); } }; // denetim icin (uretim/denetim/cati_ekran.py)
    // bolum ilk gorundugunde paneller sirayla dizilir
    new IntersectionObserver((l, gz) => { if (!l[0].isIntersecting) return; gz.disconnect(); if (sakin || elle) return; const t0 = performance.now(), adim = t => { if (elle) return; oran = sinir((t - t0 - 300) / 1600); iste(); if (oran < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }, { threshold: .45 }).observe(tuval);
  });
})();
