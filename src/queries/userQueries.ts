export const userQueries = {
  createUser:
    "INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING *",
  findUserByEmail: "SELECT * FROM users WHERE email = $1",
  changePassword:
    "UPDATE users SET password_hash = $2 WHERE email = $1 RETURNING *",
  updateProfile: `UPDATE users SET 
      full_name = COALESCE($2, full_name),
      phone = COALESCE($3, phone),
      bio = COALESCE($4, bio),
      date_of_birth = COALESCE($5, date_of_birth),
      gender = COALESCE($6, gender),
      social_links = COALESCE($7, social_links)
    WHERE email = $1 RETURNING *`,
  createDonationProfile: `INSERT INTO donation_profiles (user_id, display_name, donation_url)
    VALUES ($1, $2, $3) RETURNING *`,
  donationRegister: `SELECT * FROM donation_profiles WHERE user_id = $1`,
  findUserByID: `SELECT * FROM users WHERE id = $1`,
};
