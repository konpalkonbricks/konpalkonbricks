/* ============================================================
   DATA TOKO KONPALKON BRICKS
   Semua yang perlu kamu ubah ada di file ini.
   ============================================================ */

const TOKO = {
  // Nomor WhatsApp untuk menerima pesanan. Format internasional tanpa "+" atau spasi,
  // contoh: "6281234567890". Selama kosong, tombol pesan membuka WhatsApp tanpa tujuan.
  whatsapp: "62811151867",

  // Username Instagram tanpa "@". Kosongkan kalau tidak ingin ditampilkan.
  instagram: "",

  // Username TikTok tanpa "@". Tombolnya ada di pembuka halaman. Kosongkan kalau tidak ingin ditampilkan.
  tiktok: "konpalkonbricks",

  // true = harga tampil di pratinjau karakter di pembuka halaman.
  hargaDiPembuka: false,

  // Supaya gambar referensi dari Custom request langsung masuk ke Google Drive toko, di folder dengan
  // nama pemesannya, dan permintaannya tercatat di Google Sheet. Isi dengan alamat Web app dari google-drive/PANDUAN.txt. Selama kosong,
  // pembeli menempel atau membagikan gambarnya sendiri di chat.
  unggahFoto: "https://script.google.com/macros/s/AKfycbwjLqcht5UpRl1iS-G6XPuVdQEUe3-XIF82U_4-Zdolui3BY79B9CMZXfBLYq5FbLX4/exec",
};

/* Susunan folder di picker, urut dari kiri ke kanan. Folder yang belum punya produk
   tetap muncul dengan keterangan "coming soon". */
const FOLDER = ["DC/06", "DC/LOTDK", "Marvel/LMSH1", "Star Wars"];

/* DAFTAR PRODUK. Harga ditulis angka saja tanpa titik, misalnya 450000.
   - id     : nama file foto, misalnya "joker" memakai assets/foto/joker.webp (persegi).
              Harus beda untuk tiap produk, misalnya "joker-lotdk" untuk Joker versi LOTDK.
   - grup   : folder produk, dipisah garis miring: "DC/06/Joker Team". Tim boleh dikosongkan,
              misalnya "Marvel/LMSH1". Tombol tim muncul otomatis dari isian ini.
   - warna  : dunia warna karakter: [latar, tulisan, alas berdiri]. Dipakai di pembuka, kartu, dan detail.
              Pastikan tulisan kontras dengan latarnya. Kosongkan kalau belum punya.
   - stok   : true = stiker "In stock". Tanpa isian ini stikernya "Pre order".
   - habis  : tambahkan  habis: true  kalau stok kosong
   - segera : true = foto belum ada, tampil sebagai "Coming soon" dan belum bisa dipesan.
              Kalau fotonya sudah siap, hapus "segera: true".
*/
const PRODUK = [
  // Bat-fam
  { id: "batman", nama: "Batman 06", grup: "DC/06/Bat-fam", harga: 450000, segera: true },
  { id: "robin", nama: "Robin 06", grup: "DC/06/Bat-fam", harga: 450000, stok: true, warna: ["#c4261d", "#fff0d9", "#f2c230"] },
  { id: "nightwing", nama: "Nightwing 06", grup: "DC/06/Bat-fam", harga: 450000, warna: ["#1c62d1", "#f3f7ff", "#0d1a33"] },
  { id: "batgirl", nama: "Batgirl 06", grup: "DC/06/Bat-fam", harga: 450000, stok: true, segera: true },
  { id: "alfred", nama: "Alfred 06", grup: "DC/06/Bat-fam", harga: 400000, segera: true },
  { id: "gordon", nama: "Gordon 06", grup: "DC/06/Bat-fam", harga: 400000, segera: true },

  // Joker Team
  { id: "joker", nama: "Joker 06", grup: "DC/06/Joker Team", harga: 450000, warna: ["#86d64f", "#2a0f4d", "#6a34b0"] },
  { id: "harley-quinn", nama: "Harley Quinn 06", grup: "DC/06/Joker Team", harga: 400000, warna: ["#f3e6d3", "#9c1420", "#1b1416"] },
  { id: "scarecrow", nama: "Scarecrow 06", grup: "DC/06/Joker Team", harga: 425000, warna: ["#dfc78a", "#3a1c08", "#8a3f16"] },
  { id: "mad-hatter", nama: "Mad Hatter 06", grup: "DC/06/Joker Team", harga: 475000, warna: ["#bba6f2", "#221047", "#1f8a4c"] },
  { id: "killer-moth", nama: "Killer Moth 06", grup: "DC/06/Joker Team", harga: 495000, warna: ["#4f2592", "#dcf056", "#f08a1d"] },

  // Riddler Team
  { id: "riddler", nama: "Riddler 06", grup: "DC/06/Riddler Team", harga: 425000, segera: true },
  { id: "two-face", nama: "Two Face 06", grup: "DC/06/Riddler Team", harga: 450000, warna: ["#17171a", "#f4f0e8", "#7a5a9e"] },
  { id: "mr-freeze", nama: "Mr. Freeze 06", grup: "DC/06/Riddler Team", harga: 475000, warna: ["#bfe6f5", "#0a2a66", "#2458c9"] },
  { id: "poison-ivy", nama: "Poison Ivy 06", grup: "DC/06/Riddler Team", harga: 450000, segera: true },

  // Penguin Team
  { id: "penguin", nama: "Penguin 06", grup: "DC/06/Penguin Team", harga: 400000, warna: ["#ef8430", "#22103a", "#5b2f96"] },
  { id: "bane", nama: "Bane 06", grup: "DC/06/Penguin Team", harga: 400000, warna: ["#37b36f", "#06210f", "#14264a"] },
  { id: "killer-croc", nama: "Killer Croc 06", grup: "DC/06/Penguin Team", harga: 400000, warna: ["#ece04c", "#17301a", "#2a8a3a"] },
  { id: "catwoman", nama: "Catwoman 06", grup: "DC/06/Penguin Team", harga: 450000, warna: ["#f58bb5", "#260a16", "#1b1416"] },
  { id: "manbat", nama: "Manbat 06", grup: "DC/06/Penguin Team", harga: 475000, segera: true },

  // Unteamed
  { id: "azrael", nama: "Azrael 06", grup: "DC/06/Unteamed", harga: 450000, warna: ["#f7b21c", "#4a0d0a", "#b3201a"] },
  { id: "professor-pyg", nama: "Professor Pyg 06", grup: "DC/06/Unteamed", harga: 450000, warna: ["#8f1a30", "#ffdbe0", "#ee6f9d"] },
  { id: "ras-al-ghul", nama: "Ra's al Ghul 06", grup: "DC/06/Unteamed", harga: 450000, warna: ["#0c4436", "#f0dca0", "#c9973a"] },
  { id: "hugo-strange", nama: "Hugo Strange 06", grup: "DC/06/Unteamed", harga: 400000, warna: ["#b83c1e", "#fff1e2", "#f0dcc0"] },
];
