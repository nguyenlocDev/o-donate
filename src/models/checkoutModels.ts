import { checkoutQueries } from "../queries/checkoutQueries";
import queryService from "../service/query";

export const checkoutModels = {
  async createCheckout(data: Array<any>): Promise<any> {
    return await queryService.execQuery(checkoutQueries.createDonation, data);
  },
  async updateStatusDonation(data: Array<any>): Promise<any> {
    return await queryService.execQuery(
      checkoutQueries.updateStatusDonation,
      data
    );
  },
};
