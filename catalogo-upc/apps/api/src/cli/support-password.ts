import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PasswordCipher } from '../common/crypto/password-cipher';
import { PrismaService } from '../prisma/prisma.service';

/**
 * `npm run support:password -- <usuario>`: soporte consulta la contraseña de un usuario
 * que la olvidó (requisito del PDF §7). Se descifra con PASSWORD_ENCRYPTION_KEY (D-02).
 */
async function main(): Promise<void> {
  const username = process.argv[2]?.trim().toLowerCase();
  if (!username) {
    console.error('Uso: npm run support:password -- <usuario>');
    process.exit(2);
  }
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  try {
    const user = await app
      .get(PrismaService)
      .user.findUnique({ where: { username } });
    if (!user) {
      console.error(`El usuario ${username} no existe`);
      process.exitCode = 1;
      return;
    }
    const password = app.get(PasswordCipher).decrypt(user.passwordEncrypted);
    console.log(`${user.username} (${user.role}): ${password}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
