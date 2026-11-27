/** Variables públicas del Front. Next las incrusta en el bundle al compilar (por eso el acceso literal). */
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000",
  /** El PDF exige que el Front envíe el secreto en X-Jwt-Secret (T-03, D-08). */
  jwtSecret: process.env.NEXT_PUBLIC_JWT_SECRET ?? "",
};
