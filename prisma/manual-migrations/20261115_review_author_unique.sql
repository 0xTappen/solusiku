-- Preflight: inspect and resolve existing duplicates before applying. Do not automatically
-- delete historical reviews; keep the legitimate record after manual adjudication.
-- SELECT "projectId", "authorId", count(*) FROM "Review"
-- GROUP BY "projectId", "authorId" HAVING count(*) > 1;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "Review" GROUP BY "projectId", "authorId" HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Duplicate project/author reviews exist; resolve them before applying uniqueness migration';
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "Review_projectId_authorId_key"
  ON "Review"("projectId", "authorId");

