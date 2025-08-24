export const hashPassword = async (password: string): Promise<string> => {
  const bcrypt = require("bcrypt");
  const saltRounds = 10;
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    return hash;
  } catch (error) {
    throw error;
  }
};
export const verifyPassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  const bcrypt = require("bcrypt");
  try {
    const result = await bcrypt.compare(password, hash);
    return result;
  } catch (error) {
    throw error;
  }
};
