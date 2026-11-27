import {
  formatUpc,
  hasValidUpcCheckDigit,
  isUpcFormat,
  toUpcBigInt,
} from './upc';

describe('UpcCode', () => {
  describe('isUpcFormat', () => {
    it.each(['795106933306', '010433218194', '000000000000'])(
      'acepta 12 dígitos: %s',
      (value) => expect(isUpcFormat(value)).toBe(true),
    );

    it.each([
      '10433218194', // 11 dígitos
      '4.24E+11', // notación científica
      '32871O122691', // letra O
      ' 863794026546 ', // espacios
      '',
      '1234567890123', // 13 dígitos
    ])('rechaza %p', (value) => expect(isUpcFormat(value)).toBe(false));
  });

  describe('hasValidUpcCheckDigit (UPC-A)', () => {
    it('valida un UPC real del CSV', () => {
      expect(hasValidUpcCheckDigit('795106933306')).toBe(true);
    });

    it('detecta un dígito verificador incorrecto', () => {
      expect(hasValidUpcCheckDigit('795106933307')).toBe(false);
    });

    it('devuelve false si no tiene formato UPC', () => {
      expect(hasValidUpcCheckDigit('4.24E+11')).toBe(false);
    });
  });

  describe('conversión numérica (D-04)', () => {
    it('convierte a BigInt para guardarlo como numérico', () => {
      expect(toUpcBigInt('010433218194')).toBe(10433218194n);
    });

    it('formatea con ceros a la izquierda para no perderlos', () => {
      expect(formatUpc(10433218194n)).toBe('010433218194');
    });

    it('es reversible', () => {
      expect(formatUpc(toUpcBigInt('000000000001'))).toBe('000000000001');
    });

    it('rechaza convertir un valor sin formato UPC', () => {
      expect(() => toUpcBigInt('4.24E+11')).toThrow(/12 dígitos/);
    });
  });
});
