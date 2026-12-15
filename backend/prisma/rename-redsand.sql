-- Renames the schema and column from the project's old name, keeping all data.
-- Safe to run repeatedly, and does nothing on a new database.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'redsand') THEN
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'envelope') THEN
      RAISE EXCEPTION 'Both "redsand" and "envelope" schemas exist. Merge or remove one before continuing.';
    END IF;
    ALTER SCHEMA redsand RENAME TO envelope;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'envelope' AND table_name = 'User' AND column_name = 'redsandPublicKey'
  ) THEN
    ALTER TABLE envelope."User" RENAME COLUMN "redsandPublicKey" TO "envelopePublicKey";
  END IF;
END $$;
