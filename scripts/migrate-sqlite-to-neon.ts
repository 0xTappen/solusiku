import { DatabaseSync } from 'node:sqlite';
import { PrismaClient } from '@prisma/client';

const sqlite = new DatabaseSync('prisma/dev.db');
const prisma = new PrismaClient();

function toDate(val: any) {
  if (!val) return null;
  return new Date(val);
}

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function migrate() {
  console.log('🚀 Starting SQLite (dev.db) -> Neon PostgreSQL migration...');

  console.log('🧹 Cleaning existing Neon DB records...');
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
  console.log('✅ Cleaned.');

  // 1. Users
  const rawUsers = sqlite.prepare('SELECT * FROM "User"').all() as any[];
  console.log(`Migrating ${rawUsers.length} Users...`);
  for (const c of chunk(rawUsers, 100)) {
    await prisma.user.createMany({
      data: c.map(r => ({
        id: r.id,
        email: r.email,
        passwordHash: r.passwordHash,
        name: r.name,
        role: r.role,
        avatarUrl: r.avatarUrl,
        phone: r.phone,
        city: r.city,
        isVerified: Boolean(r.isVerified),
        isActive: Boolean(r.isActive),
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 2. Skills
  const rawSkills = sqlite.prepare('SELECT * FROM "Skill"').all() as any[];
  console.log(`Migrating ${rawSkills.length} Skills...`);
  for (const c of chunk(rawSkills, 100)) {
    await prisma.skill.createMany({
      data: c.map(r => ({
        id: r.id,
        name: r.name,
        category: r.category,
        icon: r.icon,
      })),
      skipDuplicates: true,
    });
  }

  // 3. Profiles
  const rawProfiles = sqlite.prepare('SELECT * FROM "Profile"').all() as any[];
  console.log(`Migrating ${rawProfiles.length} Profiles...`);
  for (const c of chunk(rawProfiles, 100)) {
    await prisma.profile.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        bio: r.bio,
        tagline: r.tagline,
        website: r.website,
        github: r.github,
        linkedin: r.linkedin,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 4. TalentProfiles
  const rawTalentProfiles = sqlite.prepare('SELECT * FROM "TalentProfile"').all() as any[];
  console.log(`Migrating ${rawTalentProfiles.length} TalentProfiles...`);
  for (const c of chunk(rawTalentProfiles, 100)) {
    await prisma.talentProfile.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        title: r.title,
        bio: r.bio,
        category: r.category,
        hourlyRate: Number(r.hourlyRate),
        experienceYears: Number(r.experienceYears),
        education: r.education,
        availabilityStatus: r.availabilityStatus,
        rating: Number(r.rating),
        reviewCount: Number(r.reviewCount),
        totalEarnings: Number(r.totalEarnings),
        completedProjects: Number(r.completedProjects),
        resumeUrl: r.resumeUrl,
        githubUrl: r.githubUrl,
        portfolioUrl: r.portfolioUrl,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 5. BusinessProfiles
  const rawBusinessProfiles = sqlite.prepare('SELECT * FROM "BusinessProfile"').all() as any[];
  console.log(`Migrating ${rawBusinessProfiles.length} BusinessProfiles...`);
  for (const c of chunk(rawBusinessProfiles, 100)) {
    await prisma.businessProfile.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        companyName: r.companyName,
        industry: r.industry,
        companySize: r.companySize,
        description: r.description,
        website: r.website,
        address: r.address,
        city: r.city,
        npwp: r.npwp,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 6. TalentSkills
  const rawTalentSkills = sqlite.prepare('SELECT * FROM "TalentSkill"').all() as any[];
  console.log(`Migrating ${rawTalentSkills.length} TalentSkills...`);
  for (const c of chunk(rawTalentSkills, 200)) {
    await prisma.talentSkill.createMany({
      data: c.map(r => ({
        id: r.id,
        talentProfileId: r.talentProfileId,
        skillId: r.skillId,
        proficiency: r.proficiency,
        yearsOfExp: Number(r.yearsOfExp),
      })),
      skipDuplicates: true,
    });
  }

  // 7. Services
  const rawServices = sqlite.prepare('SELECT * FROM "Service"').all() as any[];
  console.log(`Migrating ${rawServices.length} Services...`);
  for (const c of chunk(rawServices, 100)) {
    await prisma.service.createMany({
      data: c.map(r => ({
        id: r.id,
        talentProfileId: r.talentProfileId,
        title: r.title,
        slug: r.slug,
        description: r.description,
        category: r.category,
        startingPrice: Number(r.startingPrice),
        deliveryDays: Number(r.deliveryDays),
        revisionCount: Number(r.revisionCount),
        coverImage: r.coverImage,
        features: r.features,
        isActive: Boolean(r.isActive),
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 8. Portfolios
  const rawPortfolios = sqlite.prepare('SELECT * FROM "Portfolio"').all() as any[];
  console.log(`Migrating ${rawPortfolios.length} Portfolios...`);
  for (const c of chunk(rawPortfolios, 100)) {
    await prisma.portfolio.createMany({
      data: c.map(r => ({
        id: r.id,
        talentProfileId: r.talentProfileId,
        title: r.title,
        description: r.description,
        category: r.category,
        projectUrl: r.projectUrl,
        githubUrl: r.githubUrl,
        imageUrl: r.imageUrl,
        completionDate: toDate(r.completionDate),
        tags: r.tags,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 9. Projects
  const rawProjects = sqlite.prepare('SELECT * FROM "Project"').all() as any[];
  console.log(`Migrating ${rawProjects.length} Projects...`);
  for (const c of chunk(rawProjects, 100)) {
    await prisma.project.createMany({
      data: c.map(r => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        category: r.category,
        budgetMin: Number(r.budgetMin),
        budgetMax: Number(r.budgetMax),
        complexityLevel: r.complexityLevel,
        estimatedDuration: r.estimatedDuration,
        status: r.status,
        clientId: r.clientId,
        selectedTalentId: r.selectedTalentId,
        attachments: r.attachments,
        aiSummary: r.aiSummary,
        aiSuggestedStack: r.aiSuggestedStack,
        aiComplexity: r.aiComplexity,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 10. Proposals
  const rawProposals = sqlite.prepare('SELECT * FROM "Proposal"').all() as any[];
  console.log(`Migrating ${rawProposals.length} Proposals...`);
  for (const c of chunk(rawProposals, 200)) {
    await prisma.proposal.createMany({
      data: c.map(r => ({
        id: r.id,
        projectId: r.projectId,
        talentId: r.talentId,
        coverLetter: r.coverLetter,
        proposedBudget: Number(r.proposedBudget),
        proposedDuration: r.proposedDuration,
        aiAssisted: Boolean(r.aiAssisted),
        status: r.status,
        milestonesPlan: r.milestonesPlan,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 11. Contracts
  const rawContracts = sqlite.prepare('SELECT * FROM "Contract"').all() as any[];
  console.log(`Migrating ${rawContracts.length} Contracts...`);
  for (const c of chunk(rawContracts, 50)) {
    await prisma.contract.createMany({
      data: c.map(r => ({
        id: r.id,
        projectId: r.projectId,
        clientId: r.clientId,
        talentId: r.talentId,
        proposalId: r.proposalId,
        totalAmount: Number(r.totalAmount),
        platformFee: Number(r.platformFee),
        talentEarnings: Number(r.talentEarnings),
        status: r.status,
        startDate: toDate(r.startDate),
        endDate: toDate(r.endDate),
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 12. Milestones
  const rawMilestones = sqlite.prepare('SELECT * FROM "Milestone"').all() as any[];
  console.log(`Migrating ${rawMilestones.length} Milestones...`);
  for (const c of chunk(rawMilestones, 50)) {
    await prisma.milestone.createMany({
      data: c.map(r => ({
        id: r.id,
        contractId: r.contractId,
        projectId: r.projectId,
        title: r.title,
        description: r.description,
        order: Number(r.order),
        amount: Number(r.amount),
        dueDate: toDate(r.dueDate),
        status: r.status,
        submissionNotes: r.submissionNotes,
        submissionUrl: r.submissionUrl,
        submissionAttachment: r.submissionAttachment,
        revisionNotes: r.revisionNotes,
        approvedAt: toDate(r.approvedAt),
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 13. Transactions
  const rawTransactions = sqlite.prepare('SELECT * FROM "Transaction"').all() as any[];
  console.log(`Migrating ${rawTransactions.length} Transactions...`);
  for (const c of chunk(rawTransactions, 50)) {
    await prisma.transaction.createMany({
      data: c.map(r => ({
        id: r.id,
        invoiceNumber: r.invoiceNumber,
        userId: r.userId,
        contractId: r.contractId,
        milestoneId: r.milestoneId,
        amount: Number(r.amount),
        platformFee: Number(r.platformFee),
        netAmount: Number(r.netAmount),
        type: r.type,
        status: r.status,
        paymentMethod: r.paymentMethod,
        referenceNumber: r.referenceNumber,
        notes: r.notes,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 14. Payments
  const rawPayments = sqlite.prepare('SELECT * FROM "Payment"').all() as any[];
  console.log(`Migrating ${rawPayments.length} Payments...`);
  for (const c of chunk(rawPayments, 50)) {
    await prisma.payment.createMany({
      data: c.map(r => ({
        id: r.id,
        transactionId: r.transactionId,
        orderId: r.orderId,
        externalId: r.externalId,
        paymentGateway: r.paymentGateway,
        amount: Number(r.amount),
        status: r.status,
        paymentUrl: r.paymentUrl,
        snapToken: r.snapToken,
        paymentMethod: r.paymentMethod,
        paidAt: toDate(r.paidAt),
        metadata: r.metadata,
        createdAt: toDate(r.createdAt) || new Date(),
        updatedAt: toDate(r.updatedAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 15. Conversations
  const rawConversations = sqlite.prepare('SELECT * FROM "Conversation"').all() as any[];
  console.log(`Migrating ${rawConversations.length} Conversations...`);
  for (const c of chunk(rawConversations, 50)) {
    await prisma.conversation.createMany({
      data: c.map(r => ({
        id: r.id,
        clientId: r.clientId,
        talentId: r.talentId,
        projectId: r.projectId,
        lastMessageAt: toDate(r.lastMessageAt),
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 16. Messages
  const rawMessages = sqlite.prepare('SELECT * FROM "Message"').all() as any[];
  console.log(`Migrating ${rawMessages.length} Messages...`);
  for (const c of chunk(rawMessages, 50)) {
    await prisma.message.createMany({
      data: c.map(r => ({
        id: r.id,
        conversationId: r.conversationId,
        senderId: r.senderId,
        content: r.content,
        attachmentUrl: r.attachmentUrl,
        attachmentName: r.attachmentName,
        isRead: Boolean(r.isRead),
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 17. Reviews
  const rawReviews = sqlite.prepare('SELECT * FROM "Review"').all() as any[];
  console.log(`Migrating ${rawReviews.length} Reviews...`);
  for (const c of chunk(rawReviews, 50)) {
    await prisma.review.createMany({
      data: c.map(r => ({
        id: r.id,
        projectId: r.projectId,
        contractId: r.contractId,
        authorId: r.authorId,
        receiverId: r.receiverId,
        rating: Number(r.rating),
        comment: r.comment,
        roleType: r.roleType,
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 18. Notifications
  const rawNotifications = sqlite.prepare('SELECT * FROM "Notification"').all() as any[];
  console.log(`Migrating ${rawNotifications.length} Notifications...`);
  for (const c of chunk(rawNotifications, 50)) {
    await prisma.notification.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        title: r.title,
        message: r.message,
        type: r.type,
        link: r.link,
        isRead: Boolean(r.isRead),
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 19. Disputes
  const rawDisputes = sqlite.prepare('SELECT * FROM "Dispute"').all() as any[];
  console.log(`Migrating ${rawDisputes.length} Disputes...`);
  for (const c of chunk(rawDisputes, 50)) {
    await prisma.dispute.createMany({
      data: c.map(r => ({
        id: r.id,
        contractId: r.contractId,
        milestoneId: r.milestoneId,
        initiatorId: r.initiatorId,
        respondentId: r.respondentId,
        reason: r.reason,
        description: r.description,
        evidenceUrl: r.evidenceUrl,
        status: r.status,
        resolutionNotes: r.resolutionNotes,
        resolvedByAdminId: r.resolvedByAdminId,
        refundAmount: r.refundAmount !== null ? Number(r.refundAmount) : null,
        createdAt: toDate(r.createdAt) || new Date(),
        resolvedAt: toDate(r.resolvedAt),
      })),
      skipDuplicates: true,
    });
  }

  // 20. AIInteractions
  const rawAIInteractions = sqlite.prepare('SELECT * FROM "AIInteraction"').all() as any[];
  console.log(`Migrating ${rawAIInteractions.length} AIInteractions...`);
  for (const c of chunk(rawAIInteractions, 50)) {
    await prisma.aIInteraction.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        type: r.type,
        prompt: r.prompt,
        response: r.response,
        tokensUsed: Number(r.tokensUsed),
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  // 21. AuditLogs
  const rawAuditLogs = sqlite.prepare('SELECT * FROM "AuditLog"').all() as any[];
  console.log(`Migrating ${rawAuditLogs.length} AuditLogs...`);
  for (const c of chunk(rawAuditLogs, 50)) {
    await prisma.auditLog.createMany({
      data: c.map(r => ({
        id: r.id,
        userId: r.userId,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        details: r.details,
        ipAddress: r.ipAddress,
        createdAt: toDate(r.createdAt) || new Date(),
      })),
      skipDuplicates: true,
    });
  }

  console.log('🎉 Migration finished successfully!');
}

migrate()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
