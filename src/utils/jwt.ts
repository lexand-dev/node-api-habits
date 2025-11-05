import { jwtVerify, SignJWT } from "jose";
import { createSecretKey } from "crypto";
import { env } from "../../env.ts";

// object converted to string based of some algorithm and could reverse the process
export interface JwtPayload {
  id: string;
  email: string;
  username: string;
  [key: string]: unknown;
}

export const generateToken = (payload: JwtPayload) => {
  const secretKey = createSecretKey(env.JWT_SECRET, "utf-8");

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(secretKey);
};

export const verifyToken = async (token: string): Promise<JwtPayload> => {
  const secretKey = createSecretKey(env.JWT_SECRET, "utf-8");
  const { payload } = await jwtVerify(token, secretKey);

  return payload as JwtPayload;
};
