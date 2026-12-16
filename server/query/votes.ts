export const GET_BALLOT_POSITIONS_QUERY = `
  SELECT
    p.id,
    p.title,
    p.description,
    p.display_order,
    p.mode,
    p.max_selections,
    c.id AS candidate_id,
    u.fullname AS candidate_name,
    u.image_url AS candidate_image_url,
    c.department,
    c.manifesto
  FROM positions AS p
  LEFT JOIN candidates AS c
    ON c.position_id = p.id
   AND c.election_id = p.election_id
   AND c.status = 'approved'
  LEFT JOIN users AS u ON u.id = c.user_id
  WHERE p.election_id = $1
  ORDER BY p.display_order ASC, p.title ASC, c.created_at ASC
`;

export const GET_ELECTION_RESULTS_QUERY = `
  WITH position_counts AS (
    SELECT
      position_id,
      COUNT(DISTINCT ballot_id)::int AS position_ballots
    FROM ballot_selections
    WHERE election_id = $1
    GROUP BY position_id
  )
  SELECT
    p.id AS position_id,
    p.title AS position_title,
    p.display_order,
    p.mode,
    p.max_selections,
    c.id AS candidate_id,
    u.fullname AS candidate_name,
    c.department,
    COUNT(bs.candidate_id)::int AS vote_count,
    COALESCE(pc.position_ballots, 0)::int AS position_ballots
  FROM positions AS p
  LEFT JOIN candidates AS c
    ON c.position_id = p.id
   AND c.election_id = p.election_id
   AND c.status = 'approved'
  LEFT JOIN users AS u ON u.id = c.user_id
  LEFT JOIN ballot_selections AS bs
    ON bs.position_id = p.id
   AND bs.candidate_id = c.id
   AND bs.election_id = p.election_id
  LEFT JOIN position_counts AS pc ON pc.position_id = p.id
  WHERE p.election_id = $1
  GROUP BY p.id, c.id, u.id, pc.position_ballots
  ORDER BY p.display_order ASC, p.title ASC, vote_count DESC, c.created_at ASC
`;
