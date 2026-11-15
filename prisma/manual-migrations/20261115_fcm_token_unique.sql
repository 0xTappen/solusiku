-- FCM tokens are opaque credentials needed by server-side Firebase Admin.
-- Existing SHA-256-only registrations cannot be dispatched; clients re-register on launch.
DELETE FROM "MobileDevice" WHERE length("fcmToken") = 64 AND "fcmToken" ~ '^[0-9a-f]{64}$';
DELETE FROM "MobileDevice" a USING "MobileDevice" b WHERE a."id" > b."id" AND a."fcmToken" = b."fcmToken";
CREATE UNIQUE INDEX IF NOT EXISTS "MobileDevice_fcmToken_key" ON "MobileDevice"("fcmToken");
