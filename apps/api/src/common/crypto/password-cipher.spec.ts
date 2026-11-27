import { PasswordCipher } from './password-cipher';

const KEY = '6f1d2c3b4a5968778695a4b3c2d1e0f00f1e2d3c4b5a69788796a5b4c3d2e1f0';

describe('PasswordCipher (D-02, HU-01 CA-6)', () => {
  const cipher = new PasswordCipher(KEY);

  it('cifra y descifra la contraseña (soporte puede leerla)', () => {
    const encrypted = cipher.encrypt('Admin123!');
    expect(cipher.decrypt(encrypted)).toBe('Admin123!');
  });

  it('no guarda la contraseña en texto plano', () => {
    expect(cipher.encrypt('Admin123!')).not.toContain('Admin123!');
  });

  it('usa un IV aleatorio: el mismo texto produce cifrados distintos', () => {
    expect(cipher.encrypt('Admin123!')).not.toBe(cipher.encrypt('Admin123!'));
  });

  it('detecta un cifrado manipulado (GCM autentica)', () => {
    const [iv, tag, data] = cipher.encrypt('Admin123!').split(':');
    const tampered = [
      iv,
      tag,
      Buffer.from('x' + data, 'base64').toString('base64'),
    ].join(':');
    expect(() => cipher.decrypt(tampered)).toThrow();
  });

  it('matches compara sin exponer la contraseña', () => {
    const encrypted = cipher.encrypt('Manager123!');
    expect(cipher.matches('Manager123!', encrypted)).toBe(true);
    expect(cipher.matches('otra', encrypted)).toBe(false);
  });

  it('exige una clave de 32 bytes en hex', () => {
    expect(() => new PasswordCipher('corta')).toThrow(/32 bytes/);
  });
});
