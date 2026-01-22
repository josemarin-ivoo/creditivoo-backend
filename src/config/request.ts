import crypto from "crypto";

export const generateRequestId = () => {
  return crypto.randomUUID();
};
