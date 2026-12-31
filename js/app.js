{
  const $ = (s) => document.querySelector(s);
  const rp = (n) => "Rp" + n.toLocaleString("id-ID");
  const aman = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const t = Bahasa.t; // t("English text") = teks sesuai bahasa yang dipilih, lihat js/bahasa.js
  const cariProduk = (id) => PRODUK.find((p) => p.id === id);
  const nama = (id) => cariProduk(id).nama;

  /* ---------- Koleksi ---------- */
  // Tiap karakter punya warna sendiri (isian "warna" di config.js). Yang belum punya memakai warna netral.
  const warna = (p) => { const [w, k] = p.warna || ["#123f32", "#fbe9d2"]; return `style="--w:${w};--t:${k}"`; };
  let jalur = [], kata = "";
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");

  const beli = (p) => `<div class="beli"><strong>${rp(p.harga)}</strong>${p.habis
    ? `<button class="tombol balik" type="button" disabled>${t("Sold out")}</button>`
    : `<button class="tombol balik" type="button" data-tambah="${p.id}" aria-label="${t("Add {nama} to cart", { nama: aman(p.nama) })}"><span>${t("Add")}</span>${ikon("tambah")}</button>`}</div>`;
  const stiker = (c) => {
    const [atas, bawah = ""] = t(c.join("|")).split("|");
    return `<div class="stiker"><svg aria-hidden="true"><use href="#i-stiker"/></svg><span><b>${aman(atas)}</b> ${aman(bawah)}</span></div>`;
  };

  const kartu = (p) => `
    <article class="kartu ${p.segera ? "segera" : ""}" data-id="${p.id}" ${warna(p)}>
      ${p.segera
        ? `<div class="foto"><img src="assets/figur/segera.webp" alt="" width="720" height="744" loading="lazy"></div>`
        : `<button class="foto" type="button" data-detail="${p.id}" aria-label="${t("View {nama}", { nama: aman(p.nama) })}">
        <img src="assets/foto/${p.id}.webp" alt="" width="960" height="960" loading="lazy">
      </button>`}${stiker(p.stok ? ["In", "stock"] : ["Pre", "order"])}
      <div class="info">
        <h3>${aman(p.nama)}</h3>
        ${p.segera ? `<div class="beli">${p.harga ? `<strong>${rp(p.harga)}</strong>` : ""}<span>${t("Coming soon")}</span></div>` : beli(p)}
      </div>
    </article>`;

  /* Saat kartu disentuh kursor, stiker keluar dari pojok foto lalu menyelip ke belakangnya.
     Satu animasi diputar maju/mundur, jadi tetap mulus walau kursor cepat berpindah. */
  function pasangStiker(el) {
    const st = el.querySelector(".stiker");
    if (!st || tenang.matches) return;
    const gerak = st.animate([
      { transform: "translate(0,0) rotate(0)", zIndex: 3, easing: "cubic-bezier(.3,0,.4,1)" },
      { transform: "translate(46%,-52%) rotate(50deg)", zIndex: 3, offset: 0.45 },
      { transform: "translate(46%,-52%) rotate(50deg)", zIndex: 0, offset: 0.4501, easing: "cubic-bezier(.4,0,.2,1)" },
      { transform: "translate(-70%,62%) rotate(-30deg)", zIndex: 0 },
    ], { duration: 460, fill: "both" });
    gerak.pause();
    const main = (laju) => { gerak.playbackRate = laju; gerak.play(); };
    const mundur = () => { if (gerak.currentTime > 0) main(-1.25); };
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !el.closest(".diam")) main(1); });
    el.addEventListener("pointerleave", mundur);
    el.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) main(1); });
    el.addEventListener("focusout", mundur);
  }

  function gambarGrid() {
    const q = kata.trim().toLowerCase(), g = jalur.join("/");
    const cocok = PRODUK.filter((p) => (!g || (p.grup + "/").startsWith(g + "/")) &&
      (!q || `${p.nama} ${p.grup}`.toLowerCase().includes(q)))
      .sort((a, b) => Boolean(a.segera) - Boolean(b.segera));
    $("#grid").innerHTML = cocok.map(kartu).join("");
    $("#grid").querySelectorAll(".kartu").forEach((el) => {
      pasangStiker(el);
      if (!el.classList.contains("segera")) Gerak.kartu(el, el.dataset.id);
    });
    // Folder yang memang belum berisi produk dibedakan dari pencarian yang tidak ketemu.
    const belumIsi = g && !PRODUK.some((p) => (p.grup + "/").startsWith(g + "/"));
    $("#kosong").hidden = cocok.length > 0;
    $("#kosong").textContent = belumIsi ? t("{folder} minifigures are coming soon.", { folder: jalur[jalur.length - 1] })
      : t("No characters match that. Try another word or pick a different folder.");
    // Hanya karakter yang fotonya sudah ada yang dihitung.
    const ada = cocok.filter((p) => !p.segera).length;
    const jumlahnya = belumIsi || (cocok.length && !ada) ? t("Coming soon") : t(ada === 1 ? "{n} character" : "{n} characters", { n: ada });
    gantiJumlah(jumlahnya.replace(/^(\d*) ?(.+)$/, (_, n, kata) => `${n && `<b>${n}</b> `}<span>${kata}</span>`));
  }
  /* Jumlah di samping judul: yang lama memudar turun, yang baru muncul dari atas, selama dan sehalus pergantian
     produknya. Yang tidak berubah tetap diam. lamaJumlah 0 = langsung diganti (misalnya saat ganti bahasa). */
  const LAJU_GANTI = "cubic-bezier(.45,.05,.2,1)";
  let lamaJumlah = 0;
  function gantiJumlah(html) {
    const cip = $("#cip"), waktu = { duration: lamaJumlah, easing: LAJU_GANTI };
    const bagian = () => ["b", "span"].map((x) => cip.querySelector(`:scope>${x}:not(.lewat)`));
    const lama = bagian().map((el) => el && { el, x: el.offsetLeft, y: el.offsetTop, teks: el.textContent, gaya: getComputedStyle(el), lebar: cip.offsetWidth })
      .map((o) => o && { ...o, pudar: o.gaya.opacity, turun: o.gaya.transform === "none" ? 0 : new DOMMatrix(o.gaya.transform).m42 });
    const lewat = [...cip.querySelectorAll(".lewat")];
    cip.innerHTML = html;
    if (!lamaJumlah || tenang.matches) return;
    cip.append(...lewat);
    const lebar = cip.offsetWidth, lebarLama = (lama[0] || lama[1])?.lebar;
    if (lebarLama && lebarLama !== lebar) cip.animate([{ width: lebarLama + "px" }, { width: lebar + "px" }], waktu);
    bagian().forEach((baru, i) => {
      const o = lama[i];
      if (o && baru && o.teks === baru.textContent && o.pudar === "1") return;
      const jarak = (o?.el || baru)?.tagName === "B" ? 0.42 : 0.9; // dalam em: angkanya jauh lebih besar daripada tulisannya
      if (o) {
        o.el.classList.add("lewat"); o.el.setAttribute("aria-hidden", "true");
        o.el.style.left = o.x + "px"; o.el.style.top = o.y + "px";
        cip.append(o.el);
        o.el.animate([{ opacity: o.pudar, transform: `translateY(${o.turun}px)` }, { opacity: 0, offset: 0.6 }, { opacity: 0, transform: `translateY(${jarak}em)` }], { ...waktu, fill: "forwards" })
          .onfinish = () => o.el.remove();
      }
      baru?.animate([{ opacity: 0, transform: `translateY(${-jarak}em)` }, { opacity: 0, offset: 0.22 }, { opacity: 1, transform: "none" }], waktu);
    });
  }

  /* Picker bertingkat, dibangun dari FOLDER dan isian "grup" di config.js */
  const anak = (awal) => [...new Set([...FOLDER, ...PRODUK.map((p) => p.grup)].map((g) => g.split("/"))
    .filter((g) => awal.every((x, i) => g[i] === x)).map((g) => g[awal.length]).filter(Boolean))];
  let terbuka = new Set([""]); // folder yang sub foldernya sedang tampil
  function gambarPilih() {
    const tingkat = [], kini = new Set();
    for (let d = 0; d <= jalur.length; d++) {
      const pilihan = anak(jalur.slice(0, d));
      if (!pilihan.length) break;
      const tombol = (label, nilai, aktif) => `<button type="button" data-d="${d}" data-n="${aman(nilai)}" aria-pressed="${aktif}">${aman(label)}</button>`;
      const induk = jalur.slice(0, d).join("/");
      kini.add(induk);
      tingkat.push(`<div class="tingkat ${terbuka.has(induk) ? "" : "baru"}" data-d="${d}">` +
        (d ? "" : tombol(t("All"), "", !jalur.length)) +
        pilihan.map((n) => tombol(n, n, jalur[d] === n)).join("") + "</div>");
    }
    terbuka = kini;
    $("#filter").innerHTML = tingkat.join("");
    // Sub folder dimulai tepat di bawah folder yang sedang dibuka.
    document.querySelectorAll("#filter .tingkat").forEach((t) => {
      const induk = t.previousElementSibling?.querySelector("[aria-pressed=true]");
      if (induk) t.style.setProperty("--geser", induk.offsetLeft - $("#filter .tingkat").offsetLeft + "px");
    });
  }
  /* Pindah folder: produk lama bergeser keluar ke kiri, produk folder baru menyusul dari kanan.
     Produk lama dipindah ke "hantu" yang menghapus dirinya sendiri, jadi klik cepat tetap mulus. */
  let gerakan = [];
  function pindahFolder(gambar, durasi = 750) {
    if (tenang.matches) { gambar(); return; }
    const panggung = $("#panggung"), lembar = $("#lembar");
    const lama = panggung.getBoundingClientRect();
    const { m41: x, m42: y } = new DOMMatrix(getComputedStyle(lembar).transform);
    const hantu = document.createElement("div"), grid = document.createElement("div"), pesan = $("#kosong").cloneNode(true);
    hantu.className = "hantu"; hantu.inert = true;
    grid.className = "grid"; grid.append(...$("#grid").childNodes);
    pesan.removeAttribute("id");
    hantu.append(grid, pesan);
    gerakan.forEach((a) => a.cancel());
    lamaJumlah = durasi; gambar(); lamaJumlah = 0;
    // Foto yang langsung terlihat dimuat sekarang juga, jangan menunggu masuk layar.
    [...lembar.querySelectorAll("img")].slice(0, 8).forEach((i) => { i.loading = "eager"; });
    const baru = panggung.getBoundingClientRect(), lebar = document.documentElement.clientWidth;
    panggung.append(hantu);
    panggung.classList.add("gerak");
    const waktu = { duration: durasi, easing: LAJU_GANTI };
    // Baris sub folder bisa muncul atau hilang. Selisih tingginya ikut dianimasikan,
    // jadi produk dan bagian di bawahnya (How to order) tidak melompat.
    const geser = lama.top - baru.top, dy = geser + y;
    hantu.animate([{ transform: `translate(${x}px,${dy}px)` }, { transform: `translate(${-lebar}px,0)` }], { ...waktu, fill: "forwards" })
      .onfinish = () => hantu.remove();
    gerakan = [
      lembar.animate([{ transform: `translate(${x + lebar}px,${dy}px)` }, { transform: "translate(0,0)" }], waktu),
      panggung.animate([{ height: Math.max(0, lama.height + geser) + "px" }, { height: baru.height + "px" }], waktu),
    ];
    gerakan[1].onfinish = () => panggung.classList.remove("gerak");
  }
  $("#filter").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    batalJelajah();
    const d = Number(b.dataset.d), n = b.dataset.n;
    const sebelum = jalur.join("/");
    const lepas = d > 0 && d === jalur.length - 1 && jalur[d] === n; // klik pilihan terakhir lagi = naik satu tingkat
    jalur = n && !lepas ? [...jalur.slice(0, d), n] : jalur.slice(0, d);
    if (jalur.join("/") === sebelum) return;
    pindahFolder(() => { gambarPilih(); gambarGrid(); });
    [...document.querySelectorAll("#filter button")].find((x) => x.dataset.d === String(d) && x.dataset.n === n).focus({ preventScroll: true });
  };
  $("#cari").oninput = (e) => { batalJelajah(); kata = e.target.value; lamaJumlah = 280; gambarGrid(); lamaJumlah = 0; };
  $("#buka-cari").onclick = () => {
    tutupMenu();
    $("#collection").scrollIntoView();
    $("#cari").focus({ preventScroll: true });
  };

  /* ---------- Dari cover ke produknya ("See it") ----------
     Gulir sampai tulisan Collection terlihat dan berhenti di situ, sorot foldernya satu per satu (masing-masing
     sekali) sampai sub folder terakhir, baru turun lagi kalau kartunya belum terlihat utuh, lalu kartunya disorot. Kalau pengunjung memilih folder atau mencari sendiri di tengah jalan, urutannya berhenti. */
  const JEDA_FOLDER = 220, LAMA_GULIR = 280, LAMA_PRODUK = 300; // milidetik: tiap folder, tiap gulir, produk masuk
  let jelajah = 0, berjalan = false;
  const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
  function batalJelajah() {
    if (!sibuk) return;
    jelajah++;
    if (berjalan) { berjalan = false; gambarGrid(); }
    tenangkan(false);
  }
  // Gulir dengan lama yang pasti (gulir halus bawaan browser terlalu lambat). Berhenti kalau pengunjung menggulir sendiri.
  const gulirKe = (tujuan, lama, berhenti) => new Promise((selesai) => {
    const dari = scrollY, mulai = performance.now();
    const maju = (kini) => {
      if (berhenti()) { selesai(); return; }
      const p = tenang.matches ? 1 : Math.min(1, Math.max(0, (kini - mulai) / lama));
      const e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
      scrollTo({ top: dari + (tujuan - dari) * e, behavior: "instant" });
      if (p < 1) requestAnimationFrame(maju); else selesai();
    };
    requestAnimationFrame(maju);
  });
  async function keProduk(id) {
    const ini = ++jelajah, batal = () => ini !== jelajah, folder = cariProduk(id).grup.split("/");
    const pilih = $("#filter");
    document.querySelectorAll(".kartu.sorot").forEach((x) => x.classList.remove("sorot"));
    berjalan = true; tenangkan(true);
    if (kata || jalur[0] !== folder[0] || tenang.matches) { // produknya belum terlihat, jadi boleh langsung diganti
      kata = ""; $("#cari").value = "";
      jalur = tenang.matches ? folder : [];
      gambarPilih(); gambarGrid();
    }
    const kepala = $(".kepala").getBoundingClientRect().bottom;
    let digeser = false;
    const geser = () => { digeser = true; };
    addEventListener("wheel", geser, { once: true, passive: true });
    addEventListener("touchmove", geser, { once: true, passive: true });
    const awal = Math.round($("#collection .judul").getBoundingClientRect().top + scrollY - kepala - 16);
    const berhenti = () => digeser || batal();
    await gulirKe(awal, LAMA_GULIR, berhenti);
    if (!tenang.matches) await tidur(120); // tulisan Collection sempat terbaca

    for (let d = 0; d < folder.length && !tenang.matches; d++) {
      if (batal()) return;
      const jalurIni = folder.slice(0, d + 1), terakhir = d === folder.length - 1;
      if (jalur.slice(0, d + 1).join("/") !== jalurIni.join("/") || (terakhir && jalur.length > folder.length)) {
        const didorong = [$("#panggung"), $(".cari")], atas = didorong.map((x) => x.getBoundingClientRect().top);
        jalur = jalurIni;
        if (terakhir) pindahFolder(() => { gambarPilih(); gambarGrid(); }, LAMA_PRODUK);
        else {
          gambarPilih();
          didorong.forEach((x, i) => { // baris sub folder baru mendorong yang di bawahnya, dibuat halus
            const dy = atas[i] - x.getBoundingClientRect().top;
            if (dy) x.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], { duration: JEDA_FOLDER, easing: "ease-out" });
          });
        }
      }
      const tombol = [...pilih.querySelectorAll("button")].find((b) => b.dataset.d === String(d) && b.dataset.n === folder[d]);
      const cincin = d < 2 ? "var(--limau)" : "var(--krem)";
      tombol.animate([
        { scale: 1, boxShadow: `0 0 0 0 ${cincin}`, opacity: 1 },
        { scale: 1.12, boxShadow: `0 0 0 5px ${cincin}`, opacity: 1, offset: 0.4 },
        { scale: 1, boxShadow: `0 0 0 0 ${cincin}`, opacity: 1 }], { duration: terakhir ? JEDA_FOLDER + 100 : JEDA_FOLDER, easing: "ease-out" });
      await tidur(terakhir ? JEDA_FOLDER + 100 : JEDA_FOLDER); // sorotan terakhir selesai dulu sebelum turun
    }
    if (batal()) return;
    const kartuIni = () => $(`#grid .kartu[data-id="${id}"]`);
    let el = kartuIni(), y = 0; for (let x = el; x; x = x.offsetParent) y += x.offsetTop; // tanpa terpengaruh animasi kartu
    const akhir = Math.round(Math.min(y + el.offsetHeight + 24 - innerHeight, y - kepala - 12));
    if (akhir > scrollY && !digeser) await gulirKe(akhir, LAMA_GULIR, berhenti);
    await Promise.allSettled(gerakan.map((a) => a.finished)); // produknya selesai bergeser masuk
    if (batal()) return;
    removeEventListener("wheel", geser); removeEventListener("touchmove", geser);
    berjalan = false;
    el = kartuIni();
    if (el) {
      el.querySelector(".foto").focus({ preventScroll: true });
      el.classList.add("sorot");
      await tidur(1600);
      el.classList.remove("sorot");
    }
    if (!batal()) tenangkan(false);
  }

  /* Selama "See it" berjalan, kartu yang kebetulan ada di bawah kursor tidak bereaksi.
     Sesudahnya kartu itu tetap diam sampai kursornya pindah, baru kartu bereaksi lagi seperti biasa. */
  let sibuk = false, kena = null;
  const bereaksi = () => { kena = null; $("#grid").classList.remove("diam"); };
  function tenangkan(ya) {
    sibuk = ya;
    $("#filter").classList.toggle("cepat", ya); // baris sub folder muncul bersamaan dengan sorotannya
    if (ya) { $("#grid").classList.add("diam"); return; }
    kena = $("#grid .kartu:hover");
    if (!kena) bereaksi();
  }
  document.addEventListener("pointerover", (e) => {
    if (!sibuk && kena && !kena.contains(e.target)) bereaksi();
  }, true);
  document.documentElement.addEventListener("pointerleave", () => { if (!sibuk) bereaksi(); });

  /* ---------- Tautan di dalam halaman ----------
     Digulir lewat JS karena tautan "#..." memuat ulang halaman kalau file dibuka di pratinjau. */
  /* How to order hanya tampil saat datang dari atas. Begitu pengunjung sudah di Custom request atau di bawahnya,
     bagian itu disembunyikan, jadi naik lagi (digulir atau lewat menu) langsung bertemu Collection. Ditampilkan
     kembali saat Custom request sudah keluar di bawah layar. Posisi layar selalu dijaga supaya tidak melompat. */
  let lompatan = 0, menujuCustom = false, menujuCara = false, jedaCara = 0;
  const caraPesan = $("#how-to-order"), custom = $("#custom-request"), SIMPAN_CARA = "konpalkon-cara-mati";
  function aturCara(mati) {
    if (caraPesan.hidden === mati) return;
    const akar = document.documentElement, atas = custom.getBoundingClientRect().top;
    akar.style.overflowAnchor = "none";
    caraPesan.hidden = mati;
    if (atas <= innerHeight + 30) scrollBy({ top: custom.getBoundingClientRect().top - atas, behavior: "instant" });
    requestAnimationFrame(() => { akar.style.overflowAnchor = ""; });
    try { sessionStorage.setItem(SIMPAN_CARA, mati ? "1" : ""); } catch { /* mode privat */ }
  }
  function periksaCara() {
    if (menujuCustom) return;
    if (menujuCara) { menujuCara = caraPesan.getBoundingClientRect().bottom <= 40; return; } // menu How to order: tunggu sampai terlihat
    if (caraPesan.hidden) { if (custom.getBoundingClientRect().top > innerHeight + 30) aturCara(false); }
    else if (caraPesan.getBoundingClientRect().bottom <= 40) aturCara(true);
  }
  addEventListener("scroll", () => {
    clearTimeout(jedaCara);
    if (caraPesan.hidden) periksaCara(); else jedaCara = setTimeout(periksaCara, 120); // tunggu berhenti supaya gulirannya tidak tersendat
  }, { passive: true });
  addEventListener("wheel", (e) => { if (e.deltaY < 0) periksaCara(); }, { passive: true });
  addEventListener("touchstart", periksaCara, { passive: true });
  addEventListener("keydown", (e) => { if (["ArrowUp", "PageUp", "Home", " "].includes(e.key)) periksaCara(); });
  // Dimuat ulang saat How to order sedang disembunyikan: samakan dulu, supaya posisi yang dikembalikan browser tetap tepat.
  try {
    const cara = performance.getEntriesByType("navigation")[0]?.type;
    if (sessionStorage.getItem(SIMPAN_CARA) && !location.hash && (cara === "reload" || cara === "back_forward")) caraPesan.hidden = true;
  } catch { /* mode privat */ }
  addEventListener("load", () => setTimeout(periksaCara, 200), { once: true });

  async function keCustom(tujuan) {
    const ini = lompatan, c = caraPesan.getBoundingClientRect();
    const letak = () => Math.round(tujuan.getBoundingClientRect().top + scrollY);
    batalJelajah();
    menujuCustom = true;
    if (!caraPesan.hidden && c.top > innerHeight + 30) aturCara(true);
    else if (!caraPesan.hidden && c.bottom > innerHeight) scrollTo({ top: letak() - innerHeight, behavior: "instant" }); // sedang di How to order: langsung ke ujungnya
    let digeser = false;
    const geser = () => { digeser = true; };
    addEventListener("wheel", geser, { once: true, passive: true });
    addEventListener("touchmove", geser, { once: true, passive: true });
    await gulirKe(letak(), Math.min(900, 350 + Math.abs(letak() - scrollY) * 0.12), () => digeser || ini !== lompatan);
    removeEventListener("wheel", geser); removeEventListener("touchmove", geser);
    if (ini === lompatan) { menujuCustom = false; periksaCara(); }
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const tujuan = $(a.getAttribute("href")); if (!tujuan) return;
    e.preventDefault();
    lompatan++; menujuCustom = false;
    menujuCara = tujuan === caraPesan;
    if (menujuCara) aturCara(false);
    if (a.matches(".merek") && (jalur.length || kata)) { // logo: koleksi kembali ke All
      batalJelajah();
      jalur = []; kata = $("#cari").value = "";
      gambarPilih(); gambarGrid();
    }
    if (tujuan.id === "top") scrollTo({ top: 0 });
    else if (tujuan.id === "custom-request" && !tenang.matches) keCustom(tujuan);
    else tujuan.scrollIntoView();
    tujuan.tabIndex = -1; tujuan.focus({ preventScroll: true });
    try { history.pushState(null, "", a.getAttribute("href")); } catch { /* pratinjau terisolasi */ }
  });

  /* ---------- Gambar tidak bisa disimpan ----------
     Klik kanan dan tekan lama dimatikan, kecuali di kolom isian (untuk tempel) dan tautan teks. */
  document.addEventListener("contextmenu", (e) => {
    const a = e.target.closest("a");
    if (!e.target.closest("input, textarea") && (!a || a.querySelector("img"))) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => { if (!e.target.closest?.("input, textarea")) e.preventDefault(); });

  /* ---------- Menu HP ---------- */
  const menu = $("#menu"), tombolMenu = $("#buka-menu");
  const tutupMenu = () => { menu.classList.remove("buka"); tombolMenu.setAttribute("aria-expanded", "false"); };
  tombolMenu.onclick = () => tombolMenu.setAttribute("aria-expanded", menu.classList.toggle("buka"));
  menu.onclick = (e) => { if (e.target.closest("a")) tutupMenu(); };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("buka")) { tutupMenu(); tombolMenu.focus(); }
  });

  /* ---------- Keranjang ---------- */
  const SIMPAN = "konpalkon-keranjang";
  let isi = [];
  try {
    // Buang barang lama yang sudah tidak ada di daftar produk.
    isi = JSON.parse(localStorage.getItem(SIMPAN) || "[]").filter((x) => {
      const p = cariProduk(x.kunci);
      return x.jumlah > 0 && p && !p.habis && !p.segera;
    });
  } catch { isi = []; }

  const harga = (x) => cariProduk(x.kunci).harga;
  const judulBarang = (x) => nama(x.kunci);
  const banyak = () => isi.reduce((n, x) => n + x.jumlah, 0);
  const hitung = (n) => t(n === 1 ? "{n} item" : "{n} items", { n });
  const total = () => isi.reduce((n, x) => n + x.jumlah * harga(x), 0);

  let jam;
  function kabari(teks) {
    const k = $("#kabar");
    k.textContent = teks; k.classList.add("tampil");
    clearTimeout(jam); jam = setTimeout(() => k.classList.remove("tampil"), 2600);
  }
  function tambah(b) {
    const ada = isi.find((x) => x.kunci === b.kunci);
    if (ada) ada.jumlah++; else isi.push({ ...b, jumlah: 1 });
    perbarui();
    kabari(t("{nama} added to cart ({barang})", { nama: judulBarang(b), barang: hitung(banyak()) }));
  }

  function pesanWA() {
    const baris = isi.map((x, i) => `${i + 1}. ${judulBarang(x)} x${x.jumlah} = ${rp(harga(x) * x.jumlah)}`);
    return `${t("Hi Konpalkon Bricks, I would like to order:")}\n\n${baris.join("\n")}\n\n${t("Subtotal")}: ${rp(total())}\n\n` +
      `${t("Name")}: ${pembeli.nama}\n${t("Phone")}: ${pembeli.hp}\n${t("Shipping address")}: ${pembeli.jalan}${pembeli.detail && ` (${pembeli.detail})`}\n${Wilayah.teks()}`;
  }
  const tautanWA = (teks) => `https://wa.me/${TOKO.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(teks)}`;
  const nomorToko = TOKO.whatsapp.replace(/\D/g, "").replace(/^62/, "0");
  function bukaWA(url) {
    const w = window.open(url, "_blank");
    if (w) try { w.opener = null; } catch { /* sudah pindah ke WhatsApp */ }
    return w;
  }

  /* Isi laci punya empat langkah: "keranjang", "data" (formulir pemesan),
     "info" (penjelasan sebelum pindah ke WhatsApp), lalu "kirim".
     Data pembeli hanya diingat selama halaman terbuka, kecuali pembeli menekan "Save address". */
  let langkah = "keranjang";
  const pembeli = { nama: "", hp: "", jalan: "", detail: "" }; // wilayahnya disimpan di js/wilayah.js
  const KOLOM = [
    { k: "nama", label: "Full name", atribut: 'type="text" autocomplete="name"',
      salah: "Enter your name.", sah: (v) => v.length > 1 },
    { k: "hp", label: "Phone number", atribut: 'type="tel" inputmode="tel" autocomplete="tel"',
      salah: "Enter a valid number, like 0812 3456 7890.", sah: (v) => /^\+?\d{9,15}$/.test(v.replace(/[\s().-]/g, "")) },
    { k: "wilayah", salah: "Choose your province, city, district and postal code.", sah: Wilayah.lengkap },
    { k: "jalan", label: "Street name, building, house number", atribut: 'rows="2" autocomplete="address-line1"', penuh: true, panjang: true,
      salah: "Enter your street and house number.", sah: (v) => v.length >= 5 },
    { k: "detail", label: "Other details (block, unit, landmark)", atribut: 'type="text" autocomplete="address-line2"', penuh: true, bebas: true,
      salah: "", sah: () => true },
  ];
  /* ---------- Alamat tersimpan ----------
     Disimpan di browser pembeli (localStorage), tidak dikirim ke mana pun.
     alamat = daftar alamat, pakai = id alamat yang dipakai terakhir, sedangUbah = id yang sedang diedit. */
  const SIMPAN_DATA = "konpalkon-alamat";
  const ISIAN = Object.keys(pembeli);
  let alamat = [], pakai = null, sedangUbah = null, bisaSimpan = false;
  try {
    localStorage.setItem(SIMPAN_DATA + "-uji", "1"); localStorage.removeItem(SIMPAN_DATA + "-uji");
    bisaSimpan = true;
    let d = JSON.parse(localStorage.getItem(SIMPAN_DATA) || "null");
    if (typeof d?.nama === "string") d = { daftar: [{ ...d, id: "awal" }], pakai: "awal" }; // bentuk lama, satu alamat
    alamat = (Array.isArray(d?.daftar) ? d.daftar : []).filter((x) =>
      x && /^\w+$/.test(x.id) && ISIAN.every((k) => typeof x[k] === "string") && Wilayah.periksaData(x.wilayah));
    pakai = d?.pakai ?? null;
    const x = alamat.find((y) => y.id === pakai) || alamat[0];
    if (x) { isiPembeli(x); pakai = x.id; }
  } catch { /* mode privat atau pratinjau: bagian simpan alamat tidak ditampilkan */ }
  function isiPembeli(x) {
    ISIAN.forEach((k) => { pembeli[k] = x[k]; });
    Wilayah.isi(x.wilayah);
  }
  function catatAlamat() {
    try { localStorage.setItem(SIMPAN_DATA, JSON.stringify({ daftar: alamat, pakai })); } catch { /* penyimpanan penuh */ }
  }
  const formKini = () => ({ ...pembeli, wilayah: Wilayah.data() });
  const kembaran = () => { // alamat tersimpan yang isinya sama dengan formulir
    const f = formKini(), w = Wilayah.tulis(f.wilayah);
    return alamat.find((x) => ISIAN.every((k) => x[k] === f[k]) && Wilayah.tulis(x.wilayah) === w);
  };
  const kartuAlamat = (x) => `<li class="alamat-kartu" data-id="${x.id}">
      <button class="alamat-pakai" type="button" data-pakai aria-pressed="false">
        <strong>${aman(x.nama)}</strong><span>${aman(x.hp)}</span>
        <span>${aman(x.jalan)}${x.detail && ` (${aman(x.detail)})`}<br>${aman(Wilayah.tulis(x.wilayah))}</span></button>
      <div class="alamat-aksi"><button type="button" data-ubah>${t("Edit")}</button><button type="button" data-hapus>${t("Delete")}</button></div></li>`;
  const blokAlamat = () => bisaSimpan ? `<section class="tersimpan">
      <div class="simpan-baris"><button class="kembali" id="simpan-alamat" type="button"></button>
        <button class="kembali" id="batal-ubah" type="button" hidden>${t("Cancel")}</button></div>
      <p id="simpan-info" role="status"></p>
      <h3 id="judul-alamat">${t("Saved addresses")}</h3>
      <ul id="daftar-alamat">${alamat.map(kartuAlamat).join("")}</ul></section>` : "";
  const cariKartu = (id) => $(`.alamat-kartu[data-id="${id}"]`);

  // Menyesuaikan tombol simpan dan tanda kartu dengan isi formulir saat ini.
  function segarkanAlamat() {
    const b = $("#simpan-alamat"); if (!b) return;
    const lengkap = sudahLengkap(), k = lengkap && kembaran();
    b.disabled = !lengkap || Boolean(k);
    b.textContent = t(sedangUbah ? "Save changes" : k ? "Address saved" : "Save address");
    $("#batal-ubah").hidden = !sedangUbah;
    const info = t(lengkap ? "Kept only in this browser." : "Fill in the fields above to save this address.");
    if ($("#simpan-info").textContent !== info) $("#simpan-info").textContent = info;
    $("#judul-alamat").hidden = !alamat.length;
    document.querySelectorAll(".alamat-kartu").forEach((el) => {
      el.classList.toggle("diubah", el.dataset.id === sedangUbah);
      el.querySelector("[data-pakai]").setAttribute("aria-pressed", Boolean(k) && el.dataset.id === k.id);
    });
  }
  const HALUS = "cubic-bezier(.3,0,.1,1)";
  const kilau = (el) => { if (!tenang.matches) el.animate([{ backgroundColor: "#dfe08a" }, { backgroundColor: "#fff6e8" }], { duration: 900, easing: "ease-out" }); };
  function lipat(el, buka) { // kartu melebar masuk atau melipat keluar
    if (tenang.matches) return Promise.resolve();
    const tutup = { height: "0px", marginTop: "0px", opacity: 0, transform: "translateY(-18px) scale(.96)" };
    const penuh = { height: el.offsetHeight + "px", marginTop: getComputedStyle(el).marginTop, opacity: 1, transform: "none" };
    el.style.overflow = "hidden";
    return el.animate(buka ? [tutup, penuh] : [penuh, tutup], { duration: buka ? 460 : 320, easing: HALUS, fill: buka ? "none" : "forwards" })
      .finished.then(() => { el.style.overflow = ""; }, () => {});
  }
  function muatAlamat(x) { // salin alamat tersimpan ke formulir
    isiPembeli(x);
    const gulir = $("#isi").scrollTop;
    gambarLangkah(false);
    $("#isi").scrollTop = gulir;
    document.querySelectorAll(".alamat .isian :is(input,textarea,label)").forEach(kilau);
  }
  function simpanAlamat() {
    if (!sudahLengkap() || kembaran()) return;
    const lama = alamat.find((x) => x.id === sedangUbah);
    const x = lama ? Object.assign(lama, formKini()) : { id: Date.now().toString(36), ...formKini() };
    if (lama) cariKartu(x.id).outerHTML = kartuAlamat(x);
    else { alamat.unshift(x); $("#daftar-alamat").insertAdjacentHTML("afterbegin", kartuAlamat(x)); }
    sedangUbah = null; pakai = x.id;
    catatAlamat(); segarkanAlamat();
    const el = cariKartu(x.id);
    el.querySelector("[data-pakai]").focus({ preventScroll: true });
    const tampak = () => el.scrollIntoView({ block: "nearest", behavior: tenang.matches ? "auto" : "smooth" });
    if (lama) { kilau(el); tampak(); } else lipat(el, true).then(tampak);
  }
  function hapusAlamat(b, el) {
    // Ketuk pertama bertanya dulu, ketuk kedua baru menghapus.
    if (!b.classList.contains("yakin")) {
      b.classList.add("yakin"); b.textContent = t("Tap again to delete");
      setTimeout(() => { if (b.isConnected && !el.inert) { b.classList.remove("yakin"); b.textContent = t("Delete"); } }, 3000);
      return;
    }
    const id = el.dataset.id;
    alamat = alamat.filter((x) => x.id !== id);
    if (pakai === id) pakai = null;
    if (sedangUbah === id) sedangUbah = null;
    catatAlamat();
    el.inert = true;
    lipat(el, false).then(() => { el.remove(); segarkanAlamat(); });
  }
  $("#isi").addEventListener("click", (e) => {
    const b = e.target.closest("button"), el = e.target.closest(".alamat-kartu"); if (!b) return;
    if (b.id === "simpan-alamat") { simpanAlamat(); return; }
    if (b.id === "batal-ubah") {
      const x = alamat.find((y) => y.id === sedangUbah);
      sedangUbah = null; muatAlamat(x); cariKartu(x.id).querySelector("[data-ubah]").focus();
      return;
    }
    if (!el) return;
    if ("hapus" in b.dataset) { hapusAlamat(b, el); return; }
    const x = alamat.find((y) => y.id === el.dataset.id);
    sedangUbah = "ubah" in b.dataset ? x.id : null;
    if (!sedangUbah) { pakai = x.id; catatAlamat(); }
    muatAlamat(x);
    if (sedangUbah) { $("#p-nama").focus({ preventScroll: true }); $("#isi").scrollTo({ top: 0, behavior: tenang.matches ? "auto" : "smooth" }); }
    else cariKartu(x.id).querySelector("[data-pakai]").focus({ preventScroll: true });
  });
  const sudahLengkap = () => KOLOM.every((c) => c.sah(pembeli[c.k] ?? ""));
  // Label menempati tempat placeholder, lalu mengecil ke atas saat kolom diisi.
  const kolom = ({ k, label, atribut, penuh, panjang, bebas }) => {
    if (k === "wilayah") return Wilayah.html();
    const umum = `id="p-${k}" name="${k}" ${atribut} placeholder=" " ${bebas ? "" : "required"} aria-describedby="s-${k}"`;
    return `<div class="isian ${penuh ? "penuh" : ""}">
      ${panjang ? `<textarea ${umum}>${aman(pembeli[k])}</textarea>` : `<input ${umum} value="${aman(pembeli[k])}">`}
      <label for="p-${k}">${t(label)}</label>
      <p class="salah" id="s-${k}" role="alert"></p></div>`;
  };
  const subtotal = () => `<div><span>${t("Subtotal")}</span><strong>${rp(total())}</strong></div>
      <p>${t("Shipping not included.")}</p>`;
  const kembali = () => `<button class="kembali" type="button" data-langkah="keranjang">${t("Back to cart")}</button>`;
  const JUDUL = { data: "Your details", info: "Next stop: WhatsApp", kirim: "Almost done" };
  // Tombol Back (ke halaman sebelumnya) di kiri, tombol utama di kanan.
  const dua = (ke, utama) => `<div class="dua"><button class="tombol garis" type="button" data-langkah="${ke}">${t("Back")}</button>${utama}</div>`;
  const fokusJudul = () => { $("#isi").scrollTop = 0; $("#keranjang-judul").tabIndex = -1; $("#keranjang-judul").focus(); };

  function periksa(c) {
    const el = $("#p-" + c.k), v = el.value.trim(), ok = c.sah(v);
    if (c.k in pembeli) pembeli[c.k] = v;
    el.setAttribute("aria-invalid", !ok);
    $("#s-" + c.k).textContent = ok ? "" : t(c.salah);
    return ok;
  }
  function gambarLangkah(fokus = true) {
    $("#keranjang").classList.remove("mengatur");
    $("#keranjang-judul").textContent = t(JUDUL[langkah]);
    $("#laci-kiri").textContent = hitung(banyak());
    if (langkah === "data") {
      $("#isi").innerHTML = `<form class="data alamat" novalidate>${KOLOM.map(kolom).join("")}</form>${blokAlamat()}`;
      $("#bayar").innerHTML = `${kembali()}${subtotal()}${dua("keranjang", `<button class="tombol merah" type="button" data-lanjut>${t("Continue")}</button>`)}`;
      const w = KOLOM.find((c) => c.k === "wilayah");
      Wilayah.pasang($("#wilayah"), (selesai) => {
        if ($("#p-wilayah").getAttribute("aria-invalid") === "true" && Wilayah.lengkap()) periksa(w);
        if (selesai) $("#p-jalan").focus();
        segarkanAlamat();
      });
      segarkanAlamat();
      // Alamat tersimpan sudah lengkap: jangan munculkan keyboard HP, tinggal tekan Continue.
      if (fokus) { if (sudahLengkap()) fokusJudul(); else $("#p-nama").focus(); }
      return;
    }
    if (langkah === "info") {
      $("#isi").innerHTML = `<div class="data">
        <p>${t("The next button opens WhatsApp with your order already written. Press send there, and we will continue in the chat:")}</p>
        <ol class="lanjutan">
          <li><strong>${t("Courier")}</strong>${t("We check which couriers deliver to your address.")}</li>
          <li><strong>${t("Shipping cost")}</strong>${t("We send you the shipping cost and your final total.")}</li>
          <li><strong>${t("Payment")}</strong>${t("We tell you how to pay. You pay nothing on this website.")}</li>
        </ol></div>`;
      $("#bayar").innerHTML = `${kembali()}${subtotal()}${dua("data", `<button class="tombol merah" type="button" data-kirim>${t("Send Order on WhatsApp")}</button>`)}`;
      if (fokus) fokusJudul();
      return;
    }
    $("#isi").innerHTML = `<div class="data">
      <p>${t("Press send in WhatsApp to place your order. We will confirm stock, shipping cost and payment there.")}</p>
      <p><strong>${t("WhatsApp did not open?")}</strong> ${t("Copy your order and send it to")} <strong>${aman(nomorToko)}</strong>.</p>
      <div class="kolom"><label for="salinan">${t("Your order")}</label><textarea id="salinan" rows="13" readonly>${aman(pesanWA())}</textarea></div></div>`;
    $("#bayar").innerHTML = `${kembali()}<button class="tombol hijau penuh" type="button" data-salin>${t("Copy order")}</button>
      ${dua("info", `<a class="tombol garis" target="_blank" rel="noopener" href="${tautanWA(pesanWA())}">${t("Open WhatsApp again")}</a>`)}`;
    if (fokus) fokusJudul();
  }
  /* ---------- Balik lembaran ----------
     Seperti notes berjilid spiral di sisi kiri. Maju: halaman lama dibalik ke kiri, lalu terus berputar
     sampai masuk ke belakang halaman baru. Mundur: halamannya keluar lagi dari belakang dan kembali ke depan.
     Yang bergerak hanya salinan gambar halamannya, jadi halaman aslinya langsung bisa dipakai. */
  const URUTAN = ["keranjang", "data", "info", "kirim"];
  function potret(laci = $("#keranjang")) {
    const hal = document.createElement("div");
    hal.className = "halaman";
    const asli = [...laci.children].filter((x) => !x.matches(".buku, .muka-laci"));
    hal.append(...asli.map((x) => x.cloneNode(true)));
    // Isian dan posisi gulir tidak ikut tersalin, jadi dipindahkan sendiri.
    const kolomAsli = asli.flatMap((x) => [...x.querySelectorAll("input, textarea")]);
    hal.querySelectorAll("input, textarea").forEach((x, i) => { x.value = kolomAsli[i].value; x.checked = kolomAsli[i].checked; });
    hal.querySelectorAll("[id]").forEach((x) => { x.classList.add("s-" + x.id); x.removeAttribute("id"); });
    hal.dataset.gulir = laci.querySelector("#isi, .s-isi").scrollTop;
    return hal;
  }
  function rapikanBuku(laci = $("#keranjang")) {
    laci.classList.remove("di-depan");
    laci.querySelectorAll(".buku, .muka-laci").forEach((x) => x.remove());
  }
  // Paruh depan: dari menutupi laci sampai terbuka penuh di kiri. Paruh belakang: dari kiri sampai tepat di balik laci.
  const DEPAN = [
    { transform: "rotateY(0) skewY(0)" },
    { transform: "rotateY(-62deg) skewY(-3.5deg)", offset: 0.38 },
    { transform: "rotateY(-120deg) skewY(-2.5deg)", offset: 0.7 },
    { transform: "rotateY(-180deg) skewY(0)" }];
  const BELAKANG = [
    { transform: "rotateY(-180deg) skewY(0)" },
    { transform: "rotateY(-240deg) skewY(2.5deg)", offset: 0.34 },
    { transform: "rotateY(-300deg) skewY(2deg)", offset: 0.68 },
    { transform: "rotateY(-360deg) skewY(0)" }];
  // Saat mundur, seperempat putaran di balik laci dilewati karena tidak terlihat dan terasa seperti jeda.
  const KELUAR = [
    { transform: "rotateY(-180deg) skewY(0)" },
    { transform: "rotateY(-240deg) skewY(2.5deg)", offset: 0.66 },
    { transform: "rotateY(-272deg) skewY(2deg)" }];
  async function balik(lama, maju, laci = $("#keranjang")) {
    rapikanBuku(laci); // dibalik lagi sebelum selesai: langsung ke yang baru
    const buku = document.createElement("div"), gerak = maju ? lama : potret(laci);
    buku.className = "buku"; buku.inert = true; buku.setAttribute("aria-hidden", "true");
    buku.innerHTML = `<div class="bayangan"></div><div class="lembaran"><div class="halaman belakang"><img src="assets/brand/logo.webp" alt=""><div class="gelap"></div></div></div>`;
    const lembar = buku.lastElementChild, bayangan = buku.firstElementChild, gelap = buku.querySelector(".gelap");
    const kilap = document.createElement("div"); kilap.className = "kilap";
    gerak.append(kilap); lembar.prepend(gerak);
    if (!maju) buku.append(lama); // halaman lama diam di depan sampai lembarannya keluar dari belakang
    laci.append(buku);
    buku.querySelectorAll(".halaman[data-gulir]").forEach((h) => { h.querySelector(".s-isi").scrollTop = h.dataset.gulir; });
    const arah = maju ? "normal" : "reverse";
    // Langsung bergerak begitu diklik, lalu melambat di akhir. Untuk mundur kurvanya diputar terbalik ("reverse").
    const awal = { duration: maju ? 230 : 150, easing: maju ? "cubic-bezier(.2,.25,.7,.7)" : "cubic-bezier(.35,.25,.75,.85)", fill: "both", direction: arah };
    const akhir = { duration: maju ? 270 : 290, easing: maju ? "cubic-bezier(.3,.3,.5,1)" : "cubic-bezier(.5,0,.7,.7)", fill: "both", direction: arah };
    const depan = (w) => {
      kilap.animate([{ opacity: 0 }, { opacity: 1 }], w);
      bayangan.animate([{ opacity: 1 }, { opacity: 0.7, offset: 0.55 }, { opacity: 0 }], w);
      return lembar.animate(DEPAN, w).finished;
    };
    const belakang = (w) => {
      kilap.style.opacity = 1;
      gelap.animate([{ opacity: 0 }, { opacity: 0.5 }], w); // makin gelap saat menjauh ke belakang
      return lembar.animate(maju ? BELAKANG : KELUAR, w).finished;
    };
    try {
      if (maju) {
        await depan(awal);
        if (!buku.isConnected) return;
        const muka = document.createElement("div"); muka.className = "muka-laci";
        laci.append(muka); laci.classList.add("di-depan");
        await belakang(akhir);
      } else {
        bayangan.style.opacity = 0;
        await belakang(awal);
        if (!buku.isConnected) return;
        buku.append(lembar); // sekarang di atas halaman lama
        lama.after(bayangan);
        await depan(akhir);
      }
    } catch { return; /* sudah diganti balikan berikutnya */ }
    if (buku.isConnected) rapikanBuku(laci);
  }
  function keLangkah(l) {
    const maju = URUTAN.indexOf(l) > URUTAN.indexOf(langkah);
    const lama = l !== langkah && !tenang.matches && $("#keranjang").open ? potret() : null;
    langkah = l;
    if (l === "keranjang") perbarui(); else gambarLangkah();
    if (lama) balik(lama, maju);
  }
  function lanjut() {
    const salah = KOLOM.filter((c) => !periksa(c));
    if (salah.length) { $("#p-" + salah[0].k).focus(); return; }
    const k = kembaran();
    if (k && bisaSimpan) { pakai = k.id; catatAlamat(); }
    keLangkah("info");
  }
  function kirim() {
    bukaWA(tautanWA(pesanWA()));
    keLangkah("kirim");
  }
  async function salin(b, kotak = $("#salinan"), label = "Copy order") {
    let ok = false;
    try { await navigator.clipboard.writeText(kotak.value); ok = true; } catch {
      kotak.focus(); kotak.select();
      try { ok = document.execCommand("copy"); } catch { /* teksnya tetap terpilih untuk disalin manual */ }
    }
    b.textContent = t(ok ? "Copied" : "Text selected, copy it now");
    setTimeout(() => { b.textContent = t(label); }, 2600);
  }
  $("#keranjang").addEventListener("click", (e) => {
    const l = e.target.closest("[data-langkah]"), s = e.target.closest("[data-salin]");
    if (l) { keLangkah(l.dataset.langkah); if (langkah === "keranjang") $("#keranjang [data-langkah], #keranjang [data-tutup]").focus(); }
    else if (e.target.closest("[data-lanjut]")) lanjut();
    else if (e.target.closest("[data-kirim]")) kirim();
    else if (s) salin(s);
  });
  // Enter dan tombol dipasang sendiri karena pratinjau file sering memblokir pengiriman formulir.
  $("#isi").addEventListener("submit", (e) => e.preventDefault());
  $("#isi").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".data input")) { e.preventDefault(); lanjut(); }
  });
  $("#isi").addEventListener("input", (e) => {
    const c = langkah === "data" && KOLOM.find((x) => "p-" + x.k === e.target.id);
    if (!c || !(c.k in pembeli)) return;
    pembeli[c.k] = e.target.value.trim();
    segarkanAlamat();
    if (e.target.getAttribute("aria-invalid") === "true") periksa(c);
  });

  /* Mode Edit di keranjang: tiap barang dapat kotak centang, tombol bawah jadi "Select all" dan "Remove".
     dipilih = id barang yang dicentang. */
  let mengatur = false;
  const dipilih = new Set();
  const sum = (daftar) => daftar.reduce((n, x) => n + x.jumlah, 0);
  function gambarBawah() {
    const n = banyak();
    if (!isi.length) mengatur = false;
    if (!mengatur) dipilih.clear();
    dipilih.forEach((k) => { if (!isi.some((x) => x.kunci === k)) dipilih.delete(k); });
    $("#keranjang").classList.toggle("mengatur", mengatur);
    $("#laci-kiri").innerHTML = n ? `<span>${hitung(n)}</span><button class="kembali" type="button" data-atur aria-pressed="${mengatur}">${t(mengatur ? "Done" : "Edit")}</button>` : "";
    if (mengatur) {
      $("#bayar").innerHTML = `<div class="pilih-bawah">
        <label><input type="checkbox" id="pilih-semua">${t("Select all")}</label>
        <button class="tombol merah" type="button" data-hapus-pilihan></button></div>`;
    } else {
      $("#bayar").innerHTML = isi.length ? `
        ${subtotal()}
        ${TOKO.whatsapp ? "" : `<p class="awas">${t("The shop’s WhatsApp number is not set yet in js/config.js.")}</p>`}
        <button class="tombol merah penuh" type="button" data-langkah="data">${t("Order now")}</button>` : "";
    }
    segarkanPilihan();
  }
  // Menyamakan centang, "Select all", dan jumlah di tombol hapus tanpa menggambar ulang daftarnya.
  function segarkanPilihan() {
    document.querySelectorAll("#isi .centang").forEach((c) => { c.checked = dipilih.has(c.value); c.closest(".baris").classList.toggle("terpilih", c.checked); });
    const semua = $("#pilih-semua"); if (!semua) return;
    semua.checked = dipilih.size === isi.length;
    semua.indeterminate = dipilih.size > 0 && !semua.checked;
    const b = $("[data-hapus-pilihan]"), n = sum(isi.filter((x) => dipilih.has(x.kunci)));
    b.disabled = !n;
    b.textContent = n ? t("Remove ({n})", { n }) : t("Remove");
  }
  // Baris yang dihapus bergeser keluar dulu, baru daftarnya digambar ulang. Kalau habis,
  // Scarecrow muncul saat itu juga, di belakang baris yang sedang keluar.
  function keluarkanBaris(baris, fokus) {
    simpanKeranjang(); gambarBawah();
    const habis = !isi.length;
    const selesai = () => {
      $("#isi").inert = false;
      if (langkah !== "keranjang") return;
      if (habis) { baris.forEach((x) => x.remove()); $("#isi > .laci-kosong")?.classList.remove("menimpa"); }
      perbarui();
      (fokus() || $("#keranjang [data-tutup]")).focus({ preventScroll: true });
    };
    if (tenang.matches) { selesai(); return; }
    if (habis) { $("#isi").insertAdjacentHTML("afterbegin", isiKosong()); $("#isi > .laci-kosong").classList.add("menimpa"); }
    $("#isi").inert = true; // nomor urut barisnya baru benar setelah digambar ulang
    Promise.allSettled(baris.map((el, i) => {
      el.style.overflow = "hidden";
      return el.animate([{ height: el.offsetHeight + "px" }, { transform: "translateX(60px)", opacity: 0, offset: 0.5, height: el.offsetHeight + "px" },
        { transform: "translateX(60px)", opacity: 0, height: "0px", paddingTop: "0px", paddingBottom: "0px", borderWidth: "0px" }],
      { duration: 380, delay: habis ? 0 : Math.min(i, 5) * 45, easing: HALUS, fill: "forwards" }).finished;
    })).then(selesai);
  }
  function hapusPilihan() {
    const baris = [...document.querySelectorAll("#isi .terpilih")];
    isi = isi.filter((x) => !dipilih.has(x.kunci));
    mengatur = false;
    keluarkanBaris(baris, () => $("[data-atur]"));
  }
  $("#keranjang").addEventListener("change", (e) => {
    if (e.target.id === "pilih-semua") isi.forEach((x) => { if (e.target.checked) dipilih.add(x.kunci); else dipilih.delete(x.kunci); });
    else if (e.target.matches(".centang")) { if (e.target.checked) dipilih.add(e.target.value); else dipilih.delete(e.target.value); }
    else return;
    segarkanPilihan();
  });
  $("#keranjang").addEventListener("click", (e) => {
    if (e.target.closest("[data-atur]")) { mengatur = !mengatur; gambarBawah(); $("[data-atur]").focus(); }
    else if (e.target.closest("[data-hapus-pilihan]")) hapusPilihan();
    else if (mengatur && !e.target.closest("button, input")) e.target.closest(".baris")?.querySelector(".centang").click(); // seluruh baris bisa ditekan
  });

  function simpanKeranjang() {
    try { localStorage.setItem(SIMPAN, JSON.stringify(isi)); } catch { /* mode privat */ }
    const n = banyak(), lencana = $("#jumlah");
    lencana.textContent = n; lencana.hidden = !n;
    $("#buka-keranjang").setAttribute("aria-label", n ? t("Cart, {barang}", { barang: hitung(n) }) : t("Cart, empty"));
  }
  // Keranjang kosong: badan dan kepala Scarecrow dua lapis, supaya kepalanya bisa miring sendiri. Gerakannya di CSS.
  const KATA_KOSONG = "Your cart is empty. Scarecrow has been standing here all day.";
  const SCARECROW = "assets/figur/scarecrow.webp";
  const isiKosong = () => `<div class="laci-kosong"><div class="penunggu" aria-hidden="true"><img class="kepalanya" src="${SCARECROW}" alt=""><img class="tubuh" src="${SCARECROW}" alt=""></div>
    <p>${t(KATA_KOSONG)}</p><button class="tombol hijau" type="button" data-ke-produk>${t("Browse the collection")}</button></div>`;
  // Disiapkan dari awal, supaya figurnya tidak telat muncul saat laci dibuka.
  const siapKosong = new Image(); siapKosong.src = SCARECROW; siapKosong.decode().catch(() => {});
  function perbarui() {
    simpanKeranjang();
    langkah = "keranjang";
    $("#keranjang-judul").textContent = t("Your cart");
    const kosongLama = !isi.length && $("#isi > .laci-kosong");
    if (kosongLama) { // ganti bahasa: tulisannya saja, adegannya tidak diulang
      kosongLama.querySelector("p").textContent = t(KATA_KOSONG);
      kosongLama.querySelector(".tombol").textContent = t("Browse the collection");
      gambarBawah(); return;
    }
    $("#isi").innerHTML = isi.length ? isi.map((x, i) => {
      const j = aman(judulBarang(x));
      return `<div class="baris">
        <input class="centang" type="checkbox" value="${x.kunci}" aria-label="${t("Select {nama}", { nama: j })}">
        <div class="mini" ${warna(cariProduk(x.kunci))}><img src="assets/figur/${x.kunci}.webp" alt=""></div>
        <h3>${j}</h3>
        <strong>${rp(harga(x) * x.jumlah)}</strong>
        <div class="atur">
          <button type="button" data-i="${i}" data-u="-1" aria-label="${t("Remove one {nama}", { nama: j })}">${ikon("kurang")}</button>
          <output>${x.jumlah}</output>
          <button type="button" data-i="${i}" data-u="1" aria-label="${t("Add one {nama}", { nama: j })}">${ikon("tambah")}</button>
          <button type="button" class="hapus" data-i="${i}" data-u="0" aria-label="${t("Remove {nama} from cart", { nama: j })}">${t("Remove")}</button>
        </div></div>`;
    }).join("") : isiKosong();
    gambarBawah();
  }
  $("#isi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-u]"); if (!b) return;
    const i = Number(b.dataset.i), u = Number(b.dataset.u), x = isi[i];
    x.jumlah = u ? x.jumlah + u : 0;
    if (x.jumlah < 1) {
      isi.splice(i, 1);
      keluarkanBaris([b.closest(".baris")], () => $(`#isi [data-i="${Math.min(i, isi.length - 1)}"].hapus`));
      return;
    }
    perbarui();
    // Isi laci digambar ulang, jadi kembalikan fokus ke tombol yang sama.
    ($(`#isi [data-i="${i}"][data-u="${u}"]`) || $("#keranjang [data-tutup]")).focus();
  });
  /* Klik di luar panel baru menutup kalau ditekan DAN dilepas di luar. Menekan di dalam lalu
     menggeser keluar (misalnya saat memblok teks) juga dianggap klik pada <dialog> oleh browser. */
  let tekanDiLuar = false;
  function diLuar(e) {
    if (!e.target.matches?.("dialog")) return false;
    const r = e.target.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }
  document.addEventListener("pointerdown", (e) => { tekanDiLuar = diLuar(e); }, true);

  // Laci bergeser keluar dulu (animasinya di CSS .menutup), baru benar-benar ditutup.
  const jedaTutup = new WeakMap();
  function lepasTutup(d = $("#keranjang")) { clearTimeout(jedaTutup.get(d)); d.classList.remove("menutup"); }
  function tutupLaci(d = $("#keranjang")) {
    if (!d.open || d.classList.contains("menutup")) return;
    if (tenang.matches) { d.close(); return; }
    d.classList.add("menutup");
    jedaTutup.set(d, setTimeout(() => { lepasTutup(d); d.close(); }, 330));
  }
  document.querySelectorAll(".laci").forEach((d) => d.addEventListener("cancel", (e) => { if (e.target === d) { e.preventDefault(); tutupLaci(d); } })); // tombol Esc
  // "Browse the collection" di keranjang kosong: laci menutup, lalu halaman bergulir ke produk.
  // Bergulirnya menunggu laci tertutup, karena fokus yang kembali ke tombol keranjang menghentikan guliran.
  $("#keranjang").addEventListener("click", (e) => {
    if (!e.target.closest("[data-ke-produk]")) return;
    if (!$("#kosong").hidden) { jalur = []; kata = $("#cari").value = ""; gambarPilih(); gambarGrid(); } // jangan mendarat di folder kosong
    $("#keranjang").addEventListener("close", () => requestAnimationFrame(() => $("#collection").scrollIntoView()), { once: true });
    tutupLaci();
  });
  $("#buka-keranjang").onclick = () => { tutupMenu(); $("#kabar").classList.remove("tampil"); mengatur = false; rapikanBuku(); $("#isi").replaceChildren(); perbarui(); lepasTutup(); if (!$("#keranjang").open) $("#keranjang").showModal(); };

  /* ---------- Detail produk ----------
     Panelnya membesar dari kartu yang ditekan. Panah kiri/kanan pindah ke karakter lain. */
  const detail = $("#detail");
  const BERFOTO = PRODUK.filter((p) => !p.segera);
  let jedaDetail = 0;
  function isiDetail(p) {
    const i = BERFOTO.indexOf(p), n = BERFOTO.length;
    const [w, k] = p.warna || ["#123f32", "#fbe9d2"];
    detail.style.setProperty("--w", w); detail.style.setProperty("--t", k);
    detail.innerHTML = `<div class="detail">
      <img src="assets/foto/${p.id}.webp" alt="${t("Original photo of the {nama} minifigure on a green cutting mat", { nama: aman(p.nama) })}" width="960" height="960">
      <div>
        <button class="bulat" type="button" data-tutup aria-label="${t("Close")}">${ikon("tutup")}</button>
        <h2 id="detail-nama">${aman(p.nama)}</h2>
        ${beli(p)}
        <div class="pindah">
          <button class="bulat" type="button" data-pindah="${BERFOTO[(i + n - 1) % n].id}" data-arah="-1" aria-label="${t("Previous character")}">${ikon("panah")}</button>
          <button class="bulat" type="button" data-pindah="${BERFOTO[(i + 1) % n].id}" data-arah="1" aria-label="${t("Next character")}">${ikon("panah")}</button>
        </div>
      </div></div>`;
  }
  function bukaDetail(p, asal) {
    clearTimeout(jedaDetail); detail.classList.remove("menutup");
    isiDetail(p);
    if (!detail.open) detail.showModal();
    if (tenang.matches || !asal) return;
    const a = asal.getBoundingClientRect(), b = detail.getBoundingClientRect();
    const x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2;
    detail.animate([{ transform: `translate(${x}px,${y}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: 0.2 }, { opacity: 1, offset: 0.35 }, { transform: "none" }],
      { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  function pindahDetail(b) {
    const arah = Number(b.dataset.arah);
    isiDetail(cariProduk(b.dataset.pindah));
    detail.querySelector(`[data-arah="${arah}"]`).focus({ preventScroll: true });
    if (tenang.matches) return;
    detail.querySelector(".detail > img").animate([{ transform: `translateX(${arah * 12}%) scale(1.06)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" });
    detail.querySelector("h2").animate([{ transform: `translateX(${arah * 40}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay: 50, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
  }
  function tutupDetail() {
    if (!detail.open || detail.classList.contains("menutup")) return;
    if (tenang.matches) { detail.close(); return; }
    detail.classList.add("menutup");
    jedaDetail = setTimeout(() => { detail.classList.remove("menutup"); detail.close(); }, 200);
  }
  detail.addEventListener("cancel", (e) => { e.preventDefault(); tutupDetail(); });
  detail.addEventListener("keydown", (e) => {
    const arah = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (arah) pindahDetail(detail.querySelector(`[data-arah="${arah}"]`));
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tambah]"), d = e.target.closest("[data-detail]"), pindah = e.target.closest("[data-pindah]");
    if (b) {
      const id = b.dataset.tambah;
      if (detail.open) { // tunggu jendela detailnya tertutup, lalu karakternya menciut dari kartunya
        detail.addEventListener("close", () => Gerak.terbang(id, $(`#grid .kartu[data-id="${id}"] [data-tambah]`)), { once: true });
        tutupDetail();
      } else Gerak.terbang(id, b);
      tambah({ kunci: id });
    }
    else if (e.target.closest("[data-ke]")) keProduk(e.target.closest("[data-ke]").dataset.ke);
    else if (pindah) pindahDetail(pindah);
    else if (d) bukaDetail(cariProduk(d.dataset.detail), d.closest(".kartu"));
    else if (e.target.closest("[data-tutup]") || (tekanDiLuar && diLuar(e))) {
      const d = e.target.closest("dialog"); if (d.matches(".laci")) tutupLaci(d); else tutupDetail();
    }
  });

  /* ---------- Permintaan custom ----------
     Panelnya sama dengan keranjang: isi formulir, lalu diteruskan ke WhatsApp. Tidak ada alamat di sini.
     Tautan WhatsApp hanya bisa membawa teks. Ada dua cara untuk gambarnya:
     1. TOKO.unggahFoto di config.js terisi: gambar masuk ke Google Drive toko, di folder bernama pemesannya.
     2. Kosong (atau unggahan gagal): pembeli mengirimnya sendiri. Di laptop gambar disalin (digabung jadi satu)
        lalu ditempel di chat, di HP lewat menu bagikan. Petunjuknya tampil sebelum WhatsApp dibuka.
     Satu permintaan bisa berisi beberapa minifigure. Yang sedang diisi (minta.aktif) terbuka, sisanya diringkas. */
  const panelMinta = $("#minta"), MAKS_GAMBAR = 6, MAKS_SEMUA = 20, MAKS_MINTA = 10;
  const itemBaru = () => ({ siapa: "", jumlah: 1, gambar: [] });
  const minta = { nama: "", item: [itemBaru()], aktif: 0, dibuka: false, gagalSalin: false, terunggah: "" };
  const kini = () => minta.item[minta.aktif], semuaGambar = () => minta.item.flatMap((x) => x.gambar);
  const kosong = (x) => !x.siapa && !x.gambar.length;
  // Penanda isi yang sudah masuk Drive dan Sheet. Kalau ada yang berubah, dikirim ulang sebagai catatan baru.
  const isiUnggahan = () => JSON.stringify([minta.nama, minta.item.map((x) => [x.siapa, x.jumlah, x.gambar.map((y) => y.url)])]);
  const sudahCatat = () => minta.terunggah === isiUnggahan();
  const sudahUnggah = () => semuaGambar().length > 0 && sudahCatat();
  // Tiap gambar dinamai menurut karakternya: "Joker.jpg", atau "Joker 1.jpg", "Joker 2.jpg" kalau lebih dari satu.
  function namaGambar() {
    const nama = minta.item.flatMap((x) => x.gambar.map(() => x.siapa.replace(/[\\/:*?"<>|\s]+/g, " ").trim().slice(0, 60) || "Minifigure"));
    const n = {}, sama = (x) => nama.filter((y) => y.toLowerCase() === x.toLowerCase()).length;
    return nama.map((x) => { const k = x.toLowerCase(); n[k] = (n[k] || 0) + 1; return `${x}${sama(x) > 1 ? " " + n[k] : ""}.jpg`; });
  }
  const berkasGambar = () => { const nama = namaGambar(); return semuaGambar().map((x, i) => new File([x.file], nama[i], { type: "image/jpeg" })); };
  let mintaTerkirim = false, salahGambar = "", gabungan = null, salahNama = false, salahSiapa = false;
  const sentuh = matchMedia("(hover: none) and (pointer: coarse)");
  function caraKirimGambar() {
    if (!semuaGambar().length) return "";
    if (sentuh.matches) return navigator.canShare?.({ files: berkasGambar() }) ? "bagi" : "manual";
    return !minta.gagalSalin && navigator.clipboard?.write && window.ClipboardItem ? "salin" : "manual";
  }
  const kanvas = (w, h) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
    return [c, x];
  };
  const jadiBlob = (c, jenis) => new Promise((ya, tidak) => c.toBlob((b) => (b ? ya(b) : tidak(new Error("gambar gagal dibuat"))), jenis, 0.88));
  async function olahGambar(file) { // dikecilkan supaya ringan dikirim
    const g = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(g.width, g.height));
    const [c, x] = kanvas(Math.max(1, Math.round(g.width * k)), Math.max(1, Math.round(g.height * k)));
    x.drawImage(g, 0, 0, c.width, c.height);
    const b = await jadiBlob(c, "image/jpeg");
    return { file: new File([b], `reference-${Date.now()}.jpg`, { type: "image/jpeg" }), url: URL.createObjectURL(b) };
  }
  // Papan klip hanya bisa memuat satu gambar, jadi beberapa gambar disusun rapi dalam satu lembar.
  async function gabungkan(daftar) {
    const g = await Promise.all(daftar.map((x) => createImageBitmap(x.file)));
    if (g.length === 1) { const [c, x] = kanvas(g[0].width, g[0].height); x.drawImage(g[0], 0, 0); return jadiBlob(c, "image/png"); }
    const kolom = g.length > 9 ? 4 : g.length > 4 ? 3 : 2, S = 800, J = 20, [c, x] = kanvas(kolom * (S + J) + J, Math.ceil(g.length / kolom) * (S + J) + J);
    g.forEach((b, i) => {
      const k = Math.min(S / b.width, S / b.height), w = b.width * k, h = b.height * k;
      x.drawImage(b, J + (i % kolom) * (S + J) + (S - w) / 2, J + Math.floor(i / kolom) * (S + J) + (S - h) / 2, w, h);
    });
    return jadiBlob(c, "image/png");
  }
  function gambarBerubah() {
    minta.gagalSalin = false; gabungan = null;
    gambarFoto();
  }
  async function tambahGambar(files) {
    const semua = [...files]; if (!semua.length || mintaTerkirim) return;
    salahGambar = "";
    const item = kini(), muat = () => (item.gambar.length >= MAKS_GAMBAR ? "penuh" : semuaGambar().length >= MAKS_SEMUA ? "semua" : "");
    for (const f of semua) {
      if (muat()) { salahGambar = muat(); break; }
      try {
        const x = await olahGambar(f);
        if (!muat() && minta.item.includes(item)) item.gambar.push(x); else URL.revokeObjectURL(x.url);
      } catch { salahGambar = "rusak"; }
    }
    gambarBerubah();
  }
  function gambarFoto() {
    const w = $("#minta-gambar"); if (!w) return;
    // Yang sudah tampil dibiarkan, supaya hanya gambar baru yang beranimasi.
    const lama = new Map([...w.querySelectorAll(".ada")].map((x) => [x.dataset.url, x]));
    w.querySelectorAll(".ada").forEach((x) => x.remove());
    const isian = w.querySelector(".pilih-gambar");
    kini().gambar.forEach((g, i) => {
      const el = lama.get(g.url) || Object.assign(document.createElement("div"), { className: "ada", innerHTML: `<img src="${g.url}" alt=""><button type="button">${ikon("tutup")}</button>` });
      el.dataset.url = g.url; if (lama.has(g.url)) el.style.animation = "none";
      const b = el.querySelector("button"); b.dataset.mintaHapus = i; b.setAttribute("aria-label", t("Remove picture {n}", { n: i + 1 }));
      isian.before(el);
    });
    isian.hidden = kini().gambar.length >= MAKS_GAMBAR;
    segarkanKosongkan();
    $("#minta-gambar-salah").textContent = salahGambar === "penuh" ? t("You can add up to {n} pictures.", { n: MAKS_GAMBAR })
      : salahGambar === "semua" ? t("One request can hold up to {n} pictures in total.", { n: MAKS_SEMUA })
      : salahGambar ? t("That file could not be opened. Try a JPG or PNG picture.") : "";
  }
  async function salinGambar() {
    try {
      const tulis = navigator.clipboard.write([new ClipboardItem({ "image/png": gabungan })]);
      await Promise.race([tulis, tidur(2500).then(() => { throw new Error("terlalu lama"); })]);
      return true;
    } catch { return false; }
  }
  function pesanMinta() {
    const banyak = minta.item.length > 1, masuk = sudahUnggah();
    const rujukan = (n) => (!n ? t("not yet, let us discuss it")
      : masuk ? t(n === 1 ? "{n} picture" : "{n} pictures", { n })
      : t(n === 1 ? "{n} picture, coming next in this chat" : "{n} pictures, coming next in this chat", { n }));
    return `${t(banyak ? "Hi Konpalkon Bricks, I would like to request some custom minifigures." : "Hi Konpalkon Bricks, I would like to request a custom minifigure.")}\n\n` +
      `${t("Name")}: ${minta.nama}\n\n` +
      minta.item.map((x, i) => `${banyak ? `*Minifigure ${i + 1}*\n` : ""}${t("Character")}: ${x.siapa}\n${t("Quantity")}: ${x.jumlah}\n${t("Reference")}: ${rujukan(x.gambar.length)}`).join("\n\n");
  }
  function gambarMinta() {
    $("#minta-judul").textContent = mintaTerkirim ? t("Almost done") : "Custom request";
    $(".minta-alat").hidden = mintaTerkirim;
    if (mintaTerkirim) {
      const cara = sudahUnggah() ? "" : caraKirimGambar(), mac = /Mac/.test(navigator.platform);
      const bukaLagi = `<a class="tombol garis" target="_blank" rel="noopener" data-minta-buka href="${tautanWA(pesanMinta())}">${t(minta.dibuka ? "Open WhatsApp again" : "Open WhatsApp")}</a>`;
      const kembaliIsi = `<button class="tombol garis" type="button" data-minta-ubah>${t("Back")}</button>`;
      if (cara) {
        $("#minta-judul").textContent = t("Send your pictures");
        const satu = [t("Open WhatsApp"), cara === "salin" ? t("Press the button below. Your pictures are copied at the same time.") : t("Your request is already written there. Press send, then come back to this page.")];
        const dua = {
          salin: [t("Paste in the chat"), `<span class="tuts"><kbd>${mac ? "Cmd" : "Ctrl"}</kbd>+<kbd>V</kbd></span>${t("Click the message box and press these keys. Your pictures appear, then press send.")}`],
          bagi: [t("Send your pictures"), t("Press Send pictures, choose WhatsApp, then our chat ({nomor}).", { nomor: nomorToko })],
          manual: [t("Attach your pictures"), t("Use the attach button in the same chat.")],
        }[cara];
        $("#minta-isi").innerHTML = `<div class="data">
          <div class="jejer">${semuaGambar().map((x) => `<img src="${x.url}" alt="">`).join("")}</div>
          <p>${t("WhatsApp does not let a website send pictures for you, so there are two short steps.")}</p>
          <ol class="lanjutan"><li><strong>${satu[0]}</strong>${satu[1]}</li><li><strong>${dua[0]}</strong>${dua[1]}</li></ol></div>`;
        $("#minta-bawah").innerHTML = (cara === "salin" ? `<button class="tombol merah penuh" type="button" data-minta-salin-buka>${t("Copy pictures and open WhatsApp")}</button>`
          : cara === "bagi" && minta.dibuka ? `<button class="tombol merah penuh" type="button" data-minta-bagi>${t("Send pictures")}</button>`
          : `<a class="tombol merah penuh" target="_blank" rel="noopener" data-minta-buka href="${tautanWA(pesanMinta())}">${t("Open WhatsApp")}</a>`) +
          `<div class="dua">${kembaliIsi}${cara === "bagi" && minta.dibuka ? bukaLagi : `<button class="tombol garis" type="button" data-minta-salin>${t("Copy request")}</button>`}</div>`;
        return;
      }
      $("#minta-isi").innerHTML = `<div class="data">
        <p>${minta.dibuka ? t("Press send in WhatsApp so your request reaches us.")
          : `<strong>${t(sudahUnggah() ? "Your pictures are in. Open WhatsApp and press send to finish." : "Your request is ready. Open WhatsApp and press send to finish.")}</strong>`}</p>
        <p><strong>${t("WhatsApp did not open?")}</strong> ${t("Copy your request and send it to")} <strong>${aman(nomorToko)}</strong>.</p>
        <div class="kolom"><label for="minta-salinan">${t("Your request")}</label><textarea id="minta-salinan" rows="9" readonly>${aman(pesanMinta())}</textarea></div></div>`;
      // Unggahan yang lama membuat browser menolak membuka WhatsApp sendiri, jadi tombolnya yang ditonjolkan.
      $("#minta-bawah").innerHTML = minta.dibuka ? `<button class="tombol hijau penuh" type="button" data-minta-salin>${t("Copy request")}</button><div class="dua">${kembaliIsi}${bukaLagi}</div>`
        : `<a class="tombol merah penuh" target="_blank" rel="noopener" data-minta-buka href="${tautanWA(pesanMinta())}">${t("Open WhatsApp")}</a><div class="dua">${kembaliIsi}<button class="tombol garis" type="button" data-minta-salin>${t("Copy request")}</button></div>`;
      return;
    }
    const banyak = minta.item.length > 1;
    $("#minta-isi").innerHTML = `<form class="minta" novalidate>
      <div><div class="isian"><input id="minta-nama" type="text" autocomplete="name" placeholder=" " value="${aman(minta.nama)}" aria-describedby="minta-nama-salah"><label for="minta-nama">${t("Your name")}</label></div>
        <p class="salah" id="minta-nama-salah" role="alert"></p></div>
      ${minta.item.map((x, i) => (i === minta.aktif ? isianItem(x, i, banyak) : barisItem(x, i))).join("")}
    </form>`;
    $("#minta-bawah").innerHTML = `<p>${t("This is only a request. We agree on the design and price in the chat.")}</p>
      ${TOKO.whatsapp ? "" : `<p class="awas">${t("The shop’s WhatsApp number is not set yet in js/config.js.")}</p>`}
      <button class="tombol merah penuh" type="button" data-minta-kirim ${TOKO.whatsapp ? "" : "disabled"}>${t("Send on WhatsApp")}</button>`;
    aturJumlah(0); gambarFoto(); segarkanKosongkan();
    if (salahNama) periksaNama();
    if (salahSiapa) periksaSiapa();
  }
  const tombolBuang = (i) => `<button class="bulat" type="button" data-minta-buang="${i}" aria-label="${t("Remove minifigure {n}", { n: i + 1 })}">${ikon("tutup")}</button>`;
  function barisItem(x, i) {
    const n = x.gambar.length;
    return `<div class="baris-minta"><button type="button" data-minta-pilih="${i}">
      ${n ? `<img src="${x.gambar[0].url}" alt="">` : `<span class="nomor">${i + 1}</span>`}
      <span><strong>${aman(x.siapa || t("No character yet"))}</strong><small>${x.jumlah}× · ${n ? t(n === 1 ? "{n} picture" : "{n} pictures", { n }) : t("no pictures")}</small></span>
      <u>${t("Edit")}</u></button>${tombolBuang(i)}</div>`;
  }
  function isianItem(x, i, banyak) {
    return `<div class="satu-minta${banyak ? " kartu-minta" : ""}">
      ${banyak ? `<div class="atas-minta"><strong>Minifigure ${i + 1}</strong>${tombolBuang(i)}</div>` : ""}
      <div><p class="soal">${t("Who do you want?")}</p>
        <div class="isian"><input id="minta-siapa" type="text" autocomplete="off" placeholder=" " value="${aman(x.siapa)}" aria-describedby="minta-salah"><label for="minta-siapa">${t("Character name or idea")}</label></div>
        <p class="salah" id="minta-salah" role="alert"></p></div>
      <div role="group" aria-labelledby="minta-rujukan"><p class="soal" id="minta-rujukan">${t("Reference pictures")}</p>
        <div class="gambar-minta" id="minta-gambar"><label class="pilih-gambar">${ikon("tambah")}<span>${t("Add pictures")}</span>${sentuh.matches ? "" : `<small>${t("Click, drop or paste them here")}</small>`}<input id="minta-berkas" type="file" accept="image/*" multiple aria-describedby="minta-gambar-info"></label></div>
        <p class="salah" id="minta-gambar-salah" role="alert"></p>
        <small id="minta-gambar-info">${t(TOKO.unggahFoto ? "Up to {n} pictures. They reach the shop together with your request." : "Up to {n} pictures. You send them to us in WhatsApp in the next step.", { n: MAKS_GAMBAR })}</small></div>
      <div class="berapa" role="group" aria-labelledby="minta-berapa"><p class="soal" id="minta-berapa">${t("How many?")}</p>
        <div><button class="bulat" type="button" data-minta-n="-1" aria-label="${t("One less")}">${ikon("kurang")}</button><output id="minta-n" aria-live="polite"></output><button class="bulat" type="button" data-minta-n="1" aria-label="${t("One more")}">${ikon("tambah")}</button></div></div>
    </div>`;
  }
  // Buka satu minifigure untuk diisi; yang lain jadi baris ringkas.
  function bukaItem(i, fokus = true) {
    minta.aktif = i; salahGambar = ""; salahSiapa = false;
    gambarMinta();
    const kartu = $(".satu-minta");
    if (!tenang.matches) kartu.animate([{ transform: "translateY(18px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" });
    kartu.scrollIntoView({ block: "start", behavior: tenang.matches ? "instant" : "smooth" });
    if (fokus) $("#minta-siapa").focus({ preventScroll: true });
  }
  function tambahItem() {
    if (!periksaSiapa()) { $("#minta-siapa").focus(); return; } // yang ini diisi dulu
    const i = minta.item.findIndex((x) => x.siapa.length < 2);
    if (i < 0) minta.item.push(itemBaru());
    bukaItem(i < 0 ? minta.item.length - 1 : i);
  }
  function buangItem(i) {
    const [x] = minta.item.splice(i, 1), aktif = minta.aktif;
    x.gambar.forEach((y) => URL.revokeObjectURL(y.url));
    minta.aktif = Math.min(aktif > i ? aktif - 1 : aktif, minta.item.length - 1);
    minta.gagalSalin = false; gabungan = null;
    if (i === aktif) { bukaItem(minta.aktif, false); $("[data-minta-tambah]").focus(); } else { gambarMinta(); $("[data-minta-tambah]").focus(); }
  }
  function aturJumlah(d) {
    const x = kini(); x.jumlah = Math.min(99, Math.max(1, x.jumlah + d));
    $("#minta-n").textContent = x.jumlah;
    $("[data-minta-n='-1']").disabled = x.jumlah === 1;
    segarkanKosongkan();
  }
  // Tombol Clear hanya aktif kalau ada yang bisa dikosongkan.
  function segarkanKosongkan() {
    $("[data-minta-kosongkan]").disabled = !minta.nama && minta.item.length === 1 && kosong(kini()) && kini().jumlah === 1;
    $("[data-minta-tambah]").disabled = minta.item.length >= MAKS_MINTA;
  }
  async function kosongkanMinta() {
    const foto = [...document.querySelectorAll("#minta-gambar .ada")];
    if (foto.length && !tenang.matches) {
      foto.forEach((x) => x.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.5)", opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" }));
      await tidur(150);
    }
    semuaGambar().forEach((x) => URL.revokeObjectURL(x.url));
    Object.assign(minta, { nama: "", item: [itemBaru()], aktif: 0, terunggah: "" });
    salahGambar = ""; gabungan = null; salahNama = salahSiapa = false;
    gambarMinta(); $("#minta-isi").scrollTop = 0; $("#minta-nama").focus();
  }
  function periksaNama() {
    const sah = minta.nama.length > 1; salahNama = !sah;
    $("#minta-nama").setAttribute("aria-invalid", !sah);
    $("#minta-nama-salah").textContent = sah ? "" : t("Enter your name.");
    return sah;
  }
  function periksaSiapa() {
    const sah = kini().siapa.length > 1; salahSiapa = !sah;
    $("#minta-siapa").setAttribute("aria-invalid", !sah);
    $("#minta-salah").textContent = sah ? "" : t("Tell us which character you want.");
    return sah;
  }
  function pindahMinta(terkirim) {
    const lama = !tenang.matches && panelMinta.open ? potret(panelMinta) : null;
    mintaTerkirim = terkirim; gambarMinta(); $("#minta-isi").scrollTop = 0;
    if (lama) balik(lama, terkirim, panelMinta);
    $("#minta-judul").tabIndex = -1; $("#minta-judul").focus();
  }
  document.querySelectorAll("[data-minta]").forEach((b) => b.addEventListener("click", () => {
    $("#kabar").classList.remove("tampil");
    mintaTerkirim = false;
    rapikanBuku(panelMinta); gambarMinta(); lepasTutup(panelMinta);
    if (!panelMinta.open) panelMinta.showModal();
    $("#minta-isi").scrollTop = 0;
  }));
  panelMinta.addEventListener("submit", (e) => e.preventDefault());
  panelMinta.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input[type=text]")) e.preventDefault(); });
  panelMinta.addEventListener("input", (e) => {
    const x = e.target;
    if (x.id === "minta-nama") { minta.nama = x.value.trim(); segarkanKosongkan(); if (salahNama) periksaNama(); }
    else if (x.id === "minta-siapa") { kini().siapa = x.value.trim(); segarkanKosongkan(); if (salahSiapa) periksaSiapa(); }
    else if (x.id === "minta-berkas") { const f = [...x.files]; x.value = ""; tambahGambar(f); }
  });
  panelMinta.addEventListener("paste", (e) => { if (e.clipboardData.files.length) { e.preventDefault(); tambahGambar(e.clipboardData.files); } });
  // Gambar boleh dijatuhkan di mana saja di panel, tidak harus tepat di kotaknya.
  panelMinta.addEventListener("dragover", (e) => { e.preventDefault(); $("#minta-gambar")?.classList.add("menyeret"); });
  panelMinta.addEventListener("dragleave", (e) => { if (!panelMinta.contains(e.relatedTarget)) $("#minta-gambar")?.classList.remove("menyeret"); });
  panelMinta.addEventListener("drop", (e) => { e.preventDefault(); $("#minta-gambar")?.classList.remove("menyeret"); tambahGambar(e.dataTransfer.files); });
  const keBase64 = (f) => new Promise((ya, tidak) => {
    const r = new FileReader(); r.onload = () => ya(r.result.split(",")[1]); r.onerror = tidak; r.readAsDataURL(f);
  });
  async function unggahMinta() { // gambar ke Google Drive toko, daftarnya ke Google Sheet. Lihat google-drive/PANDUAN.txt
    const foto = await Promise.all(semuaGambar().map((x) => keBase64(x.file)));
    const item = minta.item.map((x) => ({ siapa: x.siapa, jumlah: x.jumlah, gambar: x.gambar.length }));
    const r = await fetch(TOKO.unggahFoto, { method: "POST", keepalive: !foto.length, body: JSON.stringify({ nama: minta.nama, item, foto, namaFoto: namaGambar() }), signal: AbortSignal.timeout(120000) });
    const { ok, link } = await r.json(); // "link" dari Kode.gs versi pertama
    if (!ok && !link) throw new Error("unggahan ditolak");
  }
  async function kirimMinta(b) {
    if (minta.item.length > 1) { // kartu yang belum disentuh tidak ikut dikirim
      const isi = minta.item.filter((x) => !kosong(x)), x = kini();
      if (isi.length && isi.length < minta.item.length) { minta.item = isi; minta.aktif = Math.max(0, isi.includes(x) ? isi.indexOf(x) : isi.length - 1); salahSiapa = false; gambarMinta(); b = $("[data-minta-kirim]"); }
    }
    const kurang = minta.item.findIndex((x) => x.siapa.length < 2);
    if (kurang >= 0 && kurang !== minta.aktif) bukaItem(kurang, false);
    const nama = periksaNama(), siapa = periksaSiapa();
    if (!nama || !siapa) { $(nama ? "#minta-siapa" : "#minta-nama").focus(); return; }
    if (semuaGambar().length && TOKO.unggahFoto && !sudahUnggah()) {
      b.disabled = true; b.textContent = t("Sending your pictures…");
      $("#minta-bawah p").textContent = t("This usually takes 10 to 30 seconds. Keep this page open."); $("#minta-isi").inert = $(".minta-alat").inert = true;
      try { await unggahMinta(); minta.terunggah = isiUnggahan(); } catch { /* lanjut dengan cara kedua */ }
      $("#minta-isi").inert = $(".minta-alat").inert = false;
      if (!panelMinta.open) return;
    }
    // Disiapkan sekarang, supaya tombol salin di halaman berikutnya langsung bisa dipakai.
    gabungan = !sudahUnggah() && caraKirimGambar() === "salin" ? gabungkan(semuaGambar()) : null;
    gabungan?.catch(() => {});
    // Tanpa gambar tidak perlu ditunggu: WhatsApp langsung terbuka, catatannya menyusul di belakang.
    if (!semuaGambar().length && TOKO.unggahFoto && !sudahCatat()) {
      const isi = minta.terunggah = isiUnggahan();
      unggahMinta().catch(() => { if (minta.terunggah === isi) minta.terunggah = ""; });
    }
    // Gambar yang harus dikirim sendiri: petunjuknya dibaca dulu, WhatsApp dibuka dari halaman berikutnya.
    minta.dibuka = Boolean((!semuaGambar().length || sudahUnggah()) && bukaWA(tautanWA(pesanMinta())));
    pindahMinta(true);
  }
  async function salinLaluBuka(b) {
    b.disabled = true;
    minta.gagalSalin = !(await salinGambar()); // sebelum WhatsApp terbuka, selagi halaman ini masih aktif
    minta.dibuka = true;
    bukaWA(tautanWA(pesanMinta()));
    if (minta.gagalSalin) gambarMinta(); else b.disabled = false;
  }
  async function bagiGambar(b) {
    try { await navigator.share({ files: berkasGambar() }); } catch (e) {
      if (e.name === "AbortError") return; // menu bagikan ditutup
      b.textContent = t("Could not send. Attach them in the chat.");
      setTimeout(() => { b.textContent = t("Send pictures"); }, 3200);
    }
  }
  panelMinta.addEventListener("click", (e) => {
    const n = e.target.closest("[data-minta-n]"), s = e.target.closest("[data-minta-salin]");
    if (n) aturJumlah(Number(n.dataset.mintaN));
    else if (s) salin(s, $("#minta-salinan") || { value: pesanMinta(), focus() {}, select() {} }, "Copy request");
    else if (e.target.closest("[data-minta-ubah]")) pindahMinta(false);
    else if (e.target.closest("[data-minta-kirim]")) kirimMinta(e.target.closest("[data-minta-kirim]"));
    else if (e.target.closest("[data-minta-salin-buka]")) salinLaluBuka(e.target.closest("[data-minta-salin-buka]"));
    else if (e.target.closest("[data-minta-buka]")) { if (!minta.dibuka) { minta.dibuka = true; setTimeout(gambarMinta, 400); } }
    else if (e.target.closest("[data-minta-kosongkan]")) kosongkanMinta();
    else if (e.target.closest("[data-minta-tambah]")) tambahItem();
    else if (e.target.closest("[data-minta-pilih]")) bukaItem(Number(e.target.closest("[data-minta-pilih]").dataset.mintaPilih), false);
    else if (e.target.closest("[data-minta-buang]")) buangItem(Number(e.target.closest("[data-minta-buang]").dataset.mintaBuang));
    else if (e.target.closest("[data-minta-bagi]")) bagiGambar(e.target.closest("[data-minta-bagi]"));
    else if (e.target.closest("[data-minta-hapus]")) {
      const [x] = kini().gambar.splice(Number(e.target.closest("[data-minta-hapus]").dataset.mintaHapus), 1);
      URL.revokeObjectURL(x.url); salahGambar = "";
      gambarBerubah(); $("#minta-berkas").focus();
    }
  });

  /* ---------- Kontak ---------- */
  const ig = TOKO.instagram.replace(/^@/, "");
  const tt = TOKO.tiktok.replace(/^@/, "");
  const tombolTikTok = () => !tt ? "" : `<a class="sosmed" target="_blank" rel="noopener" href="https://www.tiktok.com/@${encodeURIComponent(tt)}" aria-label="TikTok @${aman(tt)}">${ikon("tiktok")}<span><b>@${aman(tt)}</b></span></a>`;
  $("#tiktok").innerHTML = tombolTikTok();
  const gambarKontak = () => $("#kontak").innerHTML =
    (TOKO.whatsapp ? `<a class="tombol krem" target="_blank" rel="noopener" href="${tautanWA(t("Hi Konpalkon Bricks, I have a question about your minifigures."))}">${t("Chat on WhatsApp")}</a>` : "") +
    (ig ? `<a class="tombol garis" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(ig)}">Instagram @${aman(ig)}</a>` : "") +
    (tt ? `<div class="t-sosmed">${tombolTikTok()}</div>` : "") || `<a class="tombol krem" href="#collection">${t("Browse the collection")}</a>`;

  $("#kontak").addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    e.preventDefault();
    if (!bukaWA(a.href)) kabari(t("WhatsApp did not open? Message us at {nomor}", { nomor: nomorToko }));
  });

  /* ---------- Ganti bahasa ----------
     Pembeli tetap di langkah yang sama dan isian formulirnya tidak hilang. */
  Bahasa.pasang(() => {
    $("#kabar").classList.remove("tampil");
    gambarPilih(); gambarGrid(); gambarKontak(); Gerak.segarkan();
    if (panelMinta.open) { const y = $("#minta-isi").scrollTop; gambarMinta(); $("#minta-isi").scrollTop = y; }
    if (langkah === "keranjang") { perbarui(); return; }
    const merah = langkah === "data" ? KOLOM.filter((c) => $("#p-" + c.k).getAttribute("aria-invalid") === "true") : [];
    const gulir = $("#isi").scrollTop;
    gambarLangkah(false);
    merah.forEach(periksa);
    $("#isi").scrollTop = gulir;
  });

  gambarPilih(); gambarGrid(); gambarKontak(); perbarui();

  // Dibuka lewat tautan seperti .../#how-to-order: posisinya baru benar setelah produk digambar.
  addEventListener("load", () => {
    const el = /^#[\w-]+$/.test(location.hash) && location.hash !== "#top" && $(location.hash);
    if (el) el.scrollIntoView();
    requestAnimationFrame(() => document.documentElement.classList.add("siap"));
  }, { once: true });
}
