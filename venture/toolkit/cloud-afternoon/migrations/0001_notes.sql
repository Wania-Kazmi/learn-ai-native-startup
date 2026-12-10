-- Step 5, part 2 of 2. Run from the Mac as toolkit_owner, by `npm run db:migrate`,
-- so that toolkit_owner owns the table. (Part 1, 0000_roles.sql, makes the roles.)
-- No semicolons inside comments: the script splits this file on them.

-- One shared table for every company. company_id says whose row it is.
CREATE TABLE notes (
  company_id text NOT NULL,
  body text NOT NULL
);

-- Turn row-level security on. Without a policy that allows a row, nobody sees it.
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Force it, so it holds the table's owner too. Without FORCE, toolkit_owner would see every row.
ALTER TABLE notes FORCE ROW LEVEL SECURITY;

-- The policy: a row is visible, and may be written, only when its company_id is the company
-- set for this transaction with set_config('app.company_id', ..., true).
-- USING filters the rows a query can see or change. WITH CHECK refuses a new or changed row
-- for another company. current_setting(..., true) gives NULL or an empty string when no company
-- is set, and neither matches a real company_id, so no company set means no rows.
CREATE POLICY notes_by_company ON notes
  FOR ALL
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

-- The Worker's role may only read. It can't add, change or delete rows, or empty the table.
GRANT SELECT ON notes TO toolkit_worker;
