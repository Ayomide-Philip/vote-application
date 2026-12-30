const ADMIN_ELECTIONS_SELECT = `
  select
    e.id,
    u.fullname as admin_fullname,
    u.image_url as admin_profile_picture,
    e.title as election_title,
    e.description as election_description,
    e.election_code,
    e.start_time,
    e.end_time,
    e.election_type,
    'admin'::text as role,
    null::varchar as voter_status,
    null::timestamptz as voter_joined_at,
    count(v.user_id)::int as total_voters,
    e.created_at
  from
    elections as e
    inner join users as u on u.id = e.creator_id
    left join voters as v on v.election_id = e.id
  where
    e.creator_id = $1
  group by
    e.id,
    u.id
`;

const VOTER_ELECTIONS_SELECT = `
  select
    e.id,
    u.fullname as admin_fullname,
    u.image_url as admin_profile_picture,
    e.title as election_title,
    e.description as election_description,
    e.election_code,
    e.start_time,
    e.end_time,
    e.election_type,
    case when c.user_id is not null then 'candidate' else 'voter' end as role,
    v.status as voter_status,
    v.joined_at as voter_joined_at,
    (select count(*)::int from voters as v2 where v2.election_id = e.id) as total_voters,
    e.created_at
  from
    voters as v
    inner join elections as e on e.id = v.election_id
    inner join users as u on u.id = e.creator_id
    left join candidates as c
      on c.election_id = e.id
      and c.user_id = v.user_id
      and c.status = 'approved'
  where
    v.user_id = $1
`;

export const GET_ELECTION_BY_ID_QUERY = `
select
    e.id AS election_id,
    u.fullname AS admin_fullname,
    u.image_url AS admin_profile_picture,
    e.title AS election_title,
    e.description AS election_description,
    e.election_code,
    e.election_type,
    e.results_visibility,
    e.domain_label AS election_domain_label,
    e.created_at,
    v.status AS voter_status,
    CASE
        when e.creator_id = $2 then 'admin'
        when c.user_id is not null then 'candidate'
        when v.user_id is not null then 'voter'
        ELSE null
    END AS role,
    e.start_time,
    e.end_time
from
    elections as e
    left join users as u on e.creator_id = u.id
    left join voters as v on v.election_id = e.id and v.user_id = $2
    left join candidates as c
      on c.election_id = e.id
      and c.user_id = $2
      and c.status = 'approved'
where
    e.id = $1
    and (
        e.creator_id = $2
        or v.status in ('approved', 'pending')
        or c.user_id is not null
    )
`;

export const GET_ADMIN_ELECTIONS_QUERY = `
  ${ADMIN_ELECTIONS_SELECT}
  order by
    e.created_at desc;
`;

export const GET_VOTER_ELECTIONS_QUERY = `
  ${VOTER_ELECTIONS_SELECT}
  and c.user_id is null
  order by
    v.joined_at desc;
`;

export const GET_CANDIDATE_ELECTIONS_QUERY = `
  ${VOTER_ELECTIONS_SELECT}
  and c.user_id is not null
  and c.status = 'approved'
  order by
    v.joined_at desc;
`;

export const GET_JOINED_ELECTIONS_QUERY = `
  ${VOTER_ELECTIONS_SELECT}
  union all
  select
    e.id,
    u.fullname as admin_fullname,
    u.image_url as admin_profile_picture,
    e.title as election_title,
    e.description as election_description,
    e.election_code,
    e.start_time,
    e.end_time,
    e.election_type,
    'candidate'::text as role,
    null::varchar as voter_status,
    null::timestamptz as voter_joined_at,
    (select count(*)::int from voters as v2 where v2.election_id = e.id) as total_voters,
    e.created_at
  from
    candidates as c
    inner join elections as e on e.id = c.election_id
    inner join users as u on u.id = e.creator_id
  where
    c.user_id = $1
    and c.status = 'approved'
    and not exists (
      select 1
      from voters as v
      where v.election_id = c.election_id
        and v.user_id = c.user_id
    )
  order by
    created_at desc;
`;

export const GET_ALL_ELECTIONS_QUERY = `
  ${ADMIN_ELECTIONS_SELECT}
  union all
  ${VOTER_ELECTIONS_SELECT}
  order by
    created_at desc;
`;

export const GET_USER_STATUS_AND_ROLE_QUERY = `
SELECT 
    v.status, 
    CASE 
        WHEN e.creator_id = $1 THEN 'admin' 
        WHEN c.user_id IS NOT NULL THEN 'candidate'
        WHEN v.user_id IS NOT NULL THEN 'voter' 
        ELSE NULL 
    END AS role 
FROM elections AS e
LEFT JOIN voters AS v 
    ON e.id = v.election_id 
    AND v.user_id = $1
LEFT JOIN candidates AS c
    ON e.id = c.election_id
    AND c.user_id = $1
    AND c.status = 'approved'
WHERE e.id = $2
  AND (
      e.creator_id = $1
      OR v.status IN ('approved', 'pending')
      OR c.user_id IS NOT NULL
  );
`;

export const GET_ELECTION_DETAILS_QUERY = `
select
    e.id as election_id,
	u.fullname as admin_fullname,
    e.title as election_title,
    e.description as election_description,
	e.election_code,
	e.election_type,
	e.results_visibility,
  e.domain_label as election_domain_label,
    e.start_time,
    e.end_time,
	e.created_at
from
    elections as e
    inner join users as u on e.creator_id = u.id where
    e.id = $1
`;

export const GET_USER_EXISTS_IN_ELECTION_QUERY = `
SELECT id 
FROM elections 
WHERE creator_id = $1 and id =$2

UNION

SELECT election_id 
FROM voters 
WHERE user_id = $1 and election_id = $2

UNION

SELECT election_id
FROM candidates
WHERE user_id = $1 and election_id = $2 and status = 'approved';
`;

export const GET_USER_IS_ADMIN_OF_ELECTION_QUERY = `select 1 from elections where id = $1 and creator_id = $2`;
