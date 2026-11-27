import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const KEY_HEX = /^[0-9a-f]{64}$/i;

/**
 * Cifrado reversible de contraseñas (D-02): el PDF exige que soporte pueda leerlas.
 * Formato persistido: `iv:authTag:ciphertext` en base64. En producción se usaría
 * un hash (argon2id) y un flujo de reseteo.
 */
export class PasswordCipher {
  private readonly key: Buffer;

  constructor(keyHex: string) {
    if (!KEY_HEX.test(keyHex)) {
      throw new Error(
        'PASSWORD_ENCRYPTION_KEY debe ser de 32 bytes en hex (64 caracteres)',
      );
    }
    this.key = Buffer.from(keyHex, 'hex');
  }

  encrypt(plain: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), data]
      .map((b) => b.toString('base64'))
      .join(':');
  }

  decrypt(encrypted: string): string {
    const [iv, tag, data] = encrypted
      .split(':')
      .map((p) => Buffer.from(p, 'base64'));
    if (!iv || !tag || !data)
      throw new Error('Formato de contraseña cifrada inválido');
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      'utf8',
    );
  }

  matches(plain: string, encrypted: string): boolean {
    const expected = Buffer.from(this.decrypt(encrypted), 'utf8');
    const actual = Buffer.from(plain, 'utf8');
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }
}
