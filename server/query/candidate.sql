drop table if exists candidates cascade;

create table if not exists candidates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    election_id uuid NOT NULL REFERENCES elections (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    position_id uuid NOT NULL REFERENCES positions (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW (),
    updated_at TIMESTAMPTZ DEFAULT NOW ()
);