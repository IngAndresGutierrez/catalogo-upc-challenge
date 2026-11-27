import { readCsvRows } from './csv-reader';

const BOM = String.fromCharCode(0xfeff);
const HEADER =
  'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';

describe('readCsvRows', () => {
  it('devuelve cada fila con su número de línea, texto crudo y campos', () => {
    const rows = readCsvRows(
      `${HEADER}\n1,Leche,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b\n`,
    );
    expect(rows).toEqual([
      {
        lineNumber: 2,
        rawLine:
          '1,Leche,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b',
        fields: [
          '1',
          'Leche',
          '778100434956',
          'LAC',
          'LAC-LEC',
          '2026-01-19T13:52:50Z',
          '2026-01-31T14:36:50Z',
          'a',
          'b',
        ],
      },
    ]);
  });

  it('no descarta filas con columnas de más (se resuelven en el plan)', () => {
    const rows = readCsvRows(
      `${HEADER}\n118,Cereal, Pack 2,930103105183,SNK,SNK-GAL,x,y,a,b`,
    );
    expect(rows[0].fields).toHaveLength(10);
  });

  it('respeta comillas y BOM', () => {
    const rows = readCsvRows(
      `${BOM}${HEADER}\n1,"Cereal, Pack 2",930103105183,SNK,SNK-GAL,x,y,a,b`,
    );
    expect(rows[0].fields[1]).toBe('Cereal, Pack 2');
  });

  it('falla con un encabezado inesperado', () => {
    expect(() => readCsvRows('Id,Nombre\n1,x')).toThrow(/encabezado/i);
  });
});
