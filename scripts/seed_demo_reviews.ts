import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding realistic demo reviews and syncing talent profile metrics...");

  // 1. Fetch the 4 main talents
  const rizky = await prisma.user.findUnique({
    where: { email: "rizky.dev@gmail.com" },
    include: { talentProfile: true },
  });
  const dina = await prisma.user.findUnique({
    where: { email: "dina.designer@gmail.com" },
    include: { talentProfile: true },
  });
  const arief = await prisma.user.findUnique({
    where: { email: "arief.netsec@gmail.com" },
    include: { talentProfile: true },
  });
  const maya = await prisma.user.findUnique({
    where: { email: "maya.cyber@gmail.com" },
    include: { talentProfile: true },
  });

  if (!rizky || !dina || !arief || !maya) {
    throw new Error("One or more main talents not found in DB.");
  }

  // 2. Fetch clients
  const ahmad = await prisma.user.findUnique({
    where: { email: "kopi.nusantara@gmail.com" },
  });
  const siti = await prisma.user.findUnique({
    where: { email: "batik.lestari@gmail.com" },
  });
  const client0 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-0" },
  });
  const client1 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-1" },
  });
  const client3 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-3" },
  });
  const client6 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-6" },
  });
  const client8 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-8" },
  });
  const client9 = await prisma.user.findUnique({
    where: { id: "demo-market-v1-client-9" },
  });

  const demoProjectsToCreate = [
    // --- RIZKY PRATAMA ---
    {
      slug: "aplikasi-kasir-web-pos-printer-thermal-retail",
      title: "Aplikasi Kasir Web & Cetak Struk Thermal untuk Toko Retail",
      description: "Sistem Point of Sale (POS) berbasis Next.js dengan koneksi printer Bluetooth kasir, manajemen inventaris barang, dan pencatatan kas harian.",
      category: "Web Development",
      budgetMin: 3000000,
      budgetMax: 5000000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "14 Hari",
      status: "COMPLETED",
      clientId: client3?.id || ahmad!.id,
      selectedTalentId: rizky.id,
      contractAmount: 4200000,
      reviewRating: 5,
      reviewComment: "Aplikasi kasir web buatan Mas Rizky sangat ringan dan mudah digunakan oleh staf toko kami. Integrasi cetak struk via printer thermal berjalan lancar tanpa kendala. Komunikasi responsif dan serah terima terdokumentasi sangat rapi.",
      reviewDate: new Date("2026-09-18T10:30:00Z"),
    },
    {
      slug: "integrasi-api-pembayaran-whatsapp-notif-kafe",
      title: "Integrasi API Pembayaran & Notifikasi WhatsApp Order Kafe",
      description: "Integrasi webhook pembayaran otomatis serta notifikasi instan status transaksi langsung ke WhatsApp pelanggan dan dapur kafe.",
      category: "Web Development",
      budgetMin: 2000000,
      budgetMax: 3500000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "10 Hari",
      status: "COMPLETED",
      clientId: client0?.id || ahmad!.id,
      selectedTalentId: rizky.id,
      contractAmount: 2800000,
      reviewRating: 5,
      reviewComment: "Pekerjaan Mas Rizky cepat dan tepat sasaran. Sistem notifikasi WhatsApp berjalan otomatis setiap ada pembayaran sukses dari pelanggan kafe. Sangat membantu efisiensi operasional kami.",
      reviewDate: new Date("2026-10-02T14:15:00Z"),
    },

    // --- DINA MAHARANI ---
    {
      slug: "desain-uiux-aplikasi-mobile-katalog-batik-solo",
      title: "Desain UI/UX Aplikasi Mobile Katalog & Pemesanan Batik Nusantara",
      description: "Perancangan UI/UX prototipe interaktif Figma mobile app (iOS & Android) dengan sistem desain komponen lengkap, user flow pemesanan batik lokal, dan pengujian kegunaan responden UMKM.",
      category: "UI/UX Design",
      budgetMin: 2500000,
      budgetMax: 4000000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "14 Hari",
      status: "COMPLETED",
      clientId: siti!.id,
      selectedTalentId: dina.id,
      contractAmount: 3500000,
      reviewRating: 5,
      reviewComment: "Mbak Dina sangat memahami kebutuhan UMKM batik kami. Rancangan antarmuka aplikasi katalog batik dibuat sangat elegan namun tetap mudah dipahami oleh pelanggan usia senior. File desain di Figma sangat rapi dan siap diserahkan ke tim developer.",
      reviewDate: new Date("2026-09-25T11:20:00Z"),
    },
    {
      slug: "redesign-antarmuka-tablet-pos-dan-menu-kafe",
      title: "Redesign Antarmuka Tablet Point of Sale (POS) & Manajemen Menu Kafe",
      description: "Rancangan antarmuka tablet ramah sentuh untuk barista dan kasir kafe, dilengkapi visualisasi tata letak meja dan alur split-bill pemesanan cepat.",
      category: "UI/UX Design",
      budgetMin: 2000000,
      budgetMax: 3000000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "10 Hari",
      status: "COMPLETED",
      clientId: client0?.id || ahmad!.id,
      selectedTalentId: dina.id,
      contractAmount: 2500000,
      reviewRating: 4,
      reviewComment: "Rancangan antarmuka tablet kasir sangat ergonomis dan mempercepat proses input pesanan barista di jam sibuk. Sedikit penyesuaian di awal pada hierarki font kategori produk, namun langsung direvisi dengan sangat cepat oleh Mbak Dina.",
      reviewDate: new Date("2026-10-08T16:45:00Z"),
    },

    // --- ARIEF HIDAYAT ---
    {
      slug: "instalasi-konfigurasi-mikrotik-multi-ssid-logistik",
      title: "Pemasangan & Konfigurasi Jaringan Wi-Fi Multi-SSID Kantor Logistik",
      description: "Konfigurasi router MikroTik RB4011, segmentasi 3 VLAN (Manajemen, Karyawan, Tamu), hotspot login page kantor, dan traffic shaper bandwidth 100 Mbps.",
      category: "Network & Server",
      budgetMin: 3000000,
      budgetMax: 5000000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "7 Hari",
      status: "COMPLETED",
      clientId: client8?.id || ahmad!.id,
      selectedTalentId: arief.id,
      contractAmount: 3800000,
      reviewRating: 5,
      reviewComment: "Mas Arief berhasil menyelesaikan instalasi jaringan kantor cabang kami tepat waktu. Pemisahan VLAN antara bagian operasional gudang dan kantor administrasi membuat koneksi stabil dan tidak ada lagi kendala bottleneck bandwidth.",
      reviewDate: new Date("2026-09-12T09:00:00Z"),
    },
    {
      slug: "setup-vpn-site-to-site-backup-terjadwal-cloud",
      title: "Setup VPN Site-to-Site & Server Cloud Backup Terjadwal",
      description: "Setup WireGuard VPN site-to-site antar kantor pusat dan cabang, integrasi automated snapshot database transaksi ke cloud storage berenkripsi.",
      category: "Network & Server",
      budgetMin: 2500000,
      budgetMax: 4500000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "8 Hari",
      status: "COMPLETED",
      clientId: client1?.id || siti!.id,
      selectedTalentId: arief.id,
      contractAmount: 3200000,
      reviewRating: 5,
      reviewComment: "Konfigurasi VPN antar cabang dan sistem backup harian otomatis ke cloud berjalan sangat aman dan konsisten. Dokumentasi topologi jaringan dan panduan troubleshooting darurat yang diserahkan Mas Arief sangat memudahkan tim internal kami.",
      reviewDate: new Date("2026-10-05T13:30:00Z"),
    },

    // --- MAYA SAFITRI ---
    {
      slug: "vulnerability-assessment-hardening-server-ecommerce",
      title: "Vulnerability Assessment & Hardening Server Website E-Commerce",
      description: "Asesmen kerentanan web OWASP Top 10, pentest black-box pada alur transaksi checkout pembayaran, dan implementasi security hardening Nginx + SSL rating A+.",
      category: "Cybersecurity",
      budgetMin: 3500000,
      budgetMax: 6000000,
      complexityLevel: "EXPERT",
      estimatedDuration: "10 Hari",
      status: "COMPLETED",
      clientId: client9?.id || siti!.id,
      selectedTalentId: maya.id,
      contractAmount: 4800000,
      reviewRating: 5,
      reviewComment: "Mbak Maya melakukan audit keamanan dengan sangat teliti. Berhasil menemukan celah IDOR pada endpoint invoice yang sebelumnya tidak terdeteksi developer internal kami. Penjelasan temuan dan rekomendasi mitigasinya sangat jelas dan mudah dipahami.",
      reviewDate: new Date("2026-09-20T15:10:00Z"),
    },
    {
      slug: "security-review-waf-firewall-klinik-umkm",
      title: "Security Review & Implementasi Perlindungan DDoS & WAF Portal UMKM",
      description: "Konfigurasi Cloudflare WAF, firewall rule perlindungan brute-force login rekam medis internal, dan audit kepatuhan keamanan data digital.",
      category: "Cybersecurity",
      budgetMin: 3000000,
      budgetMax: 5000000,
      complexityLevel: "EXPERT",
      estimatedDuration: "7 Hari",
      status: "COMPLETED",
      clientId: client6?.id || ahmad!.id,
      selectedTalentId: maya.id,
      contractAmount: 3800000,
      reviewRating: 5,
      reviewComment: "Layanan security hardening dari Mbak Maya sangat memuaskan. Sistem web kami aman dari serangan bot dan traffic mencurigakan. Seluruh laporan evaluasi keamanan diserahkan secara komprehensif beserta sertifikat kepatuhan dasar.",
      reviewDate: new Date("2026-10-10T11:40:00Z"),
    },
  ];

  for (const item of demoProjectsToCreate) {
    // 1. Upsert Project
    const project = await prisma.project.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        category: item.category,
        budgetMin: item.budgetMin,
        budgetMax: item.budgetMax,
        complexityLevel: item.complexityLevel,
        estimatedDuration: item.estimatedDuration,
        status: "COMPLETED",
        clientId: item.clientId,
        selectedTalentId: item.selectedTalentId,
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        category: item.category,
        budgetMin: item.budgetMin,
        budgetMax: item.budgetMax,
        complexityLevel: item.complexityLevel,
        estimatedDuration: item.estimatedDuration,
        status: "COMPLETED",
        clientId: item.clientId,
        selectedTalentId: item.selectedTalentId,
      },
    });

    // 2. Upsert Proposal
    const proposal = await prisma.proposal.upsert({
      where: {
        projectId_talentId: {
          projectId: project.id,
          talentId: item.selectedTalentId,
        },
      },
      update: {
        status: "ACCEPTED",
        proposedBudget: item.contractAmount,
      },
      create: {
        projectId: project.id,
        talentId: item.selectedTalentId,
        coverLetter: `Proposal resmi untuk pengerjaan project: ${item.title}. Siap memberikan hasil berkualitas sesuai standar industri.`,
        proposedBudget: item.contractAmount,
        proposedDuration: item.estimatedDuration,
        status: "ACCEPTED",
      },
    });

    // 3. Upsert Contract
    let contract = await prisma.contract.findFirst({
      where: {
        projectId: project.id,
        talentId: item.selectedTalentId,
      },
    });

    if (!contract) {
      contract = await prisma.contract.create({
        data: {
          projectId: project.id,
          clientId: item.clientId,
          talentId: item.selectedTalentId,
          proposalId: proposal.id,
          totalAmount: item.contractAmount,
          platformFee: Math.round(item.contractAmount * 0.08),
          talentEarnings: Math.round(item.contractAmount * 0.92),
          status: "COMPLETED",
          startDate: new Date(item.reviewDate.getTime() - 14 * 24 * 60 * 60 * 1000),
          endDate: item.reviewDate,
        },
      });
    }

    // 4. Upsert Review
    const existingReview = await prisma.review.findFirst({
      where: {
        projectId: project.id,
        authorId: item.clientId,
        receiverId: item.selectedTalentId,
        roleType: "CLIENT_TO_TALENT",
      },
    });

    if (!existingReview) {
      await prisma.review.create({
        data: {
          projectId: project.id,
          contractId: contract.id,
          authorId: item.clientId,
          receiverId: item.selectedTalentId,
          rating: item.reviewRating,
          comment: item.reviewComment,
          roleType: "CLIENT_TO_TALENT",
          createdAt: item.reviewDate,
        },
      });
      console.log(`Created review for ${item.slug}`);
    } else {
      await prisma.review.update({
        where: { id: existingReview.id },
        data: {
          contractId: contract.id,
          rating: item.reviewRating,
          comment: item.reviewComment,
          createdAt: item.reviewDate,
        },
      });
      console.log(`Updated review for ${item.slug}`);
    }
  }

  // 5. Now dynamically sync metrics for ALL talents in the database!
  console.log("Syncing all talentProfile ratings, reviewCount, and completedProjects from database truth...");
  const allTalents = await prisma.user.findMany({
    where: { role: "TALENT" },
    include: { talentProfile: true },
  });

  let syncedCount = 0;
  for (const t of allTalents) {
    if (!t.talentProfile) continue;

    const reviews = await prisma.review.findMany({
      where: {
        receiverId: t.id,
        roleType: "CLIENT_TO_TALENT",
      },
    });

    const completedCount = await prisma.project.count({
      where: {
        selectedTalentId: t.id,
        status: "COMPLETED",
      },
    });

    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length) * 10) / 10
        : 0;

    await prisma.talentProfile.update({
      where: { id: t.talentProfile.id },
      data: {
        rating: avgRating,
        reviewCount: reviews.length,
        completedProjects: completedCount,
      },
    });
    syncedCount++;
  }

  console.log(`Successfully synced ${syncedCount} talent profiles with exact DB data.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
