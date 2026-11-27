import { isIsoUtc, toIsoUtc } from './iso-utc';

describe('ISO 8601 UTC (PDF §4)', () => {
  it('formatea sin milisegundos y con Z', () => {
    expect(toIsoUtc(new Date('2026-01-15T14:30:00.123Z'))).toBe(
      '2026-01-15T14:30:00Z',
    );
  });

  it.each(['2026-01-15T14:30:00Z', '2024-02-29T00:00:00Z'])(
    'acepta %s',
    (value) => {
      expect(isIsoUtc(value)).toBe(true);
    },
  );

  it.each([
    '2026-01-15T14:30:00.000Z', // milisegundos
    '2026-01-15T14:30:00-06:00', // otra zona
    '2026-01-15 14:30:00',
    '15/03/2026 10:00',
    '2026-02-30T10:00:00Z', // fecha imposible
    '2025-02-29T00:00:00Z', // no bisiesto
    '',
  ])('rechaza %p', (value) => {
    expect(isIsoUtc(value)).toBe(false);
  });
});
