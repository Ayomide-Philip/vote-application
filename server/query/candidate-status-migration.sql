ALTER TABLE candidates
    ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'approved';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'candidates_status_check'
          AND conrelid = 'candidates'::regclass
    ) THEN
        ALTER TABLE candidates
            ADD CONSTRAINT candidates_status_check
            CHECK (status IN ('pending', 'approved', 'rejected'));
    END IF;
END;
$$;
