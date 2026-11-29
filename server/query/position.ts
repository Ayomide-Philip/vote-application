export const CREATE_POSITION_QUERY = `
  INSERT INTO positions (election_id, title, description, display_order)
    VALUES ($1, $2, $3, $4)
`;
