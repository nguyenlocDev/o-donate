export const donationQueries = {
  findDonationByUserID: `SELECT donation_enabled FROM donation_profiles WHERE user_id = $1`,
  followUsers: `INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) RETURNING *`,
  unFollowUsers: `DELETE FROM follows WHERE follower_id = $1 AND following_id = $2 RETURNING *`,
  increaseFollowerCount: `UPDATE donation_profiles SET follower_count = follower_count + 1 WHERE user_id = $1`,
  decreaseFollowerCount: `UPDATE donation_profiles SET follower_count = follower_count - 1 WHERE user_id = $1`,
  getFollowers: `SELECT follower_id FROM follows WHERE following_id = $1`,
  getFollowing: `SELECT following_id FROM follows WHERE follower_id = $1`,
};
