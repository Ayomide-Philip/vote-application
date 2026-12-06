export const GET_ALL_CANDIDATE_FOR_ELECTIONS = `
  SELECT
    c.id,
    c.user_id,
    c.election_id,
    c.position_id,
    p.title AS position_title,
    u.fullname AS name,
    u.email,
    u.image_url,
    c.department,
    c.manifesto,
    c.created_at
  FROM candidates AS c
  INNER JOIN users AS u ON u.id = c.user_id
  INNER JOIN positions AS p ON p.id = c.position_id
  WHERE c.election_id = $1
  ORDER BY p.display_order ASC, c.created_at ASC
`;
