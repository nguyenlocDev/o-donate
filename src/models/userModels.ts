import { userQueries } from "../queries/userQueries";
import queryService from "../service/query";

export const userModels = {
  async registerUser(userData: any): Promise<any> {
    return await queryService.execQuery(userQueries.createUser, userData);
  },
  async findUserById(userId: string): Promise<any> {
    return await queryService.execQuery(userQueries.findUserByID, [userId]);
  },
  async findUserByEmail(email: string): Promise<any> {
    return await queryService.execQuery(userQueries.findUserByEmail, [email]);
  },
  async changePassword(data: [string, string]): Promise<any> {
    return await queryService.execQuery(userQueries.changePassword, data);
  },
  async updateProfile(userData: Array<any>): Promise<any> {
    return await queryService.execQuery(userQueries.updateProfile, userData);
  },
  async donationRegister(data: [string, string, string]): Promise<any> {
    return await queryService.execQuery(
      userQueries.createDonationProfile,
      data
    );
  },
};
