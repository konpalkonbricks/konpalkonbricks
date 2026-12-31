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
};

/* Susunan folder di picker, urut dari kiri ke kanan. Folder yang belum punya produk
   tetap muncul dengan keterangan "coming soon". */
const FOLDER = ["DC/06", "DC/LOTDK", "Marvel/LMSH1", "Star Wars"];

/* DAFTAR PRODUK. Harga ditulis angka saja tanpa titik, misalnya 450000.
   - id     : nama file foto, misalnya "joker" memakai assets/foto/joker.webp (persegi).
              Harus beda untuk tiap produk, misalnya "joker-lotdk" untuk Joker versi LOTDK.
   - grup   : folder produk, dipisah garis miring: "DC/06/Joker Team". Tim boleh dikosongkan,
              misalnya "Marvel/LMSH1". Tombol tim muncul otomatis dari isian ini.
   - cap    : tulisan di stiker bintang, maksimal dua baris. Hapus kalau tidak perlu.
              Terjemahan Indonesianya ditulis di js/bahasa.js.
   - habis  : tambahkan  habis: true  kalau stok kosong
   - segera : true = foto belum ada, tampil sebagai "Coming soon" dan belum bisa dipesan.
              Kalau fotonya sudah siap, hapus "segera: true".
*/
const PRODUK = [
  // Bat-fam
  { id: "batman", nama: "Batman 06", grup: "DC/06/Bat-fam", harga: 450000, segera: true },
  { id: "robin", nama: "Robin 06", grup: "DC/06/Bat-fam", harga: 450000, cap: ["Fabric", "cape!"] },
  { id: "nightwing", nama: "Nightwing 06", grup: "DC/06/Bat-fam", harga: 450000 },
  { id: "batgirl", nama: "Batgirl 06", grup: "DC/06/Bat-fam", harga: 450000, segera: true },
  { id: "alfred", nama: "Alfred 06", grup: "DC/06/Bat-fam", harga: 400000, segera: true },
  { id: "gordon", nama: "Gordon 06", grup: "DC/06/Bat-fam", harga: 400000, segera: true },

  // Joker Team
  { id: "joker", nama: "Joker 06", grup: "DC/06/Joker Team", harga: 425000, cap: ["Always", "smiling"] },
  { id: "harley-quinn", nama: "Harley Quinn 06", grup: "DC/06/Joker Team", harga: 400000, cap: ["Two", "tone"] },
  { id: "scarecrow", nama: "Scarecrow 06", grup: "DC/06/Joker Team", harga: 425000 },
  { id: "mad-hatter", nama: "Mad Hatter 06", grup: "DC/06/Joker Team", harga: 475000, cap: ["Jumbo", "hat"] },
  { id: "killer-moth", nama: "Killer Moth 06", grup: "DC/06/Joker Team", harga: 495000, cap: ["Can", "fly*"] },

  // Riddler Team
  { id: "riddler", nama: "Riddler 06", grup: "DC/06/Riddler Team", harga: 425000, segera: true },
  { id: "two-face", nama: "Two Face 06", grup: "DC/06/Riddler Team", harga: 450000 },
  { id: "mr-freeze", nama: "Mr. Freeze 06", grup: "DC/06/Riddler Team", harga: 475000, cap: ["Blaster", "included"] },
  { id: "poison-ivy", nama: "Poison Ivy 06", grup: "DC/06/Riddler Team", harga: 450000, segera: true },

  // Penguin Team
  { id: "penguin", nama: "Penguin 06", grup: "DC/06/Penguin Team", harga: 400000 },
  { id: "bane", nama: "Bane 06", grup: "DC/06/Penguin Team", harga: 400000 },
  { id: "killer-croc", nama: "Killer Croc 06", grup: "DC/06/Penguin Team", harga: 400000, cap: ["Sharp", "teeth"] },
  { id: "catwoman", nama: "Catwoman 06", grup: "DC/06/Penguin Team", harga: 450000 },
  { id: "manbat", nama: "Manbat 06", grup: "DC/06/Penguin Team", harga: 475000, segera: true },

  // Unteamed
  { id: "azrael", nama: "Azrael 06", grup: "DC/06/Unteamed", harga: 450000, cap: ["Extra", "fierce"] },
  { id: "professor-pyg", nama: "Professor Pyg 06", grup: "DC/06/Unteamed", harga: 450000, cap: ["Pig", "mask"] },
  { id: "ras-al-ghul", nama: "Ra's al Ghul 06", grup: "DC/06/Unteamed", harga: 450000 },
  { id: "hugo-strange", nama: "Hugo Strange 06", grup: "DC/06/Unteamed", harga: 400000 },
];
