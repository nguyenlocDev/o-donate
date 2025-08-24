// src/services/otpService.ts
import redis from "../configs/redisClient";

export async function storeOtp(email: string, otp: string, ttlSec = 180) {
  // set OTP cho userId với TTL = 180s (3 phút)
  try {
    await redis.set(`otp:${email}`, otp, { EX: ttlSec });
  } catch (error) {
    throw error;
  }
}

export async function verifyOtp(email: string, otpInput: string) {
  const key = `otp:${email}`;
  const savedOtp = await redis.get(key);

  if (!savedOtp) {
    return { ok: false, reason: "otp expired" };
  }

  if (savedOtp === otpInput) {
    return { ok: true };
  } else {
    return { ok: false, reason: "otp does not match" };
  }
}

export async function resetOtp(email: string) {
  const key = `otp:${email}`;
  await redis.del(key);
}
