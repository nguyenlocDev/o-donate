export const checkoutQueries = {
  createDonation:
    "INSERT INTO donations (donor_id, recipient_id, amount, message, transaction_id, payment_method, expired_at) VALUES ($1, $2, $3, $4, $5, $6, NOW() + INTERVAL '10 minutes') RETURNING id, recipient_id, amount, created_at",
  updateStatusDonation:
    "UPDATE donations SET status = $1 WHERE transaction_id = $2 RETURNING *",
};
