import { createClient } from "redis";

const clientRedis = createClient({
  username: process.env.REDIS_USERNAME,
  password: process.env.REDIS_PASSWORD,
  socket: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

export async function initRedis() {
  if (!clientRedis.isOpen) {
    await clientRedis.connect();
  }
  return clientRedis;
}

export default clientRedis;
