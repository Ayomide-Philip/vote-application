DROP TABLE IF EXISTS ballot_selections CASCADE;

DROP TABLE IF EXISTS ballots CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS positions_id_election_id_uidx ON positions (id, election_id);

CREATE UNIQUE INDEX IF NOT EXISTS candidates_id_election_position_uidx ON candidates (id, election_id, position_id);

CREATE TABLE IF NOT EXISTS ballots (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    election_id uuid NOT NULL REFERENCES elections (id) ON DELETE CASCADE,
    cast_at timestamptz NOT NULL DEFAULT now (),
    receipt_hash CHAR(64),
    UNIQUE (id, election_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ballots_receipt_hash_uidx ON ballots (receipt_hash)
WHERE
    receipt_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS ballot_selections (
    ballot_id uuid NOT NULL,
    election_id uuid NOT NULL,
    position_id uuid NOT NULL,
    candidate_id uuid NOT NULL,
    PRIMARY KEY (ballot_id, position_id, candidate_id),
    FOREIGN KEY (ballot_id, election_id) REFERENCES ballots (id, election_id) ON DELETE CASCADE,
    FOREIGN KEY (position_id, election_id) REFERENCES positions (id, election_id) ON DELETE CASCADE,
    FOREIGN KEY (candidate_id, election_id, position_id) REFERENCES candidates (id, election_id, position_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS ballots_election_id_idx ON ballots (election_id);

CREATE INDEX IF NOT EXISTS ballot_selections_position_candidate_idx ON ballot_selections (position_id, candidate_id);
