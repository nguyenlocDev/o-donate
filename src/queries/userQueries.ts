export const userQueries = {
  createUser:
    "INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING *",
  findUserByEmail: "SELECT * FROM users WHERE email = $1",
  changePassword:
    "UPDATE users SET password_hash = $2 WHERE email = $1 RETURNING *",
};
