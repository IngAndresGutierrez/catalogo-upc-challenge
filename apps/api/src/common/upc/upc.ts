/** Un UPC-A válido para el catálogo: exactamente 12 dígitos (D-04). */
export const UPC_PATTERN = /^\d{12}$/;
export const UPC_LENGTH = 12;

export function isUpcFormat(value: string): boolean {
  return UPC_PATTERN.test(value);
}

/**
 * Dígito verificador UPC-A: 3 × (suma de posiciones impares) + (suma de pares),
 * el dígito 12 completa la suma al siguiente múltiplo de 10.
 * Solo se usa en la carga para validar correcciones; el CRUD exige 12 dígitos (PDF).
 */
export function hasValidUpcCheckDigit(value: string): boolean {
  if (!isUpcFormat(value)) return false;
  const digits = [...value].map(Number);
  const odd = digits.slice(0, 11).filter((_, i) => i % 2 === 0);
  const even = digits.slice(0, 11).filter((_, i) => i % 2 === 1);
  const sum =
    3 * odd.reduce((a, b) => a + b, 0) + even.reduce((a, b) => a + b, 0);
  return (10 - (sum % 10)) % 10 === digits[11];
}

export function toUpcBigInt(value: string): bigint {
  if (!isUpcFormat(value)) {
    throw new Error(`UpcCode inválido "${value}": debe tener 12 dígitos`);
  }
  return BigInt(value);
}

export function formatUpc(value: bigint): string {
  return value.toString().padStart(UPC_LENGTH, '0');
}
