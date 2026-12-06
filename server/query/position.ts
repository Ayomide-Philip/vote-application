export const CREATE_POSITION_QUERY = `
  INSERT INTO positions (election_id, title, description, display_order, mode)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, election_id, title, description, display_order, mode
`;

export const GET_ALL_POSITIONS_QUERY = `
  SELECT
    p.id,
    p.election_id,
    p.title,
    p.description,
    p.display_order,
    p.mode,
	COUNT(c.id) as total_candidate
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
