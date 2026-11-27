import { UserRole } from '../generated/prisma/enums';

/** Usuarios que la carga inicial deja listos para iniciar sesión (PDF §7, HU-01 CA-6). */
export const SEED_USERS: ReadonlyArray<{
  username: string;
  password: string;
  role: UserRole;
}> = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: 'admin' },
  {
    username: 'manager@prueba.local',
    password: 'Manager123!',
    role: 'manager',
  },
];
