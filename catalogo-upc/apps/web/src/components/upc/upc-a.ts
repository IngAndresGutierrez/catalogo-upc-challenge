/** Patrones L (lado izquierdo, paridad impar) de UPC-A; los R son su complemento. */
const L_PATTERNS = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];

const complement = (bits: string) => [...bits].map((b) => (b === "1" ? "0" : "1")).join("");

/** Devuelve los 95 módulos (1 = barra, 0 = espacio) de un código UPC-A de 12 dígitos. */
export function encodeUpcA(code: string): string {
  if (!/^\d{12}$/.test(code)) throw new Error("El UPC-A debe tener 12 dígitos");
  const digits = [...code].map(Number);
  const left = digits.slice(0, 6).map((d) => L_PATTERNS[d]).join("");
  const right = digits.slice(6).map((d) => complement(L_PATTERNS[d])).join("");
  return `101${left}01010${right}101`;
}
