export const CREATE_POSITION_QUERY = `
  INSERT INTO positions (election_id, title, description, display_order, mode)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, election_id, title, description, display_order, mode
`;

export const GET_ALL_POSITIONS_QUERY = `
  SELECT id, election_id, title, description, display_order, mode
  FROM positions
  WHERE election_id = $1
  ORDER BY display_order ASC, title ASC
`;
