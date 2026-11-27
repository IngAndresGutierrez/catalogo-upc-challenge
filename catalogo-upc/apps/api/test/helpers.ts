import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';

export const SECRET = process.env.JWT_SECRET ?? '';

export const USERS = {
  admin: { username: 'admin@prueba.local', password: 'Admin123!' },
  manager: { username: 'manager@prueba.local', password: 'Manager123!' },
} as const;

export async function loginAs(
  app: INestApplication<App>,
  user: keyof typeof USERS,
): Promise<string> {
  const res = await request(app.getHttpServer())
    .get('/auth/login')
    .query(USERS[user])
    .set('X-Jwt-Secret', SECRET)
    .expect(200);
  return res.body.accessToken as string;
}

/** Headers de una lectura: secreto + Bearer (PDF §7). */
export const readHeaders = (token: string) => ({
  'X-Jwt-Secret': SECRET,
  Authorization: `Bearer ${token}`,
});
