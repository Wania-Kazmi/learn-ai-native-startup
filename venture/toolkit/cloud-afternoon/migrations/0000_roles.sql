-- Step 5, part 1 of 2: the two roles the wall needs. `npm run db:roles` runs this once, as
-- Neon's admin role (neondb_owner, from .env.local). Part 2, 0001_notes.sql, runs as toolkit_owner.
--
-- The roles are made with SQL because neondb_owner, and every role made in Neon's Console or
-- by its CLI or API, can skip row-level security even when it is forced.
--   toolkit_owner   will own the notes table. Used only on this Mac, never deployed.
--   toolkit_worker  the role the Worker connects as. It will only be allowed to read.
--
-- The script makes both passwords at random on this Mac and sends them as settings of this one
-- transaction (toolkit.owner_password and toolkit.worker_password), so no statement's text, and
-- no query history, ever contains them. Run again, it gives both roles new passwords.
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'toolkit_owner') THEN
    EXECUTE format('ALTER ROLE toolkit_owner LOGIN NOBYPASSRLS PASSWORD %L',
                   current_setting('toolkit.owner_password'));
  ELSE
    EXECUTE format('CREATE ROLE toolkit_owner LOGIN NOBYPASSRLS PASSWORD %L',
                   current_setting('toolkit.owner_password'));
  END IF;

  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'toolkit_worker') THEN
    EXECUTE format('ALTER ROLE toolkit_worker LOGIN NOBYPASSRLS PASSWORD %L',
                   current_setting('toolkit.worker_password'));
  ELSE
    EXECUTE format('CREATE ROLE toolkit_worker LOGIN NOBYPASSRLS PASSWORD %L',
                   current_setting('toolkit.worker_password'));
  END IF;

  -- The owner role may create the notes table in the public schema. The Worker's role may not.
  GRANT CREATE ON SCHEMA public TO toolkit_owner;
END $$;
