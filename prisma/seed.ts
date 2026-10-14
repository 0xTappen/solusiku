import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Solusiku Database...");

  // Clean up existing records in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.aIInteraction.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.dispute.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.proposal.deleteMany();
  await prisma.project.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.service.deleteMany();
  await prisma.talentSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.talentProfile.deleteMany();
  await prisma.businessProfile.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("solusiku123", 10);

  // 1. SKILLS
  const skillList = [
    { name: "Next.js", category: "Frontend" },
    { name: "React", category: "Frontend" },
    { name: "Tailwind CSS", category: "Frontend" },
    { name: "TypeScript", category: "Frontend" },
    { name: "Node.js", category: "Backend" },
    { name: "PostgreSQL", category: "Backend" },
    { name: "Prisma ORM", category: "Backend" },
    { name: "Flutter", category: "Mobile" },
    { name: "Figma", category: "UI/UX" },
    { name: "Design System", category: "UI/UX" },
    { name: "MikroTik", category: "Network & Server" },
    { name: "Linux Server", category: "Network & Server" },
    { name: "Docker", category: "Network & Server" },
    { name: "Penetration Testing", category: "Security" },
    { name: "OWASP Hardening", category: "Security" },
  ];

  const createdSkills = await Promise.all(
    skillList.map((s) =>
      prisma.skill.create({
        data: s,
      })
    )
  );

  const getSkillId = (name: string) => createdSkills.find((s) => s.name === name)!.id;

  // 2. ADMIN USER
  const admin = await prisma.user.create({
    data: {
      email: "admin@solusiku.id",
      passwordHash,
      name: "Budi Santoso",
      role: "ADMIN",
      phone: "081234567890",
      city: "Jakarta Pusat",
      isVerified: true,
      profile: {
        create: {
          bio: "Lead Platform Administrator Solusiku. Mengawasi kepatuhan transaksi, mediasi dispute, dan verifikasi talenta.",
          tagline: "Admin Solusiku Official",
        },
      },
    },
  });

  // 3. UMKM / CLIENT USERS
  const client1 = await prisma.user.create({
    data: {
      email: "kopi.nusantara@gmail.com",
      passwordHash,
      name: "Ahmad Fauzi",
      role: "CLIENT",
      phone: "081398765432",
      city: "Bandung",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "Pemilik kedai kopi spesialti lokal dengan 3 cabang di Bandung.",
          tagline: "Owner Kopi Nusantara Mandiri",
          website: "https://kopinusantara.id",
        },
      },
      businessProfile: {
        create: {
          companyName: "CV Kopi Nusantara Mandiri",
          industry: "Food & Beverage",
          companySize: "11-50",
          description: "Produsen dan jaringan kedai kopi lokal yang membutuhkan integrasi teknologi kasir dan pesanan daring.",
          address: "Jl. Progo No. 24, Bandung",
          city: "Bandung",
          website: "https://kopinusantara.id",
          npwp: "09.123.456.7-428.000",
        },
      },
    },
  });

  const client2 = await prisma.user.create({
    data: {
      email: "batik.lestari@gmail.com",
      passwordHash,
      name: "Siti Rahmawati",
      role: "CLIENT",
      phone: "081765432109",
      city: "Surakarta",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "Pengrajin batik tulis dan cap warisan leluhur di Laweyan, Solo.",
          tagline: "Founder Batik Lestari Solo",
        },
      },
      businessProfile: {
        create: {
          companyName: "Batik Lestari Solo",
          industry: "Retail Fashion",
          companySize: "1-10",
          description: "Usaha batik lokal yang ingin melakukan transformasi digital melalui e-commerce dan aplikasi mobile katalog.",
          address: "Kampung Batik Laweyan, Surakarta",
          city: "Surakarta",
          website: "https://batiklestarisolo.com",
        },
      },
    },
  });

  // 4. TALENTS
  // Talent 1: Fullstack Developer
  const talent1 = await prisma.user.create({
    data: {
      email: "rizky.dev@gmail.com",
      passwordHash,
      name: "Rizky Pratama",
      role: "TALENT",
      phone: "081211223344",
      city: "Yogyakarta",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "Software Engineer lulusan UGM dengan pengalaman 2+ tahun membangun web app responsif dan sistem kasir berbasis Next.js.",
          tagline: "Fullstack Web & Mobile Developer",
          github: "https://github.com",
          linkedin: "https://linkedin.com",
        },
      },
      talentProfile: {
        create: {
          title: "Fullstack Developer (Next.js & React)",
          category: "Web Development",
          hourlyRate: 150000,
          experienceYears: 2,
          education: "S1 Ilmu Komputer - Universitas Gadjah Mada",
          availabilityStatus: "AVAILABLE",
          rating: 4.9,
          reviewCount: 14,
          totalEarnings: 8500000,
          completedProjects: 5,
          githubUrl: "https://github.com",
          portfolioUrl: "https://rizkypratama.dev",
          skills: {
            create: [
              { skillId: getSkillId("Next.js"), proficiency: "EXPERT", yearsOfExp: 2 },
              { skillId: getSkillId("React"), proficiency: "EXPERT", yearsOfExp: 2 },
              { skillId: getSkillId("TypeScript"), proficiency: "INTERMEDIATE", yearsOfExp: 2 },
              { skillId: getSkillId("Tailwind CSS"), proficiency: "EXPERT", yearsOfExp: 2 },
              { skillId: getSkillId("PostgreSQL"), proficiency: "INTERMEDIATE", yearsOfExp: 2 },
            ],
          },
        },
      },
    },
  });

  // Talent 2: UI/UX Designer
  const talent2 = await prisma.user.create({
    data: {
      email: "dina.designer@gmail.com",
      passwordHash,
      name: "Dina Maharani",
      role: "TALENT",
      phone: "081299887766",
      city: "Jakarta Selatan",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "UI/UX Designer yang berfokus menciptakan antarmuka digital yang intuitif dan berkonversi tinggi untuk UMKM dan startup.",
          tagline: "Product & UI/UX Designer",
        },
      },
      talentProfile: {
        create: {
          title: "UI/UX & Mobile App Designer",
          category: "UI/UX Design",
          hourlyRate: 125000,
          experienceYears: 2,
          education: "S1 Desain Komunikasi Visual - ITB",
          availabilityStatus: "AVAILABLE",
          rating: 5.0,
          reviewCount: 9,
          totalEarnings: 4200000,
          completedProjects: 4,
          skills: {
            create: [
              { skillId: getSkillId("Figma"), proficiency: "EXPERT", yearsOfExp: 3 },
              { skillId: getSkillId("Design System"), proficiency: "EXPERT", yearsOfExp: 2 },
            ],
          },
        },
      },
    },
  });

  // Talent 3: Network & Cloud Engineer
  const talent3 = await prisma.user.create({
    data: {
      email: "arief.netsec@gmail.com",
      passwordHash,
      name: "Arief Hidayat",
      role: "TALENT",
      phone: "081344556677",
      city: "Surabaya",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "Spesialis infrastruktur jaringan MikroTik, VPN site-to-site, dan setup server cloud Linux untuk operasional UMKM.",
          tagline: "Network Engineer & Cloud Architect",
        },
      },
      talentProfile: {
        create: {
          title: "Network & Linux Server Administrator",
          category: "Network & Server",
          hourlyRate: 175000,
          experienceYears: 3,
          education: "D4 Jaringan Komputer - PENS Surabaya",
          availabilityStatus: "AVAILABLE",
          rating: 4.8,
          reviewCount: 7,
          totalEarnings: 5500000,
          completedProjects: 3,
          skills: {
            create: [
              { skillId: getSkillId("MikroTik"), proficiency: "EXPERT", yearsOfExp: 3 },
              { skillId: getSkillId("Linux Server"), proficiency: "EXPERT", yearsOfExp: 3 },
              { skillId: getSkillId("Docker"), proficiency: "INTERMEDIATE", yearsOfExp: 1 },
            ],
          },
        },
      },
    },
  });

  // Talent 4: Cybersecurity Specialist
  const talent4 = await prisma.user.create({
    data: {
      email: "maya.cyber@gmail.com",
      passwordHash,
      name: "Maya Safitri",
      role: "TALENT",
      phone: "081388776655",
      city: "Depok",
      isVerified: true,
      avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      profile: {
        create: {
          bio: "Certified Ethical Hacker (CEH) yang membantu UMKM mengamankan website, aplikasi, dan database dari serangan cyber.",
          tagline: "Cybersecurity & Pentester",
        },
      },
      talentProfile: {
        create: {
          title: "Cybersecurity & Penetration Tester",
          category: "Cybersecurity",
          hourlyRate: 220000,
          experienceYears: 3,
          education: "S1 Sistem Informasi - Universitas Indonesia",
          availabilityStatus: "AVAILABLE",
          rating: 5.0,
          reviewCount: 5,
          totalEarnings: 6000000,
          completedProjects: 3,
          skills: {
            create: [
              { skillId: getSkillId("Penetration Testing"), proficiency: "EXPERT", yearsOfExp: 3 },
              { skillId: getSkillId("OWASP Hardening"), proficiency: "EXPERT", yearsOfExp: 3 },
            ],
          },
        },
      },
    },
  });

  // 5. SERVICES
  const talent1Profile = await prisma.talentProfile.findUnique({ where: { userId: talent1.id } });
  const talent2Profile = await prisma.talentProfile.findUnique({ where: { userId: talent2.id } });
  const talent3Profile = await prisma.talentProfile.findUnique({ where: { userId: talent3.id } });

  if (talent1Profile) {
    await prisma.service.create({
      data: {
        talentProfileId: talent1Profile.id,
        title: "Pembuatan Web Kasir POS & Manajemen Stok untuk Toko / Kafe",
        slug: "web-kasir-pos-toko-kafe",
        description: "Aplikasi kasir web modern yang bisa dibuka dari tablet atau smartphone. Dilengkapi cetak struk bluetooth, laporan penjualan harian, dan pencatatan inventori.",
        category: "Web Development",
        startingPrice: 2000000,
        deliveryDays: 14,
        revisionCount: 3,
        coverImage: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=600&auto=format&fit=crop&q=80",
        features: "Akses Tablet & HP, Laporan Penjualan Excel, Cetak Struk Bluetooth, Multi-Kasir, Garansi 14 Hari",
      },
    });

    await prisma.portfolio.create({
      data: {
        talentProfileId: talent1Profile.id,
        title: "Sistem Order QR Dine-In Warung Makan Bu Kris",
        description: "Pelanggan scan QR di meja, pilih menu, dan pesanan langsung masuk ke printer dapur.",
        category: "Web Development",
        imageUrl: "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&auto=format&fit=crop&q=80",
        tags: "Next.js, Tailwind CSS, PostgreSQL",
      },
    });
  }

  if (talent2Profile) {
    await prisma.service.create({
      data: {
        talentProfileId: talent2Profile.id,
        title: "Desain UI/UX Lengkap Aplikasi Mobile & Web E-Commerce di Figma",
        slug: "desain-uiux-mobile-ecommerce-figma",
        description: "Paket desain UI/UX mobile app interaktif siap koding untuk developer. Mencakup design system, wireframe, prototipe klik, dan aset SVG.",
        category: "UI/UX Design",
        startingPrice: 1500000,
        deliveryDays: 10,
        revisionCount: 4,
        coverImage: "https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=600&auto=format&fit=crop&q=80",
        features: "Figma Source File, Design System Komponen, Interactive Prototype, User Flow Map, Panduan Handover Developer",
      },
    });
  }

  if (talent3Profile) {
    await prisma.service.create({
      data: {
        talentProfileId: talent3Profile.id,
        title: "Konfigurasi MikroTik Wi-Fi Voucher & Failover Dual ISP Kafe",
        slug: "konfigurasi-mikrotik-wifi-voucher-kafe",
        description: "Optimalisasi bandwidth internet kantor atau kafe dengan sistem captive portal voucher dan internet cadangan otomatis tanpa putus.",
        category: "Network & Server",
        startingPrice: 1200000,
        deliveryDays: 5,
        revisionCount: 2,
        coverImage: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
        features: "MikroTik Hotspot Voucher, Bandwidth Management, Dual ISP Failover, Remote Monitoring, Backup Config",
      },
    });
  }

  // 6. END-TO-END COMPLETED PROJECT (Demonstrates Full Escrow Cycle, Reviews, Transactions)
  const completedProject = await prisma.project.create({
    data: {
      slug: "website-katalog-dan-pemesanan-kopi-nusantara",
      title: "Website Katalog Produk & Integrasi Pemesanan WhatsApp Kopi Nusantara",
      category: "Web Development",
      description: "Pembuatan website katalog interaktif untuk menampilkan 20 varian biji kopi nusantara, kalkulator ongkos kirim, dan tombol checkout langsung ke WhatsApp CS.",
      budgetMin: 2000000,
      budgetMax: 3500000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "14 Hari",
      status: "COMPLETED",
      clientId: client1.id,
      selectedTalentId: talent1.id,
      aiSummary: "Katalog e-commerce ringan berfokus pada konversi pemesanan cepat via WhatsApp.",
      aiSuggestedStack: JSON.stringify(["Next.js", "Tailwind CSS", "WhatsApp API"]),
    },
  });

  const proposal1 = await prisma.proposal.create({
    data: {
      projectId: completedProject.id,
      talentId: talent1.id,
      coverLetter: "Halo Pak Ahmad, saya siap membuatkan website katalog kopi yang responsif, cepat diakses dari HP, dan terintegrasi langsung dengan WhatsApp tim penjualan Anda.",
      proposedBudget: 2500000,
      proposedDuration: "12 Hari",
      aiAssisted: true,
      status: "ACCEPTED",
    },
  });

  const contract1 = await prisma.contract.create({
    data: {
      projectId: completedProject.id,
      clientId: client1.id,
      talentId: talent1.id,
      proposalId: proposal1.id,
      totalAmount: 2500000,
      platformFee: 200000,
      talentEarnings: 2300000,
      status: "COMPLETED",
      startDate: new Date(Date.now() - 15 * 86400000),
      endDate: new Date(Date.now() - 2 * 86400000),
    },
  });

  // Milestone 1: Desain & Katalog (Approved)
  const milestone1 = await prisma.milestone.create({
    data: {
      contractId: contract1.id,
      projectId: completedProject.id,
      title: "Milestone 1: Desain Antarmuka & Halaman Katalog",
      description: "Menampilkan daftar 20 produk kopi dengan filter roast profile dan foto berkualitas tinggi.",
      order: 1,
      amount: 1250000,
      status: "APPROVED",
      submissionNotes: "Desain katalog telah selesai dan online di staging domain. Silakan dicek di browser HP.",
      submissionUrl: "https://katalog-kopi-staging.vercel.app",
      approvedAt: new Date(Date.now() - 8 * 86400000),
    },
  });

  // Milestone 2: Integrasi WA & Peluncuran (Approved)
  const milestone2 = await prisma.milestone.create({
    data: {
      contractId: contract1.id,
      projectId: completedProject.id,
      title: "Milestone 2: Integrasi Checkout WhatsApp & Deployment",
      description: "Menghubungkan form pemesanan dengan template pesan WhatsApp resmi dan peluncuran ke domain utama.",
      order: 2,
      amount: 1250000,
      status: "APPROVED",
      submissionNotes: "Integrasi WA dan kalkulator ongkir siap produksi. Domain utama sudah aktif dengan SSL.",
      submissionUrl: "https://kopinusantara.id",
      approvedAt: new Date(Date.now() - 2 * 86400000),
    },
  });

  // Transactions for completed project
  await prisma.transaction.create({
    data: {
      invoiceNumber: "INV-20261001-001",
      userId: client1.id,
      contractId: contract1.id,
      milestoneId: milestone1.id,
      amount: 1250000,
      platformFee: 100000,
      netAmount: 1150000,
      type: "PAYMENT_DEPOSIT",
      status: "SUCCESS",
      paymentMethod: "QRIS",
      referenceNumber: "QRIS-88237190",
      notes: "Pembayaran Escrow Milestone 1",
    },
  });

  await prisma.transaction.create({
    data: {
      invoiceNumber: "PAYOUT-MS1-9921",
      userId: talent1.id,
      contractId: contract1.id,
      milestoneId: milestone1.id,
      amount: 1250000,
      platformFee: 100000,
      netAmount: 1150000,
      type: "PAYOUT",
      status: "SUCCESS",
      notes: "Pencairan dana Milestone 1 ke Rizky Pratama",
    },
  });

  await prisma.transaction.create({
    data: {
      invoiceNumber: "INV-20261007-002",
      userId: client1.id,
      contractId: contract1.id,
      milestoneId: milestone2.id,
      amount: 1250000,
      platformFee: 100000,
      netAmount: 1150000,
      type: "PAYMENT_DEPOSIT",
      status: "SUCCESS",
      paymentMethod: "BANK_TRANSFER",
      referenceNumber: "BCA-10293847",
      notes: "Pembayaran Escrow Milestone 2",
    },
  });

  await prisma.transaction.create({
    data: {
      invoiceNumber: "PAYOUT-MS2-9922",
      userId: talent1.id,
      contractId: contract1.id,
      milestoneId: milestone2.id,
      amount: 1250000,
      platformFee: 100000,
      netAmount: 1150000,
      type: "PAYOUT",
      status: "SUCCESS",
      notes: "Pencairan dana Milestone 2 ke Rizky Pratama",
    },
  });

  // Reviews
  await prisma.review.create({
    data: {
      projectId: completedProject.id,
      contractId: contract1.id,
      authorId: client1.id,
      receiverId: talent1.id,
      rating: 5,
      comment: "Mas Rizky kerjanya sangat profesional dan komunikatif! Website katalog kopinya ringan sekali dan pesanan lewat WhatsApp langsung meningkat 40%. Sangat direkomendasikan untuk UMKM!",
      roleType: "CLIENT_TO_TALENT",
    },
  });

  await prisma.review.create({
    data: {
      projectId: completedProject.id,
      contractId: contract1.id,
      authorId: talent1.id,
      receiverId: client1.id,
      rating: 5,
      comment: "Pak Ahmad adalah klien yang sangat kooperatif, brief jelas, dan approval milestone cepat setelah hasil diserahkan. Senang bisa berkolaborasi!",
      roleType: "TALENT_TO_CLIENT",
    },
  });

  // 7. IN-PROGRESS PROJECT (Ready for user to test Milestone Review / Submission)
  const inProgressProject = await prisma.project.create({
    data: {
      slug: "redesign-uiux-mobile-app-batik-lestari",
      title: "Redesign UI/UX Mobile App Toko Online Batik Tradisional",
      category: "UI/UX Design",
      description: "Modernisasi tampilan aplikasi mobile katalog batik agar lebih elegan, menonjolkan nilai seni kain nusantara, dan memudahkan pembeli luar kota memilih motif.",
      budgetMin: 1800000,
      budgetMax: 2500000,
      complexityLevel: "ENTRY",
      estimatedDuration: "10 Hari",
      status: "IN_PROGRESS",
      clientId: client2.id,
      selectedTalentId: talent2.id,
      aiSummary: "Redesain UI/UX berkonsep modern heritage untuk meningkatkan daya tarik produk batik ke generasi muda.",
    },
  });

  const proposal2 = await prisma.proposal.create({
    data: {
      projectId: inProgressProject.id,
      talentId: talent2.id,
      coverLetter: "Halo Ibu Siti, saya sangat terinspirasi dengan keindahan karya Batik Lestari Solo. Saya akan merancang desain UI/UX mobile yang elegan dengan nuansa earth tone dan flow belanja yang simpel.",
      proposedBudget: 2000000,
      proposedDuration: "10 Hari",
      aiAssisted: true,
      status: "ACCEPTED",
    },
  });

  const contract2 = await prisma.contract.create({
    data: {
      projectId: inProgressProject.id,
      clientId: client2.id,
      talentId: talent2.id,
      proposalId: proposal2.id,
      totalAmount: 2000000,
      platformFee: 160000,
      talentEarnings: 1840000,
      status: "ACTIVE",
    },
  });

  // Milestone 1 (Approved)
  await prisma.milestone.create({
    data: {
      contractId: contract2.id,
      projectId: inProgressProject.id,
      title: "Milestone 1: Wireframe & Moodboard Batik Heritage",
      description: "Penetapan palet warna, tipografi, dan wireframe 12 halaman utama aplikasi.",
      order: 1,
      amount: 1000000,
      status: "APPROVED",
      submissionNotes: "Moodboard dan wireframe Figma telah dikirimkan dan disetujui klien.",
      submissionUrl: "https://figma.com/sample-batik-wireframe",
      approvedAt: new Date(Date.now() - 3 * 86400000),
    },
  });

  // Milestone 2 (SUBMITTED - Ready for UMKM approval/revision test!)
  await prisma.milestone.create({
    data: {
      contractId: contract2.id,
      projectId: inProgressProject.id,
      title: "Milestone 2: High-Fidelity UI & Prototipe Interaktif",
      description: "Desain visual final penuh warna, aset ekspor, dan prototipe klik flow checkout.",
      order: 2,
      amount: 1000000,
      status: "SUBMITTED",
      submissionNotes: "Halo Ibu Siti, High-Fidelity Prototype sudah selesai lengkap dengan animasi transisi. Silakan dicoba klik di link Figma berikut dan berikan tanggapan.",
      submissionUrl: "https://figma.com/sample-batik-hifi-prototype",
    },
  });

  // 8. OPEN PROJECT (Ready for Talents to Submit Proposals with AI Assistant)
  const openProject = await prisma.project.create({
    data: {
      slug: "instalasi-jaringan-wifi-mikrotik-kafe-3-lantai",
      title: "Instalasi Jaringan Wi-Fi & Sistem Voucher MikroTik Kafe 3 Lantai",
      category: "Network & Server",
      description: "Kami membutuhkan tenaga IT jaringan untuk memasang dan mengkonfigurasi router MikroTik serta Access Point di gedung kafe baru 3 lantai. Pengunjung kafe sering mengeluhkan Wi-Fi lemot saat ramai. Diperlukan manajemen bandwidth merata dan portal voucher login.",
      budgetMin: 1500000,
      budgetMax: 3000000,
      complexityLevel: "INTERMEDIATE",
      estimatedDuration: "1-2 Minggu",
      status: "OPEN",
      clientId: client1.id,
      aiSummary: "Optimalisasi koneksi internet kafe multi-lantai dengan pembatasan bandwidth dinamis per pelanggan.",
      aiSuggestedStack: JSON.stringify(["MikroTik RouterOS", "Access Point Ubiquiti / Ruijie", "Bandwidth Queue Tree"]),
    },
  });

  // Pending proposal from talent3
  await prisma.proposal.create({
    data: {
      projectId: openProject.id,
      talentId: talent3.id,
      coverLetter: "Halo Pak Ahmad, saya berpengalaman menangani instalasi jaringan Wi-Fi untuk lebih dari 15 restoran dan kafe di Jawa Timur. Saya akan mengkonfigurasi MikroTik dengan pembagian bandwidth Queue Tree dinamis sehingga saat ramai tidak akan ada user yang rakus kuota.",
      proposedBudget: 2200000,
      proposedDuration: "7 Hari",
      status: "PENDING",
    },
  });

  // 9. CONVERSATION & CHAT SAMPLE
  const conversation = await prisma.conversation.create({
    data: {
      clientId: client1.id,
      talentId: talent1.id,
      projectId: completedProject.id,
      lastMessageAt: new Date(),
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: client1.id,
      content: "Halo Mas Rizky, terima kasih atas proposalnya. Apakah bisa ditambahkan fitur cetak struk via bluetooth printer?",
      createdAt: new Date(Date.now() - 14 * 86400000),
      isRead: true,
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: talent1.id,
      content: "Halo Pak Ahmad! Tentu bisa, saya sudah biasa mengintegrasikan Web Bluetooth API untuk printer thermal 58mm & 80mm.",
      createdAt: new Date(Date.now() - 14 * 86400000 + 1800000),
      isRead: true,
    },
  });

  // 10. SAMPLE DISPUTE (For Admin Dispute Panel)
  const disputeSample = await prisma.dispute.create({
    data: {
      contractId: contract2.id,
      initiatorId: client2.id,
      respondentId: talent2.id,
      reason: "Penyesuaian revisi palet warna batik",
      description: "Klien menginginkan penyesuaian sedikit nuansa warna coklat sogan agar lebih mendekati kain asli, talenta sudah bersedia menyesuaikan.",
      status: "OPEN",
    },
  });

  console.log(`✅ Seeding Complete!`);
  console.log(`👤 Admin: admin@solusiku.id / solusiku123`);
  console.log(`👤 Client UMKM: kopi.nusantara@gmail.com / solusiku123`);
  console.log(`👤 Client UMKM 2: batik.lestari@gmail.com / solusiku123`);
  console.log(`💻 Talent: rizky.dev@gmail.com / solusiku123`);
  console.log(`🎨 Talent: dina.designer@gmail.com / solusiku123`);
  console.log(`🌐 Talent: arief.netsec@gmail.com / solusiku123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
