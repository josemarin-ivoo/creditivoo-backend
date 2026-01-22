import { Request, Response, NextFunction } from "express";

const VALID_PUBLIC_API_TOKEN = "9ef61daf-536f-4683-b99d-1a56a2990dd2";

export const validatePublicApiToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const publicApiKey = req.headers["x-public-api-key"] as string;
  console.log(publicApiKey);
  if (!publicApiKey) {
    return res.status(401).json({
      error: "Missing X-Public-Api-Key header",
      message: "X-Public-Api-Key header is required",
    });
  }

  if (publicApiKey !== VALID_PUBLIC_API_TOKEN) {
    return res.status(403).json({
      error: "Invalid X-Public-Api-Key",
      message: "The provided X-Public-Api-Key is not valid",
    });
  }

  next();
};
