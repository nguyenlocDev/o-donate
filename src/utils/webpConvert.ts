import sharp from "sharp";
import { FileLike } from "../interfaces/uploadInterface";

/**
 * Convert file (buffer) sang WebP
 * @param file - object có buffer, originalname, mimetype
 * @param quality - chất lượng (0-100), mặc định 80
 * @returns FileLike object (buffer WebP, tên mới, mimetype webp)
 */
export async function convertFileToWebp(
  file: FileLike,
  quality: number = 80
): Promise<FileLike> {
  const webpBuffer = await sharp(file.buffer).webp({ quality }).toBuffer();
  const newFile: FileLike = {
    buffer: webpBuffer,
    originalname: file.originalname.replace(/\.[^.]+$/, ".webp"),
    mimetype: "image/webp",
  };
  return newFile;
}
