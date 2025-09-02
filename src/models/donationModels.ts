import { donationQueries } from "../queries/donationQueries";
import queryService from "../service/query";
import { userModels } from "./userModels";

export const donationModels = {
  async findDonationByUserID(userId: Array<any>): Promise<any> {
    return await queryService.execQuery(
      donationQueries.findDonationByUserID,
      userId
    );
  },
  async followUsers(data: Array<any>): Promise<any> {
    const [followerId, followingId] = data;
    const resultFollow = await queryService.execQuery(
      donationQueries.followUsers,
      [followerId, followingId]
    );
    await queryService.execQuery(donationQueries.increaseFollowerCount, [
      followingId,
    ]);
    return resultFollow;
  },
  async unFollowUsers(data: Array<any>): Promise<any> {
    const [followerId, followingId] = data;
    const resultUnFollow = await queryService.execQuery(
      donationQueries.unFollowUsers,
      [followerId, followingId]
    );
    if (!resultUnFollow) {
      throw new Error("User is not following");
    }
    await queryService.execQuery(donationQueries.decreaseFollowerCount, [
      followingId,
    ]);
    return resultUnFollow;
  },
  async getFollowers(userIds: number[]): Promise<any[]> {
    const listFollowers = await queryService.execQueryList(
      donationQueries.getFollowers,
      userIds
    );
    const promises = listFollowers.map(async (follower: any) => {
      const followingUser = await userModels.findUserById(follower.followerId);
      if (followingUser) {
        const {
          id,
          email,
          username,
          avatarUrl,
          fullName,
          bio,
          role,
          socialLinks,
        } = followingUser;
        return {
          id,
          username,
          email,
          avatarUrl,
          fullName,
          bio,
          role,
          socialLinks,
        };
      }
      return null;
    });
    const users = await Promise.all(promises);
    return users.filter((u) => u !== null);
  },
  async getFollowing(userIds: number[]): Promise<any[]> {
    const listFollowing = await queryService.execQueryList(
      donationQueries.getFollowing,
      userIds
    );
    const promises = listFollowing.map(async (following: any) => {
      const followingUser = await userModels.findUserById(
        following.followingId
      );
      if (followingUser) {
        const {
          id,
          email,
          username,
          avatarUrl,
          fullName,
          bio,
          role,
          socialLinks,
        } = followingUser;
        return {
          id,
          username,
          email,
          avatarUrl,
          fullName,
          bio,
          role,
          socialLinks,
        };
      }
      return null;
    });
    const users = await Promise.all(promises);
    return users.filter((u) => u !== null);
  },
};
