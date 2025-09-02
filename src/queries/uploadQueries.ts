const uploadQueries = {
  //upload avattar
  updateAvatar: `UPDATE users SET avatar_url = $1 WHERE email = $2 RETURNING id, avatar_url`,
};

export default uploadQueries;
