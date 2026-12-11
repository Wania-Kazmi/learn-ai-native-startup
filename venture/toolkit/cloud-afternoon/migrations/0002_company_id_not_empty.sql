-- Step 5, part 3, added by my co-founder on 11 December 2026, from the review of steps 0 to 6
-- (venture/docs/review-steps-00-06.md). It changes the live database, so only I run it.
--
-- The rule: a row's company_id can't be empty or only spaces.
--
-- Why: the policy in 0001_notes.sql compares company_id with current_setting('app.company_id', true).
-- On a connection used before, that gives an empty string when no company is set. A row whose
-- company_id is empty would match it. A query with no company set would then see that row, and the
-- policy's WITH CHECK would let the owner role add such a row. With this rule, no row can have an
-- empty company_id, so no company set still means no rows.
--
-- How to run it: npm run db:no-empty-company, on this Mac. It connects as toolkit_owner, the role
-- that owns notes, with OWNER_DATABASE_URL from .dev.vars, the same way npm run db:migrate does,
-- and it never prints it. Neon's admin connection (.env.local) is only for making the two roles.
--
-- Safe to run twice: it adds the rule only when it isn't there yet. It stops, with nothing changed,
-- unless it runs as toolkit_owner. Adding the rule also checks every row already in notes, and
-- stops if one breaks it. The test for this rule in test/wall.spec.ts is skipped until it exists.
--
-- One statement only: the script sends the whole file at once, without its last semicolon.
-- Keep every comment above the statement.
DO $$
BEGIN
  IF current_user <> 'toolkit_owner' THEN
    RAISE EXCEPTION 'Run this as toolkit_owner, the owner of notes, not as %', current_user;
  END IF;

  IF NOT EXISTS (
    SELECT FROM pg_constraint
    WHERE conrelid = 'public.notes'::regclass
      AND conname = 'notes_company_id_not_empty'
  ) THEN
    ALTER TABLE public.notes
      ADD CONSTRAINT notes_company_id_not_empty CHECK (btrim(company_id) <> '');
  END IF;
END $$;
