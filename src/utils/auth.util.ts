import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/environment";

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const comparePassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateToken = (user: any): string => {
  const payload = {
    id: user.id,
    email: user.email,
    username: user.username,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: "24h",
  });
};

export const generateRefreshToken = (userId: number): string => {
  const payload = {
    userId,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

export const verifyRefreshToken = (token: string): { userId: number } => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;
    if (!decoded.userId) {
      throw new Error("Invalid refresh token");
    }
    return { userId: decoded.userId };
  } catch (error) {
    throw new Error("Invalid or expired refresh token");
  }
};

export const generateResetToken = (): string => {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15) +
    Date.now().toString(36)
  );
};

export const generateResetTokenExpiry = (): Date => {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + 1); // Token expires in 1 hour
  return expiry;
};

export const generateRandomId = (): number => {
  const ts = Math.floor(Date.now() / 1000).toString();

  const last5 = ts.slice(-5);

  const rand4 = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");

  // Concatenar y convertir a número
  return Number(last5 + rand4);
};
