import redis from "../configs/redisClient";

const MAX_ATTEMPTS = 5; // tối đa 5 lần
const WINDOW_SEC = 300; // reset sau 300s (5 phút)

export async function checkOtpAttempts(
  ip: string
): Promise<{ allowed: boolean; attempts: number }> {
  const key = `otp:attempts:${ip}`;

  // INCR sẽ +1 và trả về số mới
  const attempts = await redis.incr(key);

  if (attempts === 1) {
    // lần đầu thì đặt TTL
    await redis.expire(key, WINDOW_SEC);
  }

  if (attempts > MAX_ATTEMPTS) {
    return { allowed: false, attempts };
  }

  return { allowed: true, attempts };
}

export async function resetOtpAttempts(ip: string) {
  await redis.del(`otp:attempts:${ip}`);
}
