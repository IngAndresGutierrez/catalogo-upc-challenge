import path from "node:path";
import { config } from "dotenv";

config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

export const env = {
  webUrl: `http://localhost:${process.env.WEB_PORT ?? 3001}`,
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000",
  jwtSecret: process.env.NEXT_PUBLIC_JWT_SECRET ?? "",
};

export const USERS = {
  admin: { username: "admin@prueba.local", password: "Admin123!", role: "admin" },
  manager: { username: "manager@prueba.local", password: "Manager123!", role: "manager" },
} as const;

export type UserKey = keyof typeof USERS;

export const authFile = (user: UserKey) => path.resolve(__dirname, `../.auth/${user}.json`);

export const SESSION_STORAGE_KEY = "catalogo-upc.accessToken";
