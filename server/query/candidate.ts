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
    c.status,
    c.created_at
  FROM candidates AS c
  INNER JOIN users AS u ON u.id = c.user_id
  INNER JOIN positions AS p ON p.id = c.position_id
  WHERE c.election_id = $1
    AND c.status = 'approved'
  ORDER BY p.display_order ASC, c.created_at ASC
`;

export const GET_PENDING_CANDIDATE_APPLICATIONS_QUERY = `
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
    c.status,
    c.created_at
  FROM candidates AS c
  INNER JOIN users AS u ON u.id = c.user_id
  INNER JOIN positions AS p ON p.id = c.position_id
  WHERE c.election_id = $1
    AND c.status = 'pending'
  ORDER BY c.created_at ASC
`;

export const GET_USER_CANDIDATE_APPLICATION_QUERY = `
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
    c.status,
    c.created_at
  FROM candidates AS c
  INNER JOIN users AS u ON u.id = c.user_id
  INNER JOIN positions AS p ON p.id = c.position_id
  WHERE c.election_id = $1
    AND c.user_id = $2
`;

export const GET_USER_ELECTION_CANDIDACY_QUERY = `
  SELECT
    e.title AS election_title,
    p.title AS position_title,
    c.status,
    c.department,
    c.manifesto,
    c.created_at,
    u.fullname AS candidate_name,
    u.email AS candidate_email,
    e.start_time,
    e.end_time
  FROM candidates AS c
  INNER JOIN elections AS e ON e.id = c.election_id
  INNER JOIN positions AS p ON p.id = c.position_id
  INNER JOIN users AS u ON u.id = c.user_id
  WHERE c.election_id = $1
    AND c.user_id = $2
`;

export const GET_OPEN_CANDIDATE_APPLICATION_POSITIONS_QUERY = `
  SELECT
    p.id,
    p.title,
    p.application_start_time,
    p.application_end_time
  FROM positions AS p
  INNER JOIN elections AS e ON e.id = p.election_id
  WHERE p.election_id = $1
    AND p.allow_applications = true
    AND CURRENT_TIMESTAMP >= p.application_start_time
    AND CURRENT_TIMESTAMP < p.application_end_time
    AND CURRENT_TIMESTAMP < e.start_time
  ORDER BY p.display_order ASC, p.title ASC
`;
