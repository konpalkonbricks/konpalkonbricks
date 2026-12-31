/* Semua gerakan halaman: ajakan belanja dan pilihan karakter di pembuka, kartu produk, cara pesan, dan teks berjalan.
   Kalau pengunjung mematikan animasi di perangkatnya, isi tetap tampil lengkap tanpa gerakan. */
const Gerak = (() => {
  const $ = (s) => document.querySelector(s);
  const t = Bahasa.t;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const kursor = matchMedia("(hover: hover) and (pointer: fine)");
  const aman = (x) => String(x).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* Garis potong tiap figur dalam persen tinggi gambar: [leher, pinggang].
     Dipakai untuk memisahkan kepala, badan, dan kaki. Figur baru cukup memakai POTONG_UMUM. */
  const POTONG_UMUM = [45, 70.5];
  const POTONG = {
    azrael: [44, 67.5], bane: [43.5, 69], joker: [43, 71], "killer-moth": [43, 72], "mr-freeze": [35, 60],
    nightwing: [50, 77], penguin: [58, 83.5], "two-face": [48, 70.5], scarecrow: [46, 75.5], "ras-al-ghul": [48.5, 71.5],
  };
  const potong = (id) => POTONG[id] || POTONG_UMUM;
  const gambar = (id) => `assets/figur/${id}.webp`;

  // Kepala figur di dalam lingkaran, dipusatkan dari garis lehernya.
  const muka = (el, id) => el.style.setProperty("--n", potong(id)[0] - 13);
  document.querySelectorAll("[data-muka]").forEach((el) => muka(el, el.dataset.muka));

  // Tiga irisan gambar yang sama. Sedikit bertumpuk supaya tidak ada celah saat sudah menyatu.
  function pasangPotong(wadah, id) {
    const [leher, pinggang] = potong(id);
    wadah.querySelector(".puncak").style.clipPath = `inset(-20% -20% ${100 - leher - 0.3}% -20%)`;
    wadah.querySelector(".badan").style.clipPath = `inset(${leher}% -20% ${100 - pinggang - 0.3}% -20%)`;
    wadah.querySelector(".kaki").style.clipPath = `inset(${pinggang}% -20% -20% -20%)`;
  }

  /* ---------- Pembuka: pilih karakter ---------- */
  const hero = $("#hero"), pentas = $("#pentas"), dunia = $("#dunia"), rel = $("#rel"), info = $("#hero-info"), belanja = $("#belanja");
  // Hanya karakter yang sudah ada fotonya. Urutannya diacak setiap halaman dibuka, yang paling kiri tampil pertama.
  // Kalau karakternya lebih banyak dari MAKS_COVER, tiap dibuka yang tampil bergantian secara acak.
  const MAKS_COVER = 17;
  const TOKOH = PRODUK.filter((p) => !p.segera && p.warna);
  for (let i = TOKOH.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [TOKOH[i], TOKOH[j]] = [TOKOH[j], TOKOH[i]];
  }
  TOKOH.splice(MAKS_COVER);
  let kini = 0, sudahPilih = false, jamOtomatis = 0, permintaan = 0;

  // Judul dipecah per huruf supaya bisa melompat saat kepala figur terpasang.
  const h1 = $("h1");
  h1.setAttribute("aria-label", h1.textContent.trim());
  h1.querySelectorAll("span").forEach((kata) => {
    kata.setAttribute("aria-hidden", "true");
    kata.innerHTML = [...kata.textContent].map((c) => c === " " ? " " : `<i>${c}</i>`).join("");
  });
  const huruf = [...h1.querySelectorAll("i")];

  function gambarInfo() {
    const p = TOKOH[kini];
    info.innerHTML = `<p class="hero-nama">${aman(p.nama)}</p>
      <div class="beli"><strong>Rp${p.harga.toLocaleString("id-ID")}</strong><button class="tombol balik" type="button" data-ke="${p.id}" aria-label="${t("See it: {nama}", { nama: aman(p.nama) })}">${t("See it")}${ikon("panah")}</button></div>`;
  }
  function gambarRel() {
    rel.innerHTML = TOKOH.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="${i === kini}" aria-label="${t("Show {nama}", { nama: aman(p.nama) })}"
      style="--w:${p.warna[0]}"><i class="muka"><img src="${gambar(p.id)}" alt="" width="720" height="744"></i></button>`).join("");
    rel.querySelectorAll(".muka").forEach((el, i) => muka(el, TOKOH[i].id));
  }
  function tandaiRel() {
    rel.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", i === kini));
    const b = rel.children[kini];
    // Hanya rel-nya yang digulir, bukan halamannya.
    rel.scrollTo({ left: b.offsetLeft - (rel.clientWidth - b.offsetWidth) / 2, behavior: tenang.matches ? "auto" : "smooth" });
  }
  function warnai(p) {
    hero.dataset.tokoh = p.id;
    hero.style.setProperty("--latar", p.warna[0]);
    hero.style.setProperty("--teks", p.warna[1]);
    hero.style.setProperty("--alas", p.warna[2]);
  }
  function figurBaru(id) {
    const el = document.createElement("div");
    el.className = "figur";
    el.innerHTML = ["kaki", "badan", "puncak"].map((k) => `<div class="irisan ${k}"><img src="${gambar(id)}" alt="" width="720" height="744"></div>`).join("");
    pasangPotong(el, id);
    return el;
  }
  const JATUH = "cubic-bezier(.5,0,.85,.6)";
  // Kaki, badan, lalu kepala jatuh dari atas. Tiap bagian memantul kecil saat menempel.
  function rakit(el, tunda) {
    ["kaki", "badan", "puncak"].forEach((k, i) => {
      el.querySelector("." + k).animate([
        { transform: `translateY(-${95 + i * 12}%) rotate(${[-7, 6, -9][i]}deg)`, opacity: 0, easing: JATUH },
        { opacity: 1, offset: 0.2, easing: JATUH },
        { transform: "translateY(1.6%) rotate(0)", opacity: 1, offset: 0.68, easing: "ease-out" },
        { transform: "translateY(-2.2%)", offset: 0.83, easing: "ease-in" },
        { transform: "none", opacity: 1 },
      ], { duration: 430, delay: tunda + i * 130, fill: "backwards" });
    });
    const bentur = tunda + 260 + 290; // saat kepala menempel
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.035,.95)", offset: 0.3 }, { transform: "scale(.99,1.015)", offset: 0.65 }, { transform: "scale(1)" }],
      { duration: 360, delay: bentur, easing: "ease-out" });
    pentas.querySelector(".alas").animate([{ transform: "none" }, { transform: "translateY(7px)", offset: 0.3 }, { transform: "none" }], { duration: 320, delay: bentur, easing: "ease-out" });
    const tengah = (huruf.length - 1) / 2;
    huruf.forEach((h, i) => h.animate([{ transform: "none" }, { transform: "scaleY(1.13)", offset: 0.35 }, { transform: "scaleY(.97)", offset: 0.7 }, { transform: "none" }],
      { duration: 420, delay: bentur + Math.abs(i - tengah) * 26, easing: "ease-out" }));
    // Tombol Shop now ikut membal supaya mata kembali ke sana setiap karakter berganti.
    belanja.animate([{ transform: "none" }, { transform: "translateY(5px) scale(1.012,.97)", offset: 0.28 }, { transform: "translateY(-6px) scale(.996,1.015)", offset: 0.6 }, { transform: "none" }],
      { duration: 460, delay: bentur + 60, easing: "ease-out" });
  }
  function bongkar(el) {
    [["kaki", "-70%,30%", -28], ["badan", "85%,-6%", 24], ["puncak", "-55%,-70%", -40]].forEach(([k, arah, putar]) =>
      el.querySelector("." + k).animate({ transform: `translate(${arah}) rotate(${putar}deg)`, opacity: 0 }, { duration: 300, easing: "cubic-bezier(.3,0,.7,.4)", fill: "forwards" }));
    setTimeout(() => el.remove(), 310);
  }
  async function tampilkan(i) {
    const ke = (i + TOKOH.length) % TOKOH.length, ini = ++permintaan;
    if (ke === kini) return;
    const siap = new Image(); siap.src = gambar(TOKOH[ke].id);
    try { await siap.decode(); } catch { /* tetap lanjut, gambarnya menyusul */ }
    if (ini !== permintaan) return; // sudah memilih yang lain
    kini = ke;
    const p = TOKOH[kini], baru = figurBaru(p.id);
    const lama = [...pentas.querySelectorAll(".figur:not(.pergi)")];
    tandaiRel(); warnai(p); gambarInfo();
    if (tenang.matches) { lama.forEach((x) => x.remove()); dunia.replaceChildren(); pentas.append(baru); return; }
    lama.forEach((x) => { x.classList.add("pergi"); bongkar(x); });
    pentas.append(baru);
    rakit(baru, 90);
    // Warna baru menyebar dari kaki figur.
    const a = pentas.getBoundingClientRect(), b = hero.getBoundingClientRect();
    const x = a.left + a.width / 2 - b.left, y = a.bottom - b.top - a.height * 0.08;
    const jauh = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y));
    const lapis = document.createElement("div");
    lapis.className = "lapis"; lapis.style.setProperty("--latar", p.warna[0]); lapis.dataset.tokoh = p.id;
    dunia.append(lapis);
    lapis.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${jauh}px at ${x}px ${y}px)`] }, { duration: 620, easing: "cubic-bezier(.35,0,.15,1)" })
      .finished.then(() => { while (dunia.firstChild !== lapis) dunia.firstChild.remove(); }, () => {});
    info.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 330, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  }

  // Berganti sendiri sampai pengunjung memilih, dan hanya selama pembukanya terlihat.
  let terlihat = true;
  new IntersectionObserver(([e]) => { terlihat = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] }).observe(hero);
  function berhentiOtomatis() { sudahPilih = true; clearInterval(jamOtomatis); }
  function mulaiOtomatis() {
    if (tenang.matches) return;
    jamOtomatis = setInterval(() => {
      if (terlihat && !document.hidden && !document.querySelector("dialog[open]") && !info.matches(":hover")) tampilkan(kini + 1);
    }, 4600);
  }
  rel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    berhentiOtomatis(); tampilkan(Number(b.dataset.i));
  });
  hero.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) berhentiOtomatis(); });
  info.addEventListener("click", berhentiOtomatis);
  // Geser figur ke kiri atau kanan untuk mengganti karakter.
  let awalX = null;
  pentas.addEventListener("pointerdown", (e) => { awalX = e.clientX; });
  addEventListener("pointerup", (e) => {
    if (awalX === null) return;
    const d = e.clientX - awalX; awalX = null;
    if (Math.abs(d) > 40) { berhentiOtomatis(); tampilkan(kini + (d < 0 ? 1 : -1)); }
  });
  addEventListener("pointercancel", () => { awalX = null; });

  // Kedalaman: figur dan judul bergeser tipis berlawanan arah mengikuti kursor.
  if (kursor.matches && !tenang.matches) {
    let tx = 0, ty = 0, x = 0, y = 0, jalan = false;
    const langkah = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      hero.style.setProperty("--px", x.toFixed(4)); hero.style.setProperty("--py", y.toFixed(4));
      jalan = Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
      if (jalan) requestAnimationFrame(langkah);
    };
    const arah = (a, b) => { tx = a; ty = b; if (!jalan) { jalan = true; requestAnimationFrame(langkah); } };
    hero.addEventListener("pointermove", (e) => arah(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
    hero.addEventListener("pointerleave", () => arah(0, 0));
  }

  warnai(TOKOH[kini]); gambarRel(); gambarInfo();
  const pertama = figurBaru(TOKOH[kini].id);
  pentas.append(pertama);
  if (!tenang.matches) {
    const tengah = (huruf.length - 1) / 2;
    huruf.forEach((h, i) => h.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1.08)", offset: 0.7 }, { transform: "none" }],
      { duration: 620, delay: 60 + Math.abs(i - tengah) * 34, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
    rakit(pertama, 480);
  }
  mulaiOtomatis();

  /* ---------- Kartu produk ---------- */
  function kartu(el, id) {
    if (!kursor.matches || tenang.matches) return;
    const foto = el.querySelector(".foto"); if (!foto || !id) return;
    // Figur tanpa latar baru dimuat saat kartunya didekati kursor.
    el.addEventListener("pointerenter", () => {
      if (el.closest(".diam") || el.dataset.muat) return;
      el.dataset.muat = 1;
      const g = new Image(); g.alt = ""; g.className = "timbul"; g.src = gambar(id);
      g.decode().catch(() => {}).then(() => { foto.after(g); g.getBoundingClientRect(); el.classList.add("siap"); });
    });
    el.addEventListener("pointermove", (e) => {
      if (el.closest(".diam")) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", ((x - 0.5) * 13).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
      el.style.setProperty("--kx", (x * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); });
  }

  /* ---------- Tambah ke keranjang ----------
     Karakternya menciut di tempat, melompat ke tombol keranjang, lalu muncul lagi di tempat semula.
     Di kartu, fotonya ditutup sebentar dengan alas kosong supaya karakternya benar-benar terlihat pergi. */
  // Letak figur di dalam fotonya: [kiri, atas] dalam persen. Lebarnya selalu 70,3% lebar foto.
  // Figur baru tanpa isian memakai LETAK_UMUM.
  const LETAK_UMUM = [15, 7];
  const LETAK = {
    robin: [15.6, 5], nightwing: [14.4, 5], joker: [15, 8.1], "harley-quinn": [15, 5.6], scarecrow: [15, 6.9], "mad-hatter": [15, 8.1],
    "killer-moth": [15, 8.1], "two-face": [15, 4.4], "mr-freeze": [12.5, 18.1], penguin: [14.4, 6.3], bane: [14.4, 9.4], "killer-croc": [15.6, 9.4],
    catwoman: [15, 3.8], azrael: [16.3, 11.9], "professor-pyg": [14.4, 9.4], "ras-al-ghul": [14.4, 5.6], "hugo-strange": [15, 8.1],
  };
  const ALAS = "assets/foto/alas-kosong.webp";
  if (!tenang.matches) addEventListener("load", () => { new Image().src = ALAS; }, { once: true });
  const buatGambar = async (src, kelas) => {
    const g = new Image(); g.alt = ""; g.className = kelas; g.src = src;
    try { await g.decode(); } catch { /* tetap lanjut */ }
    return g;
  };
  const membal = () => $("#buka-keranjang").animate([{ transform: "none" }, { transform: "scale(1.18) rotate(-4deg)", offset: 0.3 }, { transform: "scale(.95)", offset: 0.65 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  const muncul = (el) => el.animate([
    { transform: "scale(0)", easing: "cubic-bezier(.2,.7,.4,1)" },
    { transform: "scale(1.06,1.16)", offset: 0.45, easing: "ease-in-out" },
    { transform: "scale(1.04,.93)", offset: 0.7, easing: "ease-in-out" },
    { transform: "none" }], { duration: 400 }).finished;
  // r = kotak gambar figur di layar. Selesai saat figurnya sampai di keranjang.
  async function lempar(g, r, susulan) {
    const b = $("#buka-keranjang").getBoundingClientRect(), tinggi = r.width * 744 / 720;
    g.style.width = r.width + "px"; g.style.left = r.left + "px"; g.style.top = r.top + "px";
    document.body.append(g);
    const dx = b.left + b.width / 2 - r.left - r.width / 2, dy = b.top + b.height / 2 - r.top - tinggi / 2;
    const k = Math.min(0.5, 110 / r.width);
    try {
      await g.animate([
        susulan ? { transform: `scale(${k * 0.5})`, opacity: 0 } : { transform: "none", easing: "ease-out" },
        ...(susulan ? [] : [{ transform: "scale(1.07,.9)", offset: 0.12, easing: "cubic-bezier(.5,0,.6,1)" }]),
        { transform: `translateY(-14px) scale(${k}) rotate(-8deg)`, opacity: 1, offset: 0.42, easing: "cubic-bezier(.4,0,.7,.6)" },
        { transform: `translate(${dx * 0.5}px,${dy * 0.62 - 40}px) scale(${k * 0.85}) rotate(8deg)`, offset: 0.72, easing: "cubic-bezier(.3,.4,.8,.8)" },
        { transform: `translate(${dx}px,${dy}px) scale(${k * 0.28}) rotate(24deg)`, opacity: 1 },
      ], { duration: 600, fill: "forwards" }).finished;
    } catch { /* animasinya dibatalkan */ }
    g.remove(); membal();
  }
  const giliran = new WeakMap(); // Add ditekan beberapa kali: munculnya menunggu lemparan yang terakhir
  const gilirBaru = (el) => { giliran.set(el, (giliran.get(el) || 0) + 1); return giliran.get(el); };

  async function dariKartu(id, el) {
    const foto = el.querySelector(".foto"), f = foto.querySelector("img").getBoundingClientRect(), [x, y] = LETAK[id] || LETAK_UMUM;
    const ini = gilirBaru(el), susulan = el.classList.contains("pergi");
    const melayang = () => { const m = el.querySelector(".timbul"); return m && kursor.matches && el.matches(".grid:not(.diam) .siap:hover") ? m : null; };
    const m = melayang(), a = m && m.getBoundingClientRect();
    const r = a ? { left: a.left, top: a.top, width: a.width } : { left: f.left + f.width * x / 100, top: f.top + f.height * y / 100, width: f.width * 0.703 };
    const [g, alas] = await Promise.all([buatGambar(gambar(id), "terbang"), buatGambar(ALAS, "alas-kosong")]);
    foto.querySelectorAll(".alas-kosong, .muncul").forEach((n) => n.remove());
    foto.append(alas); el.classList.add("pergi");
    await lempar(g, r, susulan);
    if (ini !== giliran.get(el)) return;
    let ganti = melayang();
    el.classList.remove("pergi");
    if (!ganti) {
      ganti = await buatGambar(gambar(id), "muncul");
      if (ini !== giliran.get(el)) return;
      ganti.style.left = x + "%"; ganti.style.top = y + "%";
      foto.append(ganti);
    }
    try { await muncul(ganti); await (ini === giliran.get(el) && alas.animate([{ opacity: 1 }, { opacity: 0 }], 90).finished); } catch { /* kartunya digambar ulang */ }
    if (ini !== giliran.get(el)) return;
    alas.remove(); if (ganti.classList.contains("muncul")) ganti.remove();
  }
  async function terbang(id, dari) {
    if (tenang.matches) return;
    const el = dari?.closest(".kartu");
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.bottom > 80 && r.top < innerHeight - 60) { dariKartu(id, el); return; }
    }
    // Kartunya tidak terlihat (misalnya dari jendela detail): figurnya berangkat dari tengah layar.
    const w = Math.min(260, innerWidth * 0.6);
    lempar(await buatGambar(gambar(id), "terbang"), { left: (innerWidth - w) / 2, top: innerHeight / 2 - w / 2, width: w }, true);
  }

  /* ---------- Cara pesan: satu bagian terpasang tiap langkah ---------- */
  const rakitan = $("#rakit"), butir = [...rakitan.querySelectorAll("li")];
  pasangPotong(rakitan, "joker");
  const bertumpuk = matchMedia("(max-width:860px),(max-aspect-ratio:6/5)"); // sama dengan di style.css
  const keLangkah = (n) => {
    rakitan.dataset.l = n;
    butir.forEach((li, i) => li.classList.toggle("aktif", i === n - 1));
  };
  if (tenang.matches) { keLangkah(4); butir.forEach((li) => li.classList.add("aktif")); } else {
    // Langkah aktif = langkah terakhir yang sudah melewati garis baca di layar.
    let menunggu = false;
    const ukur = () => {
      menunggu = false;
      const garis = innerHeight * (bertumpuk.matches ? 0.8 : 0.62);
      let n = 0;
      butir.forEach((li, i) => { if (li.firstElementChild.getBoundingClientRect().top < garis) n = i + 1; });
      if (String(n) !== rakitan.dataset.l) keLangkah(n);
    };
    const minta = () => { if (!menunggu) { menunggu = true; requestAnimationFrame(ukur); } };
    addEventListener("scroll", minta, { passive: true }); addEventListener("resize", minta);
    ukur();
  }

  /* ---------- Teks berjalan: ikut lebih cepat saat halaman digulir ---------- */
  const pita = $(".pita .jalan");
  if (!tenang.matches) {
    let lama = scrollY, laju = 1, jalan = false;
    const reda = () => {
      laju += (1 - laju) * 0.06;
      const g = pita.getAnimations()[0]; if (g) g.playbackRate = laju;
      if (Math.abs(laju - 1) > 0.02) requestAnimationFrame(reda); else { if (g) g.playbackRate = 1; laju = 1; jalan = false; }
    };
    addEventListener("scroll", () => {
      const d = Math.abs(scrollY - lama); lama = scrollY;
      laju = Math.min(6, laju + d / 60);
      if (!jalan) { jalan = true; requestAnimationFrame(reda); }
    }, { passive: true });
  }

  /* ---------- Nama besar di kaki halaman ---------- */
  const besar = $("#nama-besar");
  besar.setAttribute("aria-label", besar.textContent);
  besar.innerHTML = [...besar.textContent].map((c, i) => c === " " ? " " : `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join("");
  new IntersectionObserver(([e]) => besar.classList.toggle("tampil", e.isIntersecting), { threshold: 0.3 }).observe(besar);

  return { kartu, terbang, segarkan() { gambarRel(); gambarInfo(); } };
})();
