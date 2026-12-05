export const GET_VOTERS_IN_ELECTIONS = `select
    u.id as user_id,
	v.id as voter_id,
	u.fullname as username,
	u.email as user_email,
	v.status,
	v.joined_at,
	v.updated_at
from
    voters as v
    inner join users as u on u.id = v.user_id
where
    election_id = $1
`;

export const UPDATE_VOTER_STATUS_QUERY = `
  UPDATE voters
  SET status = $1, updated_at = NOW()
  WHERE id = $2 AND election_id = $3
  RETURNING user_id, status
`;
