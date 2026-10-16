/** Fictional project specifications shared by seed and scoped repair. */
const templates = [
 ['Sistem Kasir dan Rekap Penjualan','Web Development','Next.js, TypeScript, PostgreSQL','Pencatatan transaksi kasir, diskon, tutup buku harian, dan laporan penjualan per produk. Hak akses dibedakan untuk kasir dan pemilik.',8,16],
 ['Website Reservasi Layanan','Web Development','React, Node.js, PostgreSQL','Pemesanan jadwal layanan dengan kuota harian, konfirmasi pelanggan, pembatalan, dan kalender operasional yang dikelola admin.',6,12],
 ['Integrasi Payment Gateway Toko Online','Web Development','REST API, Node.js, Webhook','Integrasi checkout sandbox, verifikasi signature webhook, rekonsiliasi status pembayaran, dan penanganan notifikasi ganda tanpa transaksi nyata.',5,10],
 ['Sistem Inventaris dan Manajemen Gudang','Web Development','Next.js, PostgreSQL, Barcode','Pencatatan barang masuk dan keluar, stok minimum, transfer antar lokasi, impor katalog, dan riwayat perubahan stok yang dapat diaudit.',12,24],
 ['Dashboard Penjualan dan Analisis Produk','Data & AI','Python, SQL, Power BI','Konsolidasi data penjualan CSV, pemeriksaan kualitas data, visualisasi margin dan tren produk, serta laporan bulanan yang dapat diekspor.',4,9],
 ['Aplikasi Booking dan Tracking Pesanan','Mobile App','Flutter, Dart, Firebase','Aplikasi pelanggan untuk memilih layanan, membuat reservasi, memantau tahapan pesanan, dan menerima notifikasi perubahan jadwal.',15,28],
 ['Audit Keamanan Website','Cybersecurity','OWASP, Burp Suite, Linux','Pengujian pada lingkungan staging berizin, pemeriksaan autentikasi dan kontrol akses, laporan risiko, serta verifikasi perbaikan. Tidak mencakup pengujian sistem pihak ketiga.',7,14],
 ['Implementasi Jaringan Kantor dan Wi-Fi','Network & Server','MikroTik, VLAN, TCP/IP','Survei kebutuhan jaringan, pemisahan akses tamu dan staf, konfigurasi firewall, dokumentasi topologi, serta pengujian jangkauan Wi-Fi.',5,11],
 ['Migrasi Server dan Monitoring Cloud','Network & Server','Docker, Linux, CI/CD','Inventaris layanan, migrasi staging, backup teruji, monitoring ketersediaan, dan rencana rollback sebelum perpindahan layanan produksi.',10,20],
 ['Optimasi Database PostgreSQL','Database','PostgreSQL, SQL, Backup','Analisis query lambat dengan data uji, perbaikan indeks, pengujian pemulihan backup, dan dokumentasi hasil pengukuran sebelum dan sesudah optimasi.',6,13],
 ['Desain Portal Pelanggan yang Aksesibel','UI/UX Design','Figma, Prototyping, User Research','Wawancara kebutuhan, pemetaan alur pelanggan, prototipe interaktif, pengujian kegunaan, dan spesifikasi komponen untuk tim pengembang.',4,8],
 ['Otomasi Pengujian Aplikasi Bisnis','QA & Testing','Playwright, Postman, TypeScript','Penyusunan skenario kritis, pengujian API dan antarmuka, integrasi pemeriksaan otomatis, serta laporan bug dengan langkah reproduksi.',5,12],
] as const;
export function demoProjectContent(index: number, company: string, city: string) {
 const t = templates[index % templates.length];
 const variant = ['cabang utama', 'operasional multi-cabang', 'layanan pelanggan', 'tim administrasi'][Math.floor(index / templates.length) % 4];
 const budgetMin = (t[4] + index % 4) * 1_000_000;
 return {
  title: `${t[0]} untuk ${company}`,
  description: `[DEMO] Proyek fiktif untuk ${company} di ${city}, dengan fokus ${variant}. ${t[3]} Hasil akhir meliputi dokumentasi teknis, panduan pengguna, pengujian penerimaan, dan sesi serah terima. Keahlian: ${t[2]}. Tidak ada transaksi nyata.`,
  category: t[1], budgetMin, budgetMax: (t[5] + index % 4) * 1_000_000,
  estimatedDuration: `${2 + index % 4}-${4 + index % 4} minggu`,
  aiSuggestedStack: JSON.stringify(t[2].split(', ')),
  createdAt: new Date(Date.UTC(2026, 9, 15 - index % 75, 8 + index % 9)),
 };
}
export function assertDemoText(value: unknown): void {
 if (typeof value === 'string' && /\uFFFD|\u00e2\u20ac|\u00c3[\u0080-\u00bf]/u.test(value)) throw new Error('Invalid demo text encoding');
 if (value && typeof value === 'object') for (const entry of Object.values(value)) assertDemoText(entry);
}
