const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrate() {
  try {
    console.log('1. Checking existing duplicate reviews...');
    const dups = await prisma.$queryRawUnsafe(`
      SELECT "projectId", "authorId", count(*) 
      FROM "Review" 
      GROUP BY "projectId", "authorId" 
      HAVING count(*) > 1;
    `);
    console.log('--> Duplicates found:', dups.length);

    console.log('2. Creating Review_projectId_authorId_key unique index...');
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "Review_projectId_authorId_key"
      ON "Review"("projectId", "authorId");
    `);
    console.log('--> Review index created successfully!');

    console.log('3. Cleaning old sha256 fcm tokens...');
    await prisma.$executeRawUnsafe(`
      DELETE FROM "MobileDevice" WHERE length("fcmToken") = 64 AND "fcmToken" ~ '^[0-9a-f]{64}$';
    `);

    console.log('4. Deduplicating MobileDevice tokens...');
    await prisma.$executeRawUnsafe(`
      DELETE FROM "MobileDevice" a USING "MobileDevice" b WHERE a."id" > b."id" AND a."fcmToken" = b."fcmToken";
    `);

    console.log('5. Creating MobileDevice_fcmToken_key unique index...');
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "MobileDevice_fcmToken_key" ON "MobileDevice"("fcmToken");
    `);
    console.log('--> MobileDevice index created successfully!');

    await prisma.$disconnect();
    console.log('ALL MIGRATIONS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Migration error:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

migrate();
