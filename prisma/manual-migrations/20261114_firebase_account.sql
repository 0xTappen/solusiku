-- Required for Firebase-to-Solusiku identity mapping used by /api/v1/mobile/auth/login.
-- Review the target DATABASE_URL before applying. This project currently points to Neon.
CREATE TABLE IF NOT EXISTS "FirebaseAccount" (
  "id" TEXT NOT NULL,
  "firebaseUid" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FirebaseAccount_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FirebaseAccount_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "FirebaseAccount_firebaseUid_key"
  ON "FirebaseAccount"("firebaseUid");
CREATE UNIQUE INDEX IF NOT EXISTS "FirebaseAccount_userId_key"
  ON "FirebaseAccount"("userId");
