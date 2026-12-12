ALTER TABLE positions
    ADD COLUMN IF NOT EXISTS allow_applications boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS application_start_time timestamptz,
    ADD COLUMN IF NOT EXISTS application_end_time timestamptz;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'positions_application_window_check'
          AND conrelid = 'positions'::regclass
    ) THEN
        ALTER TABLE positions
            ADD CONSTRAINT positions_application_window_check
            CHECK (
                (not allow_applications and application_start_time is null and application_end_time is null)
                or (
                    allow_applications
                    and application_start_time is not null
                    and application_end_time is not null
                    and application_start_time < application_end_time
                )
            );
    END IF;
END;
$$;
