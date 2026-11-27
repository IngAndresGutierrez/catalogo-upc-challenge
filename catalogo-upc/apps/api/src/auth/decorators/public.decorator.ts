import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'auth:isPublic';

/** La ruta no exige token (login, carga inicial, health). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
