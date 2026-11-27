import { formatDateTime, nowIsoUtc } from "./dates";

describe("fechas", () => {
  it("nowIsoUtc devuelve UTC ISO 8601 sin milisegundos (formato de la API)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-11-27T10:15:30.456Z"));
    expect(nowIsoUtc()).toBe("2026-11-27T10:15:30Z");
    jest.useRealTimers();
  });

  it("formatDateTime muestra la fecha en UTC, legible y sin depender de la zona del navegador", () => {
    expect(formatDateTime("2026-01-15T14:30:00Z")).toBe("15 ene 2026, 14:30 UTC");
    expect(formatDateTime("2026-04-20T00:34:26Z")).toBe("20 abr 2026, 00:34 UTC");
  });
});
