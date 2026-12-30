(() => {
  const $ = (q, k = document) => k.querySelector(q), $$ = (q, k = document) => [...k.querySelectorAll(q)];
  const kok = document.documentElement, sakin = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const sinir = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), karis = (a, b, t) => a + (b - a) * t;

  // Olculer: yerlesim degisince bir kez okunur, kaydirirken yalniz bu dizilere bakilir
  const renkler = $$("[data-zemin]"), olcekler = $$("section"), sahneler = $$(".sahne"), kayanlar = $$("[data-kay]"), yaklas = $(".yaklas");
  const kapak = $(".kapak"), harita = $(".kapak-harita"), kapakAd = $(".kapak-ad"), golge = $(".golge"), cadde = $(".cadde"), serit = $(".cadde-s"), olcum = $$(".cadde-o div").map(e => [...e.children]);
  const yatay = $(".yatay"), yatayR = $(".yatay-r"), yatayD = $(".yatay-d"), yatayAd = $$(".yatay-ad li"), sabitle = matchMedia("(min-width:1001px) and (min-height:600px)"), bas = $("header").offsetHeight;
  let vh = innerHeight, vw = innerWidth, yer = new Map(), son = {}, y = scrollY;
  const olc = () => {
    vh = innerHeight; vw = document.documentElement.clientWidth;
    for (const e of [...renkler, ...kayanlar, yaklas.parentElement, kapak, cadde, yatay]) {
      const t = e.style.transform; e.style.transform = "none";
      const r = e.getBoundingClientRect(); yer.set(e, [r.top + scrollY, r.height]); e.style.transform = t;
    }
    ucur(ucusNo, true); son = {}; iste();
  };

  // Vaziyet plani gezisi: secilen kesit pencereyi dolduracak kadar buyur
  const gezi = $(".gezi"), plan = $(".ucus-p"), kesit = $$(".ucus img[data-q]"), ucus = $(".ucus"), tumu = [ucus.dataset.b, ucus.dataset.alt];
  let ucusNo = 0;
  function ucur(n, sert) {
    ucusNo = n; const k = kesit[n - 1], W = ucus.clientWidth, H = ucus.clientHeight, pw = plan.offsetWidth / 2, ph = plan.offsetHeight / 2;  // plan iki kat buyuk cizilir ki ucarken de keskin kalsin
    const [x, y, w, h] = k ? k.dataset.q.split(",").map(Number) : [0, 0, 1, 1];
    const m = k ? Math.max(W / (w * pw), H / (h * ph)) : Math.min(1, W / pw) * .96;
    const sx = W / 2 - (x + w / 2) * pw * m, sy = H / 2 - (y + h / 2) * ph * m, hepsi = [plan, ...kesit];
    if (sert) hepsi.forEach(e => { e.style.transition = "none"; });
    plan.style.transform = `translate(${sx}px,${sy}px) scale(${m / 2})`;
    for (const e of kesit) {  // kutu, yakinlasmis boyutta; plana gore yeri ve olcegi ayni gecisle degisir
      const [a, b, c, d] = e.dataset.q.split(",").map(Number), em = Math.max(W / (c * pw), H / (d * ph));
      if (sert) { e.style.width = c * pw * em + "px"; e.style.height = d * ph * em + "px"; }
      e.style.transform = `translate(${sx + a * pw * m}px,${sy + b * ph * m}px) scale(${m / em})`;
    }
    if (sert) { plan.offsetHeight; hepsi.forEach(e => { e.style.transition = ""; }); }
    gezi.classList.toggle("yakin", !!k);
    [ucus.dataset.b, ucus.dataset.alt] = k ? [k.dataset.b, k.alt] : tumu;
    if (k) { const i = $(".konum i"), vw_ = W / (pw * m), vh_ = H / (ph * m); i.style.cssText = `left:${(x + w / 2 - vw_ / 2) * 100}%;top:${(y + h / 2 - vh_ / 2) * 100}%;width:${vw_ * 100}%;height:${vh_ * 100}%`; }
  }
  // plan ve kesitler, acilis biter bitmez sirayla yuklenip cozulur; geziye gelindiginde hazir olurlar
  const onYukle = async () => { for (const e of [$("img", plan), ...kesit]) { e.loading = "eager"; await e.decode().catch(() => {}); } };

  const olcekKutu = $("#olcek"), [oAd, oNo] = olcekKutu.children, ilerleme = $("#ilerleme");
  const paydaOku = s => +s.dataset.olcek.replace(/\D/g, "").slice(1);  // "1/25.000" -> 25000
  let payda = 0, paydaHedef = 0, paydaIs = 0;
  const paydaYaz = () => {
    payda = Math.abs(paydaHedef - payda) < Math.max(1, paydaHedef * .004) ? paydaHedef : Math.exp(karis(Math.log(payda), Math.log(paydaHedef), .12));
    const g = payda === paydaHedef ? payda : Math.round(payda / 100) * 100;
    oNo.textContent = "1/" + Math.round(g).toLocaleString("tr-TR");
    paydaIs = payda === paydaHedef ? 0 : requestAnimationFrame(paydaYaz);
  };

  function boya(sert) {
    const cizgi = scrollY + vh * .55;
    let e = renkler[0];
    for (const r of renkler) { const [t] = yer.get(r), c = vw <= 800 && r.dataset.kat && r.closest(".gezi") ? scrollY + vh * .93 : r.classList.contains("sabit") ? scrollY + bas / 2 : cizgi; if (t <= c) e = r; }
    if (e !== son.renk) {
      son.renk = e;
      if (sert) kok.style.transition = "none";
      kok.style.setProperty("--z", e.dataset.zemin); kok.style.setProperty("--y", e.dataset.yazi);
      if (sert) { getComputedStyle(kok).getPropertyValue("--z"); kok.offsetHeight; kok.style.transition = ""; }
      const kat = e.closest(".sahne");
      if (kat && e.dataset.kat) $$(".kat", kat).forEach((k, i) => k.classList.toggle("acik", i <= +e.dataset.kat));
      if (kat === gezi) ucur(+e.dataset.kat, sert);
      const s = e.closest("section"), var_ = s.dataset.ad;
      olcekKutu.classList.toggle("gizli", !var_);
      if (var_) {
        oAd.textContent = var_; oAd.style.fontStretch = s.dataset.gen + "%";
        if (s.dataset.olcek) { paydaHedef = paydaOku(s); payda = payda || paydaHedef; if (!paydaIs) paydaYaz(); }
        else { cancelAnimationFrame(paydaIs); paydaIs = 0; payda = 0; oNo.textContent = ""; }
      }
    }
    ilerleme.style.setProperty("--ilerle", (scrollY / (kok.scrollHeight - vh)).toFixed(4));
  }

  const yatayYaz = i => yatayAd.forEach((e, j) => e.classList.toggle("acik", i === j));
  yatayD.addEventListener("scroll", () => { if (!sabitle.matches) yatayYaz(Math.round(yatayD.scrollLeft / Math.max(1, yatayD.scrollWidth - yatayD.clientWidth) * (yatayAd.length - 1))); }, { passive: true });
  function ciz() {
    // harita, kaydirma konumuna yumusakca yetisir; sayfanin kendi kaydirmasi degistirilmez
    if (y < kapak.offsetHeight) {
      const p = sinir(y / (kapak.offsetHeight - vh * .6));
      harita.style.transform = `scale(${1 + p * p * 1.5 + p * .35})`; golge.style.opacity = p * .35;
      kapakAd.style.transform = `translateY(${-p * vh * .32}px)`; kapakAd.style.opacity = 1 - sinir((p - .45) * 2.4);
    }
    if (vw > 800) for (const e of kayanlar) {
      const [t, h] = yer.get(e), u = (y + vh / 2 - t - h / 2) / vh;
      if (Math.abs(u) < 1.6) e.style.transform = `translate3d(0,${-u * vh * Math.abs(e.dataset.kay) * .8}px,0)`;
    }
    { const [t, h] = yer.get(yaklas.parentElement), u = sinir((y + vh - t) / (vh + h)); yaklas.style.transform = `scale(${1.28 - u * .28})`; }
    if (sabitle.matches) {  // sektor paftalari: her pafta bir sure durur, sonra yana gecer
      const [t, h] = yer.get(yatay), p = sinir((y + bas - t) / (h - vh)), n = yatayAd.length; let f = 0;
      for (let k = 1; k < n; k++) { const x = sinir((p - k / n) / .2 + .5); f += x * x * (3 - 2 * x); }
      yatayR.style.transform = `translate3d(${-f * 100 / n}%,0,0)`; yatayYaz(Math.round(f));
    } else yatayR.style.transform = "";
    const [ct, ch] = yer.get(cadde), cp = sinir((y - ct) / (ch - vh));
    if (y + vh > ct && y < ct + ch) {
      const w = serit.offsetWidth, h = serit.offsetHeight, s = sinir(cp / .74) * CADDE_BOY, z = sinir((cp - .78) / .2), zz = z * z * (3 - 2 * z);
      let i = 1; while (i < EKSEN.length - 1 && EKSEN[i][2] < s) i++;
      const a = EKSEN[i - 1], b = EKSEN[i], t = sinir((s - a[2]) / (b[2] - a[2])), q = t < .5 ? a : b;
      const x0 = karis(a[0], b[0], t) * w, y0 = karis(a[1], b[1], t) * h, k = karis(1, vw * .92 / w, zz);
      const mx = karis(x0, w / 2, zz), my = karis(y0, h / 2, zz);
      serit.style.transform = `translate3d(${vw * .5 - mx * k}px,${vh * karis(.38, .465, zz) - my * k}px,0) scale(${k})`;
      serit.style.setProperty("--tk", 1 / k); cadde.classList.toggle("tum", zz > .5);
      const m = x => x.toLocaleString("tr-TR") + " m";
      (zz > .5 ? [["Tünel’den Taksim’e, tamamı", m(CADDE_BOY)], ["Bina kaplaması", "%56"], ["Ortanca cadde genişliği", "15,5 m"]]
        : [["Tünel’den uzaklık", m(Math.round(s))], ["Bu kesimde bina kaplaması", "%" + q[3]], q[4] ? ["Bu kesimde cadde genişliği", m(q[4])] : ["Cadde genişliği ölçümü 50 m’den sonra başlar", "–"]])
        .forEach((x, j) => x.forEach((v, l) => { if (olcum[j][l].textContent !== v) olcum[j][l].textContent = v; }));
    }
  }
  let is = 0;
  const kare = () => { const h = scrollY; y = sakin || Math.abs(h - y) < .4 || Math.abs(h - y) > vh * 2 ? h : y + (h - y) * .14; ciz(); is = y === h ? 0 : requestAnimationFrame(kare); };
  const iste = () => { boya(); if (!is) is = requestAnimationFrame(kare); };
  addEventListener("scroll", iste, { passive: true }); addEventListener("resize", olc);
  new ResizeObserver(olc).observe(document.body);

  // Gorus alanina girince bir kez
  const go = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add("gor"); go.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
  $$("figure,.buyur,.tez-yelpaze").forEach(e => go.observe(e));

  // Gorseller ekrana gelmeden dort ekran once istenir; yandaki paftalar seritle birlikte
  const erken = k => (k.tagName === "IMG" ? [k] : $$("img", k)).forEach(i => { i.loading = "eager"; });
  const onIzle = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { erken(e.target); onIzle.unobserve(e.target); } }), { rootMargin: "400% 0px" });
  const onBak = () => $$("main img[loading=lazy],.yatay-r").forEach(e => onIzle.observe(e));

  // Isler arasi gecis: hedefin rengi ekrani kaplar, sayfa altta yer degistirir
  const gecis = $("#gecis");
  async function git(id, ekle = true) {
    const h = document.getElementById(id); if (!h) return;
    const varis = () => { h.scrollIntoView({ behavior: "instant" }); y = scrollY; olc(); boya(true); ciz(); };
    if (ekle) history.pushState(null, "", "#" + id);
    if (sakin) varis(); else {
      gecis.style.background = h.dataset.zemin;
      const o = { duration: 520, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" };
      await gecis.animate([{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }], o).finished;
      varis();
      await gecis.animate([{ clipPath: "inset(0)" }, { clipPath: "inset(0 0 100% 0)" }], { ...o, delay: 90 }).finished;
    }
    h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = "none";
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); if (menu.open) menu.close(); git(a.hash.slice(1));
  });
  addEventListener("popstate", () => git(location.hash.slice(1) || "kapak", false));

  // Menu
  const menu = $("#menu");
  const koyuMu = r => { const n = parseInt(r.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 < 140; };
  const menuRenk = r => { menu.style.setProperty("--mz", r); menu.style.setProperty("--my", koyuMu(r) ? "#fff" : "#000"); };
  // menu acilinca gidilebilecek islerin ilk gorselleri istenir
  $("#menu-ac").onclick = () => { menuRenk("#000000"); menu.showModal(); $$("#menu li a").forEach(a => { const g = $(a.hash + " img"); if (g) erken(g); }); };
  $$("#menu li a").forEach(a => { a.onpointerenter = a.onfocus = () => menuRenk(a.dataset.renk); });
  $$("dialog .kapat").forEach(b => b.onclick = () => b.closest("dialog").close());

  $$(".kars").forEach(k => { $("input", k).oninput = e => k.style.setProperty("--p", e.target.value + "%"); });

  // Plan ve modelde ayni yerler
  const yerSec = n => $$(".esle [data-n]").forEach(e => e.classList.toggle("acik", e.dataset.n === n));
  $$(".esle [data-n]").forEach(e => { e.onpointerenter = e.onfocus = e.onclick = () => yerSec(e.dataset.n); });
  $$(".acilar [data-i]").forEach(e => { if (e.tagName === "BUTTON") e.onclick = () => {
    const i = e.dataset.i;
    $$(".acilar .nokta,.acilar polygon").forEach(x => x.classList.toggle("acik", x.dataset.i === i));
    $$(".aci-sec button").forEach(x => x.setAttribute("aria-pressed", x.dataset.i === i));
    $$(".aci-g .kat").forEach((x, j) => x.classList.toggle("acik", j === +i));
  }; });

  // Buyutec: tekerlek, surukleme, iki parmak, cift tiklama, klavye
  const by = $("#buyutec"), alan = $(".alan", by), bi = $("img", by), im = { k: 1, x: 0, y: 0, en: 1 };
  const yaz = () => { bi.style.transform = `translate(${im.x}px,${im.y}px) scale(${im.k})`; };
  const sigdir = () => { const w = alan.clientWidth, h = alan.clientHeight - 56; im.en = im.k = Math.min(w / bi.naturalWidth, h / bi.naturalHeight); im.x = (w - bi.naturalWidth * im.k) / 2; im.y = (h - bi.naturalHeight * im.k) / 2; yaz(); };
  const yak = (f, cx = alan.clientWidth / 2, cy = alan.clientHeight / 2) => { const k = sinir(im.k * f, im.en, Math.max(im.en * 2, 3)); im.x = cx - (cx - im.x) * k / im.k; im.y = cy - (cy - im.y) * k / im.k; im.k = k; if (k === im.en) sigdir(); else yaz(); };
  $$(".buyut").forEach(b => b.onclick = () => { bi.removeAttribute("src"); bi.style.opacity = 0; bi.alt = b.dataset.alt; $("span", by).textContent = b.dataset.alt; bi.classList.toggle("saydam", "saydam" in b.dataset); by.showModal(); bi.onload = () => { sigdir(); bi.style.opacity = 1; }; bi.src = b.dataset.b || (b === ucus && kesit[ucusNo - 1] || $("img", b)).src; });
  alan.addEventListener("wheel", e => { e.preventDefault(); yak(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
  alan.ondblclick = e => im.k > im.en * 1.05 ? sigdir() : yak(3, e.clientX, e.clientY);
  const pt = new Map();
  alan.onpointerdown = e => { alan.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); };
  alan.onpointermove = e => {
    const o = pt.get(e.pointerId); if (!o) return;
    if (pt.size === 1) { im.x += e.clientX - o[0]; im.y += e.clientY - o[1]; yaz(); }
    else { const d = [...pt].find(([k]) => k !== e.pointerId)[1]; yak(Math.hypot(e.clientX - d[0], e.clientY - d[1]) / Math.hypot(o[0] - d[0], o[1] - d[1]), (e.clientX + d[0]) / 2, (e.clientY + d[1]) / 2); }
    pt.set(e.pointerId, [e.clientX, e.clientY]);
  };
  alan.onpointerup = alan.onpointercancel = e => pt.delete(e.pointerId);
  $$("[data-z]", by).forEach(b => b.onclick = () => yak(b.dataset.z > 0 ? 1.6 : 1 / 1.6));
  by.onkeydown = e => { const f = { "+": 1.4, "=": 1.4, "-": 1 / 1.4 }[e.key], d = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (f) yak(f); if (d) { im.x += d[0]; im.y += d[1]; yaz(); e.preventDefault(); } };

  // Tez okuyucu
  const ok = $("#okuyucu"), os = $(".ok-sayfa"), on = $(".ok-no"), ob = $$("nav button", ok);
  const sayfaya = n => { const h = os.children[n - 1]; os.scrollTop = h.offsetTop - os.offsetTop - 12; };
  function tezAc(n) {
    if (!os.children.length) os.innerHTML = Array.from({ length: TEZ_SAYFA }, (_, i) => `<img src="${window.TEZ_IC ? TEZ_IC[i] : `tez/${String(i + 1).padStart(2, "0")}.webp`}" alt="Tez, sayfa ${i + 1}" width="1200" height="1697" loading="lazy" decoding="async">`).join("");
    ok.showModal(); sayfaya(n);
  }
  $$("[data-tez]").forEach(b => b.onclick = () => tezAc(+b.dataset.tez));
  ob.forEach(b => b.onclick = () => sayfaya(+b.dataset.s));
  os.addEventListener("scroll", () => {
    const h = os.children[1].offsetTop - os.children[0].offsetTop, n = sinir(Math.floor((os.scrollTop + os.clientHeight * .4) / h) + 1, 1, TEZ_SAYFA);
    on.textContent = `${n} / ${TEZ_SAYFA}`;
    const a = ob.filter(b => +b.dataset.s <= n).pop(); ob.forEach(b => b.classList.toggle("acik", b === a));
  }, { passive: true });
  // pencere acikken arkadaki sayfa kaymaz
  $$("dialog").forEach(d => new MutationObserver(() => { kok.style.overflow = $("dialog[open]") ? "hidden" : ""; }).observe(d, { attributes: true, attributeFilter: ["open"] }));

  // Acilis: yazi tipi ve harita acildiktan sonra baslar, boylece hareket sirasinda is yapilmaz
  Promise.race([Promise.all([document.fonts.load("700 80px Archivo", "Özberk GÜNERİ"), harita.decode()]).catch(() => {}), new Promise(r => setTimeout(r, 2500))])
    .then(() => requestAnimationFrame(() => requestAnimationFrame(() => { kok.classList.add("hazir"); onBak(); setTimeout(onYukle, 1600); })));

  olc(); boya(true);
  if (location.hash) { const h = document.getElementById(location.hash.slice(1)); if (h) requestAnimationFrame(() => { h.scrollIntoView({ behavior: "instant" }); y = scrollY; olc(); }); }
})();
