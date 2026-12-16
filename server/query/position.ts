export const CREATE_POSITION_QUERY = `
  INSERT INTO positions (
    election_id,
    title,
    description,
    display_order,
    mode,
    max_selections,
    allow_applications,
    application_start_time,
    application_end_time
  )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING
      id,
      election_id,
      title,
      description,
      display_order,
      mode,
      max_selections,
      allow_applications,
      application_start_time,
      application_end_time
`;

export const GET_ALL_POSITIONS_QUERY = `
  SELECT
    p.id,
    p.election_id,
    p.title,
    p.description,
    p.display_order,
    p.mode,
    p.max_selections,
    p.allow_applications,
    p.application_start_time,
    p.application_end_time,
	COUNT(c.id) FILTER (WHERE c.status = 'approved') as total_candidate
FROM
    positions as p
	LEFT JOIN candidates as c ON p.id = c.position_id 
WHERE
    p.election_id = $1
GROUP BY
	p.id
ORDER BY
    display_order ASC,
    title ASC
`;
