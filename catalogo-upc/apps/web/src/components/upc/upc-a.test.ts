import { encodeUpcA } from "./upc-a";

describe("encodeUpcA", () => {
  const modules = encodeUpcA("795106933306");

  it("produce los 95 módulos de un UPC-A", () => {
    expect(modules).toHaveLength(95);
  });

  it("tiene guardas inicial, central y final", () => {
    expect(modules.slice(0, 3)).toBe("101");
    expect(modules.slice(45, 50)).toBe("01010");
    expect(modules.slice(92)).toBe("101");
  });

  it("codifica el primer dígito (7) con el patrón L y el último (6) con el patrón R", () => {
    expect(modules.slice(3, 10)).toBe("0111011");
    expect(modules.slice(85, 92)).toBe("1010000");
  });

  it("rechaza códigos sin 12 dígitos", () => {
    expect(() => encodeUpcA("123")).toThrow("12 dígitos");
  });
});
