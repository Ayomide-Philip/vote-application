-- Adds results visibility controls, hashed voting receipts, and voter cast timestamps.
-- Safe to run against an existing Ballot database.
ALTER TABLE elections
ADD COLUMN IF NOT EXISTS results_visibility VARCHAR(20) NOT NULL DEFAULT 'POST_ELECTION' CHECK (
  results_visibility IN ('REAL_TIME', 'POST_ELECTION')
);

ALTER TABLE ballots
ADD COLUMN IF NOT EXISTS receipt_hash CHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS ballots_receipt_hash_uidx ON ballots (receipt_hash)
WHERE
  receipt_hash IS NOT NULL;

ALTER TABLE voters
ADD COLUMN IF NOT EXISTS voted_at TIMESTAMPTZ;
