drop table if exists positions cascade;

create table positions (
    id uuid primary key default gen_random_uuid (),
    election_id uuid not null references elections (id) on delete cascade,
    title varchar(100) not null,
    description varchar(255) not null default '',
    display_order integer not null default 0,
    mode varchar(20) not null default 'single' check (mode in ('single', 'multiple')),
    max_selections integer not null default 1,
    constraint positions_selection_limit_check check (
        (
            mode = 'single'
            and max_selections = 1
        )
        or (
            mode = 'multiple'
            and max_selections >= 2
        )
    ),
    allow_applications boolean not null default false,
    application_start_time timestamptz,
    application_end_time timestamptz,
    constraint positions_application_window_check check (
        (
            not allow_applications
            and application_start_time is null
            and application_end_time is null
        )
        or (
            allow_applications
            and application_start_time is not null
            and application_end_time is not null
            and application_start_time < application_end_time
        )
    ),
    created_at timestamp
    with
        time zone default now (),
        updated_at timestamp
    with
        time zone default now ()
);

create unique index positions_election_id_title_idx on positions (election_id, lower(title));

create index positions_election_id_display_order_idx on positions (election_id, display_order);

create unique index positions_id_election_id_uidx on positions (id, election_id);
