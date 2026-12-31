/* Pemilih wilayah untuk alamat kirim: provinsi > kota > kecamatan > kode pos.
   Data diambil langsung dari API Wilayah Indonesia (lisensi MIT):
   https://github.com/bahrye/api-wilayah-indonesia
   Yang dikirim ke sana hanya kode wilayah, bukan nama, nomor HP, atau alamat pembeli. */
const Wilayah = (() => {
  const API = "https://api-wilayah-indo.pages.dev/api/";
  const TINGKAT = [
    { nama: "Province", cari: "Search province", url: () => "provinsi" },
    { nama: "City", cari: "Search city", url: (p) => "kabupaten?provinsi=" + p[0].kode },
    { nama: "District", cari: "Search district", url: (p) => "kecamatan?kabupaten=" + p[1].kode },
    { nama: "Postal code", cari: "Search postal code or village", url: (p) => "desa?kecamatan=" + p[2].kode },
  ];
  // Nama yang lebih akrab untuk pembeli. "cari" = kata lain yang juga ketemu saat diketik.
  const PANGGILAN = {
    19: { nama: "Bangka Belitung", cari: "kepulauan" },
    31: { nama: "DKI Jakarta", cari: "daerah khusus ibukota" },
    34: { nama: "DI Yogyakarta", cari: "daerah istimewa jogja" },
  };
  const t = Bahasa.t;
  const aman = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ikon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const jari = matchMedia("(pointer: coarse)");

  let pilih = [];      // yang sudah dipilih, urut sesuai TINGKAT
  let manual = null;   // teks bebas kalau daftar tidak bisa dimuat
  let tab = 0, daftar = [], aktif = -1, urutan = 0, terbuka = false, el = null, ubah = () => {};

  /* ---------- Data ---------- */
  const simpanan = new Map();
  function ambil(url) {
    if (!simpanan.has(url)) {
      const batas = new AbortController(), jam = setTimeout(() => batas.abort(), 12000);
      const janji = fetch(API + url, { signal: batas.signal, referrerPolicy: "no-referrer" })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .finally(() => clearTimeout(jam));
      janji.catch(() => simpanan.delete(url)); // gagal: boleh dicoba lagi
      simpanan.set(url, janji);
    }
    return simpanan.get(url);
  }
  const polos = (n) => n.replace(/^(Kabupaten|Kota) /i, "");
  function rapikan(i, data) {
    if (i < 3) return data.map((d) => ({ kode: d.kode, nama: d.nama.replace(" Administrasi", ""), ...(i ? {} : PANGGILAN[d.kode]) }))
      .sort((a, b) => polos(a.nama).localeCompare(polos(b.nama), "id"));
    // Satu kode pos bisa dipakai beberapa kelurahan, jadi digabung.
    const pos = new Map();
    for (const d of data) if (/^\d{5}$/.test(d.kodepos)) pos.set(d.kodepos, [...(pos.get(d.kodepos) || []), d.nama]);
    return [...pos].sort().map(([k, desa]) => ({ kode: k, nama: k, ket: desa.join(", ") }));
  }

  /* ---------- Tampilan ---------- */
  const lengkap = () => manual !== null ? manual.length >= 10 && /\d{5}/.test(manual) : pilih.length === 4;
  const ringkas = () => pilih.map((x) => x.nama).join(", ");
  // Untuk pesan pesanan: "Pancoran Mas, Kota Depok, Jawa Barat 16431"
  const tulis = (d) => typeof d.manual === "string" ? d.manual
    : d.pilih.length === 4 ? `${d.pilih[2].nama}, ${d.pilih[1].nama}, ${d.pilih[0].nama} ${d.pilih[3].nama}` : "";
  const teks = () => tulis({ manual, pilih });

  const label = () => `<label for="p-wilayah">${t("Province, city, district, postal code")}</label>`;
  const html = () => `<div class="isian penuh wilayah" id="wilayah">${manual !== null
    ? `<input id="p-wilayah" type="text" placeholder=" " autocomplete="off" required aria-describedby="s-wilayah" value="${aman(manual)}">
      ${label()}`
    : `<input id="p-wilayah" type="text" placeholder=" " autocomplete="off" autocapitalize="off" spellcheck="false" readonly required
        role="combobox" aria-expanded="false" aria-controls="w-daftar" aria-autocomplete="list" aria-describedby="s-wilayah" value="${aman(ringkas())}">
      ${label()}
      <button class="w-cari" type="button" tabindex="-1" aria-label="${t("Search")}" hidden>${ikon("cari")}</button>
      <span class="w-panah">${ikon("bawah")}</span>
      <div class="w-panel" hidden>
        <div class="w-tab">${TINGKAT.map((x, i) => `<button type="button" data-tab="${i}">${t(x.nama)}</button>`).join("")}</div>
        <div class="w-daftar" id="w-daftar" role="listbox" tabindex="-1"></div>
        <div class="w-info" role="status"></div>
      </div>`}
    <p class="salah" id="s-wilayah" role="alert"></p></div>`;

  const q = (s) => el.querySelector(s);
  function tandai(i, gulir = true) {
    const o = el.querySelectorAll("[role=option]");
    o[aktif]?.classList.remove("aktif");
    aktif = o.length ? Math.max(0, Math.min(i, o.length - 1)) : -1;
    const x = o[aktif];
    if (!x) { q("input").removeAttribute("aria-activedescendant"); return; }
    x.classList.add("aktif");
    q("input").setAttribute("aria-activedescendant", x.id);
    const d = q(".w-daftar");
    if (gulir && x.offsetTop < d.scrollTop) d.scrollTop = x.offsetTop;
    else if (gulir && x.offsetTop + x.offsetHeight > d.scrollTop + d.clientHeight) d.scrollTop = x.offsetTop + x.offsetHeight - d.clientHeight;
  }
  function gambarDaftar() {
    const kata = q("input").value.trim().toLowerCase(), kini = pilih[tab]?.kode;
    const cocok = daftar.filter((x) => `${x.nama} ${x.cari || ""} ${x.ket || ""}`.toLowerCase().includes(kata));
    q(".w-daftar").innerHTML = cocok.map((x, i) => `<div role="option" id="w-${i}" data-kode="${x.kode}" aria-selected="${x.kode === kini}">
      ${aman(x.nama)}${x.ket ? `<small>${aman(x.ket)}</small>` : ""}</div>`).join("");
    q(".w-info").textContent = daftar.length && !cocok.length ? t("Nothing matches “{kata}”.", { kata: q("input").value.trim() }) : "";
    q(".w-daftar").scrollTop = 0;
    aktif = -1;
    tandai(kata ? 0 : Math.max(0, cocok.findIndex((x) => x.kode === kini)));
  }
  const gagal = (teks) => {
    q(".w-info").innerHTML = `<p>${t(teks)}</p><button type="button" data-ulang>${t("Try again")}</button><button type="button" data-manual>${t("Type it instead")}</button>`;
  };
  async function keTab(i) {
    const ini = ++urutan; // jawaban untuk tab lama diabaikan
    tab = i; daftar = [];
    el.querySelectorAll("[data-tab]").forEach((b, n) => {
      b.disabled = n > pilih.length;
      if (n === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    const kotak = q("input");
    kotak.value = "";
    kotak.placeholder = ringkas() || t(TINGKAT[i].cari);
    q(".w-daftar").setAttribute("aria-label", t(TINGKAT[i].nama));
    q(".w-daftar").innerHTML = "";
    q(".w-info").textContent = t("Loading…");
    try {
      const d = rapikan(i, await ambil(TINGKAT[i].url(pilih)));
      if (ini !== urutan || !terbuka) return;
      daftar = d;
      if (d.length) gambarDaftar(); else gagal("Nothing is listed for this area.");
      q(".w-panel").scrollIntoView({ block: "nearest" }); // tinggi panel baru pasti setelah daftar tampil
    } catch {
      if (ini === urutan && terbuka) gagal("The list could not be loaded. Check your connection.");
    }
  }
  function buka() {
    if (terbuka || manual !== null) return;
    terbuka = true;
    el.classList.add("buka");
    q("input").setAttribute("aria-expanded", "true");
    q("input").readOnly = jari.matches; // di HP keyboard baru muncul setelah ikon cari ditekan
    q(".w-panel").hidden = q(".w-cari").hidden = false;
    keTab(Math.min(pilih.length, 3));
  }
  function tutup() {
    if (!terbuka) return;
    terbuka = false; urutan++;
    el.classList.remove("buka");
    const kotak = q("input");
    kotak.setAttribute("aria-expanded", "false");
    kotak.removeAttribute("aria-activedescendant");
    kotak.readOnly = true; kotak.placeholder = " "; kotak.value = ringkas();
    q(".w-panel").hidden = q(".w-cari").hidden = true;
  }
  function ambilPilihan(kode) {
    const x = daftar.find((d) => d.kode === kode); if (!x) return;
    pilih = [...pilih.slice(0, tab), x]; // ganti provinsi = kota ke bawah dipilih ulang
    const selesai = pilih.length === 4;
    if (selesai) tutup(); else keTab(tab + 1);
    ubah(selesai);
  }
  function ketik() {
    const kotak = q("input");
    if (kotak.readOnly) { kotak.readOnly = false; kotak.blur(); }
    kotak.focus();
  }

  function pasang(wadah, saatUbah) {
    el = wadah; ubah = saatUbah; terbuka = false;
    if (manual !== null) {
      q("input").addEventListener("input", (e) => { manual = e.target.value.trim(); ubah(false); });
      return;
    }
    ambil("provinsi").catch(() => {}); // dimuat lebih dulu supaya daftar langsung tampil
    const kotak = q("input"), panel = q(".w-panel");
    kotak.addEventListener("click", () => terbuka ? kotak.readOnly && ketik() : buka());
    q(".w-panah").addEventListener("click", () => { if (terbuka) tutup(); else { kotak.focus(); buka(); } });
    q(".w-cari").addEventListener("click", ketik);
    kotak.addEventListener("input", () => { if (terbuka && daftar.length) gambarDaftar(); });
    // Fokus tetap di kolom saat isi panel ditekan, supaya bisa lanjut mengetik.
    panel.addEventListener("mousedown", (e) => e.preventDefault());
    panel.addEventListener("click", (e) => {
      const o = e.target.closest("[role=option]"), b = e.target.closest("[data-tab]");
      if (o) ambilPilihan(o.dataset.kode);
      else if (b) keTab(Number(b.dataset.tab));
      else if (e.target.closest("[data-ulang]")) keTab(tab);
      else if (e.target.closest("[data-manual]")) {
        manual = [...pilih].reverse().map((x) => x.nama).join(", ");
        tutup();
        const baru = document.createElement("div");
        baru.innerHTML = html();
        el.replaceWith(baru.firstElementChild);
        pasang(document.getElementById("wilayah"), ubah);
        q("input").focus();
      }
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && terbuka) { e.preventDefault(); e.stopPropagation(); tutup(); kotak.focus(); return; }
      if (e.target !== kotak) return;
      const huruf = e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!terbuka) {
        if (["ArrowDown", "Enter", " "].includes(e.key)) { e.preventDefault(); e.stopPropagation(); buka(); }
        else if (huruf) { buka(); kotak.readOnly = false; }
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); tandai(aktif + (e.key === "ArrowDown" ? 1 : -1)); }
      else if (e.key === "Enter") {
        e.preventDefault(); e.stopPropagation();
        const o = el.querySelectorAll("[role=option]")[aktif];
        if (o) ambilPilihan(o.dataset.kode);
      } else if (huruf) kotak.readOnly = false;
    });
    el.addEventListener("focusout", (e) => { if (e.relatedTarget && !el.contains(e.relatedTarget)) tutup(); });
  }
  document.addEventListener("pointerdown", (e) => { if (terbuka && !el.contains(e.target)) tutup(); });

  // Untuk fitur simpan alamat: ambil pilihan sekarang, atau isi dari yang tersimpan.
  const data = () => ({ manual, pilih: pilih.map(({ kode, nama }) => ({ kode, nama })) });
  function periksaData(d) { // null kalau isinya rusak
    if (typeof d?.manual === "string") return { manual: d.manual, pilih: [] };
    const pola = [/^\d\d$/, /^\d\d\.\d\d$/, /^\d\d\.\d\d\.\d\d$/, /^\d{5}$/];
    const sah = Array.isArray(d?.pilih) && d.pilih.length === 4 && d.pilih.every((x, i) => pola[i].test(x?.kode) && typeof x.nama === "string");
    return sah ? { manual: null, pilih: d.pilih } : null;
  }
  function isi(d) {
    const x = periksaData(d);
    manual = x ? x.manual : null;
    pilih = x ? [...x.pilih] : [];
  }

  return { html, pasang, lengkap, teks, tulis, data, isi, periksaData };
})();
