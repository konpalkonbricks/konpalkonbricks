{
  const $ = (s) => document.querySelector(s);
  const rp = (n) => "Rp" + n.toLocaleString("id-ID");
  const aman = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const cariProduk = (id) => PRODUK.find((p) => p.id === id);
  const nama = (id) => cariProduk(id).nama;

  /* ---------- Koleksi ---------- */
  // Warna kartu mengikuti urutan tampil supaya kartu bersebelahan tidak pernah sama.
  const WARNA = ["kuning", "merah", "hijau", "zaitun", "merah", "kuning", "zaitun", "hijau"];
  let jalur = [], kata = "";
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");

  const beli = (p) => `<div class="beli"><strong>${rp(p.harga)}</strong>${p.habis
    ? `<button class="tombol krem" type="button" disabled>Sold out</button>`
    : `<button class="tombol krem" type="button" data-tambah="${p.id}" aria-label="Add ${aman(p.nama)} to cart"><span>Add</span>${ikon("tambah")}</button>`}</div>`;
  const stiker = (c) => `<div class="stiker" aria-hidden="true"><svg><use href="#i-stiker"/></svg><span><b>${aman(c[0])}</b>${aman(c[1] || "")}</span></div>`;

  const kartu = (p, i) => `
    <article class="kartu ${p.segera ? "segera" : ""} ${WARNA[i % 8]}">
      ${p.segera
        ? `<div class="foto"><img src="assets/figur/segera.webp" alt="" width="720" height="744" loading="lazy"></div>${stiker(["Photo", "soon"])}`
        : `<button class="foto" type="button" data-detail="${p.id}" aria-label="View ${aman(p.nama)}">
        <img src="assets/foto/${p.id}.webp" alt="" width="960" height="960" loading="lazy">
      </button>${p.cap ? stiker(p.cap) : ""}`}
      <div class="info">
        <h3>${aman(p.nama)}</h3>
        ${p.segera ? `<div class="beli">${p.harga ? `<strong>${rp(p.harga)}</strong>` : ""}<span>Coming soon</span></div>` : beli(p)}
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
    $("#kosong").textContent = belumIsi ? `${jalur[jalur.length - 1]} minifigures are coming soon.`
      : "No characters match that. Try another word or pick a different folder.";
    // Hanya karakter yang fotonya sudah ada yang dihitung.
    const ada = cocok.filter((p) => !p.segera).length;
    $("#cip").textContent = belumIsi || (cocok.length && !ada) ? "Coming soon" : ada + (ada === 1 ? " character" : " characters");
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
        (d ? "" : tombol("All", "", !jalur.length)) +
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
    const x = new DOMMatrix(getComputedStyle(lembar).transform).m41;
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
    const waktu = { duration: 600, easing: "cubic-bezier(.5,0,.15,1)" };
    hantu.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${-lebar}px)` }], { ...waktu, fill: "forwards" })
      .onfinish = () => hantu.remove();
    gerakan = [
      lembar.animate([{ transform: `translateX(${x + lebar}px)` }, { transform: "translateX(0)" }], waktu),
      // Tinggi dan posisi ikut bergerak halus supaya bagian di bawahnya tidak melompat.
      panggung.animate([{ height: lama.height + "px", transform: `translateY(${lama.top - baru.top}px)` },
        { height: baru.height + "px", transform: "translateY(0)" }], waktu),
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
  const hitung = (n) => n + (n === 1 ? " item" : " items");
  const total = () => isi.reduce((n, x) => n + x.jumlah * harga(x), 0);

  let jam;
  function kabari(t) {
    const k = $("#kabar");
    k.textContent = t; k.classList.add("tampil");
    clearTimeout(jam); jam = setTimeout(() => k.classList.remove("tampil"), 2600);
  }
  function tambah(b) {
    const ada = isi.find((x) => x.kunci === b.kunci);
    if (ada) ada.jumlah++; else isi.push({ ...b, jumlah: 1 });
    perbarui();
    kabari(`${judulBarang(b)} added to cart (${hitung(banyak())})`);
  }

  function pesanWA() {
    const baris = isi.map((x, i) => `${i + 1}. ${judulBarang(x)} x${x.jumlah} = ${rp(harga(x) * x.jumlah)}`);
    return `Hi Konpalkon Bricks, I would like to order:\n\n${baris.join("\n")}\n\nSubtotal: ${rp(total())}\n\n` +
      `Name: ${pembeli.nama}\nPhone: ${pembeli.hp}\nShipping address: ${pembeli.alamat}`;
  }
  const tautanWA = (t) => `https://wa.me/${TOKO.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(t)}`;
  const nomorToko = TOKO.whatsapp.replace(/\D/g, "").replace(/^62/, "0");
  function bukaWA(url) {
    const w = window.open(url, "_blank");
    if (w) try { w.opener = null; } catch { /* sudah pindah ke WhatsApp */ }
    return w;
  }

  /* Isi laci punya tiga langkah: "keranjang", "data" (formulir pemesan), lalu "kirim".
     Data pembeli hanya disimpan selama halaman terbuka. */
  let langkah = "keranjang";
  const pembeli = { nama: "", hp: "", alamat: "" };
  const KOLOM = [
    { k: "nama", label: "Full name", atribut: 'type="text" autocomplete="name"',
      salah: "Enter your name.", sah: (v) => v.length > 1 },
    { k: "hp", label: "Phone number", atribut: 'type="tel" inputmode="tel" autocomplete="tel"', bantu: "Example: 0812 3456 7890",
      salah: "Enter a valid phone number, for example 0812 3456 7890.", sah: (v) => /^\+?\d{9,15}$/.test(v.replace(/[\s().-]/g, "")) },
    { k: "alamat", label: "Shipping address", atribut: 'rows="4" autocomplete="street-address"', bantu: "Street, house number, district, city and postal code",
      salah: "Enter your full shipping address.", sah: (v) => v.length >= 10 },
  ];
  const kolom = ({ k, label, atribut, bantu }) => {
    const umum = `id="p-${k}" name="${k}" ${atribut} required aria-describedby="${bantu ? `b-${k} ` : ""}s-${k}"`;
    return `<div class="kolom"><label for="p-${k}">${label}</label>
      ${bantu ? `<small id="b-${k}">${bantu}</small>` : ""}
      ${k === "alamat" ? `<textarea ${umum}>${aman(pembeli[k])}</textarea>` : `<input ${umum} value="${aman(pembeli[k])}">`}
      <p class="salah" id="s-${k}" role="alert"></p></div>`;
  };
  const subtotal = () => `<div><span>Subtotal</span><strong>${rp(total())}</strong></div>
      <p>Shipping from Depok not included.</p>`;
  const kembali = `<button class="kembali" type="button" data-langkah="keranjang">Back to cart</button>`;

  function periksa(c) {
    const el = $("#p-" + c.k), ok = c.sah(pembeli[c.k] = el.value.trim());
    el.setAttribute("aria-invalid", !ok);
    $("#s-" + c.k).textContent = ok ? "" : c.salah;
    return ok;
  }
  function gambarLangkah() {
    $("#keranjang-judul").textContent = langkah === "data" ? "Your details" : "Almost done";
    if (langkah === "data") {
      $("#isi").innerHTML = `${kembali}<form class="data" novalidate>${KOLOM.map(kolom).join("")}</form>`;
      $("#bayar").innerHTML = `${subtotal()}<button class="tombol merah penuh" type="button" data-kirim>Send Order on WhatsApp</button>`;
      $("#p-nama").focus();
      return;
    }
    $("#isi").innerHTML = `${kembali}<div class="data">
      <p>Press send in WhatsApp to place your order. We will confirm stock, shipping cost and payment there.</p>
      <p><strong>WhatsApp did not open?</strong> Copy your order and send it to <strong>${aman(nomorToko)}</strong>.</p>
      <div class="kolom"><label for="salinan">Your order</label><textarea id="salinan" rows="11" readonly>${aman(pesanWA())}</textarea></div></div>`;
    $("#bayar").innerHTML = `<button class="tombol hijau penuh" type="button" data-salin>Copy order</button>
      <a class="tombol garis penuh" target="_blank" rel="noopener" href="${tautanWA(pesanWA())}">Open WhatsApp again</a>`;
    $("#isi").scrollTop = 0;
    $("#keranjang-judul").tabIndex = -1; $("#keranjang-judul").focus();
  }
  function keLangkah(l) {
    langkah = l;
    if (l === "keranjang") perbarui(); else gambarLangkah();
  }
  function kirim() {
    const salah = KOLOM.filter((c) => !periksa(c));
    if (salah.length) { $("#p-" + salah[0].k).focus(); return; }
    bukaWA(tautanWA(pesanWA()));
    keLangkah("kirim");
  }
  async function salin(b) {
    const t = $("#salinan");
    let ok = false;
    try { await navigator.clipboard.writeText(t.value); ok = true; } catch {
      t.focus(); t.select();
      try { ok = document.execCommand("copy"); } catch { /* teksnya tetap terpilih untuk disalin manual */ }
    }
    b.textContent = ok ? "Copied" : "Text selected, copy it now";
    setTimeout(() => { b.textContent = "Copy order"; }, 2600);
  }
  $("#keranjang").addEventListener("click", (e) => {
    const l = e.target.closest("[data-langkah]"), s = e.target.closest("[data-salin]");
    if (l) { keLangkah(l.dataset.langkah); if (langkah === "keranjang") $("#keranjang [data-langkah], #keranjang [data-tutup]").focus(); }
    else if (e.target.closest("[data-kirim]")) kirim();
    else if (s) salin(s);
  });
  // Enter dan tombol dipasang sendiri karena pratinjau file sering memblokir pengiriman formulir.
  $("#isi").addEventListener("submit", (e) => e.preventDefault());
  $("#isi").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".data input")) { e.preventDefault(); kirim(); }
  });
  $("#isi").addEventListener("input", (e) => {
    const c = langkah === "data" && KOLOM.find((x) => "p-" + x.k === e.target.id); if (!c) return;
    pembeli[c.k] = e.target.value.trim();
    if (e.target.getAttribute("aria-invalid") === "true") periksa(c);
  });

  function perbarui() {
    try { localStorage.setItem(SIMPAN, JSON.stringify(isi)); } catch { /* mode privat */ }
    const n = banyak(), lencana = $("#jumlah");
    lencana.textContent = n; lencana.hidden = !n;
    $("#buka-keranjang").setAttribute("aria-label", n ? `Cart, ${hitung(n)}` : "Cart, empty");
    langkah = "keranjang";
    $("#keranjang-judul").textContent = "Your cart";
    $("#isi").innerHTML = isi.length ? isi.map((x, i) => {
      const j = aman(judulBarang(x));
      return `<div class="baris">
        <div class="mini"><img src="assets/foto/${x.kunci}.webp" alt=""></div>
        <h3>${j}</h3>
        <strong>${rp(harga(x) * x.jumlah)}</strong>
        <div class="atur">
          <button type="button" data-i="${i}" data-u="-1" aria-label="Remove one ${j}">${ikon("kurang")}</button>
          <output>${x.jumlah}</output>
          <button type="button" data-i="${i}" data-u="1" aria-label="Add one ${j}">${ikon("tambah")}</button>
          <button type="button" class="hapus" data-i="${i}" data-u="0" aria-label="Remove ${j} from cart">Remove</button>
        </div></div>`;
    }).join("") : `<div class="laci-kosong"><img src="assets/figur/scarecrow.webp" alt=""><p>Your cart is empty. Scarecrow has been standing here all day.</p><button class="tombol hijau" type="button" data-tutup>Browse the collection</button></div>`;
    $("#bayar").innerHTML = isi.length ? `
      ${subtotal()}
      ${TOKO.whatsapp ? "" : `<p class="awas">The shop’s WhatsApp number is not set yet in js/config.js.</p>`}
      <button class="tombol merah penuh" type="button" data-langkah="data">Order now</button>` : "";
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
  $("#buka-keranjang").onclick = () => { tutupMenu(); $("#kabar").classList.remove("tampil"); perbarui(); $("#keranjang").showModal(); };

  /* ---------- Detail produk ---------- */
  function bukaDetail(p) {
    $("#detail").innerHTML = `<div class="detail">
      <img src="assets/foto/${p.id}.webp" alt="Original photo of the ${aman(p.nama)} minifigure on a green cutting mat" width="960" height="960">
      <div>
        <button class="bulat" type="button" data-tutup aria-label="Close">${ikon("tutup")}</button>
        <h2 id="detail-nama">${aman(p.nama)}</h2>
        ${beli(p)}
      </div></div>`;
    $("#detail").showModal();
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tambah]"), d = e.target.closest("[data-detail]");
    if (t) { tambah({ kunci: t.dataset.tambah }); if ($("#detail").open) $("#detail").close(); }
    else if (d) bukaDetail(cariProduk(d.dataset.detail));
    else if (e.target.closest("[data-tutup]") || e.target.matches("dialog")) e.target.closest("dialog").close();
  });

  /* ---------- Kontak ---------- */
  const ig = TOKO.instagram.replace(/^@/, "");
  $("#kontak").innerHTML =
    (TOKO.whatsapp ? `<a class="tombol krem" target="_blank" rel="noopener" href="${tautanWA("Hi Konpalkon Bricks, I have a question about your minifigures.")}">Chat on WhatsApp</a>` : "") +
    (ig ? `<a class="tombol garis" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(ig)}">Instagram @${aman(ig)}</a>` : "") ||
    `<a class="tombol krem" href="#collection">Browse the collection</a>`;

  $("#kontak").addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    e.preventDefault();
    if (!bukaWA(a.href)) kabari(`WhatsApp did not open? Message us at ${nomorToko}`);
  });

  gambarPilih(); gambarGrid(); perbarui();
}
