import { userQueries } from "../queries/userQueries";
import queryService from "../service/query";

export const userModels = {
  async registerUser(userData: any): Promise<any> {
    return await queryService.execQuery(userQueries.createUser, userData);
  },
  async findUserByEmail(email: string): Promise<any> {
    return await queryService.execQuery(userQueries.findUserByEmail, [email]);
  },
  async changePassword(data: [string, string]): Promise<any> {
    return await queryService.execQuery(userQueries.changePassword, data);
  },
};
