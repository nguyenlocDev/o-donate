export const genTransactionID = () => {
  const key = process.env.TRANSACTION_KEY || "TRANSACTION_KEY";
  return key + Date.now();
};
export default genTransactionID;
