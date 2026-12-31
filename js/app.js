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
    $("#cip").textContent = belumIsi || (cocok.length && !ada) ? t("Coming soon") : t(ada === 1 ? "{n} character" : "{n} characters", { n: ada });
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
    gambar();
    // Foto yang langsung terlihat dimuat sekarang juga, jangan menunggu masuk layar.
    [...lembar.querySelectorAll("img")].slice(0, 8).forEach((i) => { i.loading = "eager"; });
    const baru = panggung.getBoundingClientRect(), lebar = document.documentElement.clientWidth;
    panggung.append(hantu);
    panggung.classList.add("gerak");
    const waktu = { duration: durasi, easing: "cubic-bezier(.45,.05,.2,1)" };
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
  $("#cari").oninput = (e) => { batalJelajah(); kata = e.target.value; gambarGrid(); };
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
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const tujuan = $(a.getAttribute("href")); if (!tujuan) return;
    e.preventDefault();
    if (tujuan.id === "top") scrollTo({ top: 0 }); else tujuan.scrollIntoView();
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
  function potret() {
    const laci = $("#keranjang"), hal = document.createElement("div");
    hal.className = "halaman";
    const asli = [...laci.children].filter((x) => !x.matches(".buku, .muka-laci"));
    hal.append(...asli.map((x) => x.cloneNode(true)));
    // Isian dan posisi gulir tidak ikut tersalin, jadi dipindahkan sendiri.
    const kolomAsli = asli.flatMap((x) => [...x.querySelectorAll("input, textarea")]);
    hal.querySelectorAll("input, textarea").forEach((x, i) => { x.value = kolomAsli[i].value; x.checked = kolomAsli[i].checked; });
    hal.querySelectorAll("[id]").forEach((x) => { x.classList.add("s-" + x.id); x.removeAttribute("id"); });
    hal.dataset.gulir = $("#isi").scrollTop;
    return hal;
  }
  function rapikanBuku() {
    const laci = $("#keranjang");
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
  async function balik(lama, maju) {
    rapikanBuku(); // dibalik lagi sebelum selesai: langsung ke yang baru
    const laci = $("#keranjang"), buku = document.createElement("div"), gerak = maju ? lama : potret();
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
    if (buku.isConnected) rapikanBuku();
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
  async function salin(b) {
    const kotak = $("#salinan");
    let ok = false;
    try { await navigator.clipboard.writeText(kotak.value); ok = true; } catch {
      kotak.focus(); kotak.select();
      try { ok = document.execCommand("copy"); } catch { /* teksnya tetap terpilih untuk disalin manual */ }
    }
    b.textContent = t(ok ? "Copied" : "Text selected, copy it now");
    setTimeout(() => { b.textContent = t("Copy order"); }, 2600);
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
  function hapusPilihan() {
    const baris = [...document.querySelectorAll("#isi .terpilih")];
    isi = isi.filter((x) => !dipilih.has(x.kunci));
    mengatur = false;
    simpanKeranjang(); gambarBawah();
    const selesai = () => {
      $("#isi").inert = false;
      if (langkah !== "keranjang") return;
      perbarui();
      ($("[data-atur]") || $("#keranjang [data-tutup]")).focus({ preventScroll: true });
    };
    if (tenang.matches) { selesai(); return; }
    $("#isi").inert = true; // nomor urut barisnya baru benar setelah digambar ulang
    Promise.allSettled(baris.map((el, i) => {
      el.style.overflow = "hidden";
      return el.animate([{ height: el.offsetHeight + "px" }, { transform: "translateX(60px)", opacity: 0, offset: 0.5, height: el.offsetHeight + "px" },
        { transform: "translateX(60px)", opacity: 0, height: "0px", paddingTop: "0px", paddingBottom: "0px", borderWidth: "0px" }],
      { duration: 380, delay: Math.min(i, 5) * 45, easing: HALUS, fill: "forwards" }).finished;
    })).then(selesai);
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
  function perbarui() {
    simpanKeranjang();
    langkah = "keranjang";
    $("#keranjang-judul").textContent = t("Your cart");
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
    }).join("") : `<div class="laci-kosong"><img src="assets/figur/scarecrow.webp" alt=""><p>${t("Your cart is empty. Scarecrow has been standing here all day.")}</p><button class="tombol hijau" type="button" data-ke-produk>${t("Browse the collection")}</button></div>`;
    gambarBawah();
  }
  $("#isi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-u]"); if (!b) return;
    const i = Number(b.dataset.i), u = Number(b.dataset.u), x = isi[i];
    x.jumlah = u ? x.jumlah + u : 0;
    if (x.jumlah < 1) isi.splice(i, 1);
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
  let jedaTutup = 0;
  function lepasTutup() { clearTimeout(jedaTutup); $("#keranjang").classList.remove("menutup"); }
  function tutupLaci() {
    const d = $("#keranjang");
    if (!d.open || d.classList.contains("menutup")) return;
    if (tenang.matches) { d.close(); return; }
    d.classList.add("menutup");
    jedaTutup = setTimeout(() => { lepasTutup(); d.close(); }, 330);
  }
  $("#keranjang").addEventListener("cancel", (e) => { if (e.target.id === "keranjang") { e.preventDefault(); tutupLaci(); } }); // tombol Esc
  // "Browse the collection" di keranjang kosong: laci menutup, lalu halaman bergulir ke produk.
  // Bergulirnya menunggu laci tertutup, karena fokus yang kembali ke tombol keranjang menghentikan guliran.
  $("#keranjang").addEventListener("click", (e) => {
    if (!e.target.closest("[data-ke-produk]")) return;
    if (!$("#kosong").hidden) { jalur = []; kata = $("#cari").value = ""; gambarPilih(); gambarGrid(); } // jangan mendarat di folder kosong
    $("#keranjang").addEventListener("close", () => requestAnimationFrame(() => $("#collection").scrollIntoView()), { once: true });
    tutupLaci();
  });
  $("#buka-keranjang").onclick = () => { tutupMenu(); $("#kabar").classList.remove("tampil"); mengatur = false; rapikanBuku(); perbarui(); lepasTutup(); if (!$("#keranjang").open) $("#keranjang").showModal(); };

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
      if (e.target.closest("dialog").id === "keranjang") tutupLaci(); else tutupDetail();
    }
  });

  /* ---------- Kontak ---------- */
  const ig = TOKO.instagram.replace(/^@/, "");
  const gambarKontak = () => $("#kontak").innerHTML =
    (TOKO.whatsapp ? `<a class="tombol krem" target="_blank" rel="noopener" href="${tautanWA(t("Hi Konpalkon Bricks, I have a question about your minifigures."))}">${t("Chat on WhatsApp")}</a>` : "") +
    (ig ? `<a class="tombol garis" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(ig)}">Instagram @${aman(ig)}</a>` : "") ||
    `<a class="tombol krem" href="#collection">${t("Browse the collection")}</a>`;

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
