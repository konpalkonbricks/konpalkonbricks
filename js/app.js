{
  const $ = (s) => document.querySelector(s);
  const rp = (n) => "Rp" + n.toLocaleString("id-ID");
  const aman = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const t = Bahasa.t; // t("English text") = teks sesuai bahasa yang dipilih, lihat js/bahasa.js
  const cariProduk = (id) => PRODUK.find((p) => p.id === id);
  const nama = (id) => cariProduk(id).nama;

  /* ---------- Koleksi ---------- */
  // Warna kartu mengikuti urutan tampil supaya kartu bersebelahan tidak pernah sama.
  const WARNA = ["kuning", "merah", "hijau", "zaitun", "merah", "kuning", "zaitun", "hijau"];
  let jalur = [], kata = "";
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");

  const beli = (p) => `<div class="beli"><strong>${rp(p.harga)}</strong>${p.habis
    ? `<button class="tombol krem" type="button" disabled>${t("Sold out")}</button>`
    : `<button class="tombol krem" type="button" data-tambah="${p.id}" aria-label="${t("Add {nama} to cart", { nama: aman(p.nama) })}"><span>${t("Add")}</span>${ikon("tambah")}</button>`}</div>`;
  const stiker = (c) => {
    const [atas, bawah = ""] = t(c.join("|")).split("|");
    return `<div class="stiker" aria-hidden="true"><svg><use href="#i-stiker"/></svg><span><b>${aman(atas)}</b>${aman(bawah)}</span></div>`;
  };

  const kartu = (p, i) => `
    <article class="kartu ${p.segera ? "segera" : ""} ${WARNA[i % 8]}">
      ${p.segera
        ? `<div class="foto"><img src="assets/figur/segera.webp" alt="" width="720" height="744" loading="lazy"></div>${stiker(["Photo", "soon"])}`
        : `<button class="foto" type="button" data-detail="${p.id}" aria-label="${t("View {nama}", { nama: aman(p.nama) })}">
        <img src="assets/foto/${p.id}.webp" alt="" width="960" height="960" loading="lazy">
      </button>${p.cap ? stiker(p.cap) : ""}`}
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
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") main(1); });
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
    $("#grid").querySelectorAll(".kartu").forEach(pasangStiker);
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
  function pindahFolder(gambar) {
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
    const waktu = { duration: 750, easing: "cubic-bezier(.45,.05,.2,1)" };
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
    const d = Number(b.dataset.d), n = b.dataset.n;
    const sebelum = jalur.join("/");
    const lepas = d > 0 && d === jalur.length - 1 && jalur[d] === n; // klik pilihan terakhir lagi = naik satu tingkat
    jalur = n && !lepas ? [...jalur.slice(0, d), n] : jalur.slice(0, d);
    if (jalur.join("/") === sebelum) return;
    pindahFolder(() => { gambarPilih(); gambarGrid(); });
    [...document.querySelectorAll("#filter button")].find((x) => x.dataset.d === String(d) && x.dataset.n === n).focus({ preventScroll: true });
  };
  $("#cari").oninput = (e) => { kata = e.target.value; gambarGrid(); };
  $("#buka-cari").onclick = () => {
    tutupMenu();
    $("#collection").scrollIntoView();
    $("#cari").focus({ preventScroll: true });
  };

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
  function keLangkah(l) {
    langkah = l;
    if (l === "keranjang") perbarui(); else gambarLangkah();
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

  function perbarui() {
    try { localStorage.setItem(SIMPAN, JSON.stringify(isi)); } catch { /* mode privat */ }
    const n = banyak(), lencana = $("#jumlah");
    lencana.textContent = n; lencana.hidden = !n;
    $("#buka-keranjang").setAttribute("aria-label", n ? t("Cart, {barang}", { barang: hitung(n) }) : t("Cart, empty"));
    langkah = "keranjang";
    $("#keranjang-judul").textContent = t("Your cart");
    $("#laci-kiri").textContent = n ? hitung(n) : "";
    $("#isi").innerHTML = isi.length ? isi.map((x, i) => {
      const j = aman(judulBarang(x));
      return `<div class="baris">
        <div class="mini"><img src="assets/foto/${x.kunci}.webp" alt=""></div>
        <h3>${j}</h3>
        <strong>${rp(harga(x) * x.jumlah)}</strong>
        <div class="atur">
          <button type="button" data-i="${i}" data-u="-1" aria-label="${t("Remove one {nama}", { nama: j })}">${ikon("kurang")}</button>
          <output>${x.jumlah}</output>
          <button type="button" data-i="${i}" data-u="1" aria-label="${t("Add one {nama}", { nama: j })}">${ikon("tambah")}</button>
          <button type="button" class="hapus" data-i="${i}" data-u="0" aria-label="${t("Remove {nama} from cart", { nama: j })}">${t("Remove")}</button>
        </div></div>`;
    }).join("") : `<div class="laci-kosong"><img src="assets/figur/scarecrow.webp" alt=""><p>${t("Your cart is empty. Scarecrow has been standing here all day.")}</p><button class="tombol hijau" type="button" data-tutup>${t("Browse the collection")}</button></div>`;
    $("#bayar").innerHTML = isi.length ? `
      ${subtotal()}
      ${TOKO.whatsapp ? "" : `<p class="awas">${t("The shop’s WhatsApp number is not set yet in js/config.js.")}</p>`}
      <button class="tombol merah penuh" type="button" data-langkah="data">${t("Order now")}</button>` : "";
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
  $("#buka-keranjang").onclick = () => { tutupMenu(); $("#kabar").classList.remove("tampil"); perbarui(); lepasTutup(); if (!$("#keranjang").open) $("#keranjang").showModal(); };

  /* ---------- Detail produk ---------- */
  function bukaDetail(p) {
    $("#detail").innerHTML = `<div class="detail">
      <img src="assets/foto/${p.id}.webp" alt="${t("Original photo of the {nama} minifigure on a green cutting mat", { nama: aman(p.nama) })}" width="960" height="960">
      <div>
        <button class="bulat" type="button" data-tutup aria-label="${t("Close")}">${ikon("tutup")}</button>
        <h2 id="detail-nama">${aman(p.nama)}</h2>
        ${beli(p)}
      </div></div>`;
    $("#detail").showModal();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tambah]"), d = e.target.closest("[data-detail]");
    if (b) { tambah({ kunci: b.dataset.tambah }); if ($("#detail").open) $("#detail").close(); }
    else if (d) bukaDetail(cariProduk(d.dataset.detail));
    else if (e.target.closest("[data-tutup]") || (tekanDiLuar && diLuar(e))) {
      const d = e.target.closest("dialog");
      if (d.id === "keranjang") tutupLaci(); else d.close();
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
    gambarPilih(); gambarGrid(); gambarKontak();
    if (langkah === "keranjang") { perbarui(); return; }
    const merah = langkah === "data" ? KOLOM.filter((c) => $("#p-" + c.k).getAttribute("aria-invalid") === "true") : [];
    const gulir = $("#isi").scrollTop;
    gambarLangkah(false);
    merah.forEach(periksa);
    $("#isi").scrollTop = gulir;
  });

  gambarPilih(); gambarGrid(); gambarKontak(); perbarui();
}
