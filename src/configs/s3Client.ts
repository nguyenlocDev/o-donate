import { S3Client } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
  region: process.env.S3_REGION, // bắt buộc nhưng có thể đặt bất kỳ
  endpoint: process.env.S3_ENDPOINT, // MinIO endpoint hoặc AWS endpoint
  forcePathStyle: true, // bắt buộc với MinIO (không dùng virtual-host style)
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || "admin", // user bạn tạo trong MinIO
    secretAccessKey: process.env.S3_SECRET_KEY || "admin", // mật khẩu của user
  },
});

export default s3Client;
