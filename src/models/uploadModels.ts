import uploadQueries from "../queries/uploadQueries";
import queryService from "../service/query";

const uploadModels = {
  async updateAvatar(avatar: string, email: string): Promise<Object | any> {
    // Giả sử bạn có một hàm để thực hiện truy vấn SQL
    const result = await queryService.execQuery(uploadQueries.updateAvatar, [
      avatar,
      email,
    ]);
    return result;
  },
};

export default uploadModels;
