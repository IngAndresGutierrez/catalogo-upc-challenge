import { SetMetadata } from '@nestjs/common';

export const SKIP_JWT_SECRET_KEY = 'auth:skipJwtSecret';

/** La ruta no exige el header X-Jwt-Secret (POST /load y /health, para facilitar la instalación). */
export const SkipJwtSecret = () => SetMetadata(SKIP_JWT_SECRET_KEY, true);
