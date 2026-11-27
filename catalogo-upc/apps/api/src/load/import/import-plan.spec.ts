import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readCsvRows, RawCsvRow } from './csv-reader';
import { buildImportPlan } from './import-plan';

const ISO_A = '2026-03-10T15:20:00Z';
const ISO_B = '2026-04-02T18:45:00Z';

let line = 1;
function row(fields: string[]): RawCsvRow {
  line += 1;
  return { lineNumber: line, rawLine: fields.join(','), fields };
}
function product(
  upc: string,
  cat = 'BEB',
  sub = 'BEB-JUG',
  overrides: Partial<Record<'desc' | 'added' | 'updated' | 'by', string>> = {},
) {
  return row([
    '1',
    overrides.desc ?? 'Jugo',
    upc,
    cat,
    sub,
    overrides.added ?? ISO_A,
    overrides.updated ?? ISO_B,
    overrides.by ?? 'jlopez',
    'jlopez',
  ]);
}
const statusOf = (plan: ReturnType<typeof buildImportPlan>, i = 0) =>
  plan.rows[i];

describe('buildImportPlan (D-01)', () => {
  beforeEach(() => (line = 1));

  it('fila válida → LOADED y producto planificado', () => {
    const plan = buildImportPlan([product('731135748917')]);
    expect(statusOf(plan)).toMatchObject({ status: 'LOADED', reasons: [] });
    expect(plan.products[0]).toMatchObject({
      upcCode: 731135748917n,
      categoryCode: 'BEB',
      subcategoryCode: 'BEB-JUG',
      dateAdded: new Date(ISO_A),
    });
  });

  it('recorta espacios del UPC → NORMALIZED', () => {
    const plan = buildImportPlan([product(' 863794026546 ', 'PAN', 'PAN-MOL')]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0].upcCode).toBe(863794026546n);
  });

  it('códigos en minúsculas → mayúsculas, NORMALIZED', () => {
    const plan = buildImportPlan([product('235116155942', 'lac', 'lac-yog')]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0]).toMatchObject({
      categoryCode: 'LAC',
      subcategoryCode: 'LAC-YOG',
    });
  });

  it('letra O en el UPC se corrige solo si el dígito verificador es válido', () => {
    const ok = buildImportPlan([product('32871O122691', 'LIM', 'LIM-DET')]);
    expect(statusOf(ok).status).toBe('NORMALIZED');
    expect(ok.products[0].upcCode).toBe(328710122691n);

    const bad = buildImportPlan([product('32871O122692', 'LIM', 'LIM-DET')]);
    expect(statusOf(bad).status).toBe('REJECTED');
  });

  it('UPC de 11 dígitos se completa con 0 si el dígito verificador es válido', () => {
    const plan = buildImportPlan([product('10433218194', 'BEB', 'BEB-AGU')]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0].upcCode).toBe(10433218194n);
  });

  it('UPC en notación científica → REJECTED', () => {
    const plan = buildImportPlan([product('4.24E+11', 'LAC', 'LAC-QUE')]);
    expect(statusOf(plan)).toMatchObject({ status: 'REJECTED' });
    expect(statusOf(plan).reasons.join()).toMatch(/notación científica/);
    expect(plan.products).toHaveLength(0);
  });

  it('fecha dd/MM/yyyy HH:mm se interpreta en UTC → NORMALIZED', () => {
    const plan = buildImportPlan([
      product('489638346573', 'PAN', 'PAN-DUL', { added: '15/03/2026 10:00' }),
    ]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0].dateAdded.toISOString()).toBe(
      '2026-03-15T10:00:00.000Z',
    );
  });

  it('fecha irreconocible → REJECTED', () => {
    const plan = buildImportPlan([
      product('489638346573', 'PAN', 'PAN-DUL', { added: 'ayer' }),
    ]);
    expect(statusOf(plan).status).toBe('REJECTED');
  });

  it('SubCategoryCode vacío → REJECTED (obligatorio)', () => {
    const plan = buildImportPlan([product('814893252886', 'SNK', '')]);
    expect(statusOf(plan)).toMatchObject({ status: 'REJECTED' });
    expect(statusOf(plan).reasons.join()).toMatch(/SubCategoryCode/);
  });

  it('CategoryCode vacío se infiere de la subcategoría → NORMALIZED', () => {
    const plan = buildImportPlan([
      product('451462704829', '', 'LIM-PAP'),
      product('795106933306', 'LIM', 'LIM-PAP'),
    ]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0].categoryCode).toBe('LIM');
  });

  it('CategoryCode vacío y subcategoría desconocida → REJECTED', () => {
    const plan = buildImportPlan([product('451462704829', '', 'LIM-PAP')]);
    expect(statusOf(plan).status).toBe('REJECTED');
  });

  it('subcategoría que no pertenece a la categoría → REJECTED (regla 3)', () => {
    const plan = buildImportPlan([
      product('778100434956', 'LAC', 'LAC-LEC'),
      product('166978480180', 'BEB', 'LAC-LEC'),
    ]);
    expect(plan.rows[1].status).toBe('REJECTED');
    expect(plan.rows[1].reasons.join()).toMatch(/no pertenece/);
    expect(plan.subcategories).toEqual([
      { code: 'LAC-LEC', categoryCode: 'LAC' },
    ]);
  });

  it('UPC repetido: gana el UpdatedDate más reciente', () => {
    const plan = buildImportPlan([
      product('731135748917', 'BEB', 'BEB-JUG', {
        updated: '2026-02-10T20:23:29Z',
        desc: 'Viejo',
      }),
      product('731135748917', 'BEB', 'BEB-JUG', {
        updated: ISO_B,
        desc: 'Nuevo',
      }),
    ]);
    expect(plan.rows.map((r) => r.status)).toEqual(['REJECTED', 'LOADED']);
    expect(plan.rows[0].reasons.join()).toMatch(/línea 3/);
    expect(plan.products).toHaveLength(1);
    expect(plan.products[0].upcDescription).toBe('Nuevo');
  });

  it('fila duplicada exacta → REJECTED como duplicado exacto', () => {
    const plan = buildImportPlan([
      product('778100434956', 'LAC', 'LAC-LEC'),
      product('778100434956', 'LAC', 'LAC-LEC'),
    ]);
    expect(plan.rows[1].status).toBe('REJECTED');
    expect(plan.rows[1].reasons.join()).toMatch(/duplicad[ao] exact/);
  });

  it('fila con 10 columnas por coma sin comillas → une la descripción, NORMALIZED', () => {
    const plan = buildImportPlan([
      row([
        '118',
        'Cereal Maíz Azucarado 500g',
        ' Pack 2',
        '930103105183',
        'SNK',
        'SNK-GAL',
        ISO_A,
        ISO_B,
        'jlopez',
        'jlopez',
      ]),
    ]);
    expect(statusOf(plan).status).toBe('NORMALIZED');
    expect(plan.products[0].upcDescription).toBe(
      'Cereal Maíz Azucarado 500g, Pack 2',
    );
  });

  it('UpcDescription vacía se carga con advertencia (no es obligatoria)', () => {
    const plan = buildImportPlan([
      product('276483503059', 'SNK', 'SNK-NUE', { desc: '' }),
    ]);
    expect(statusOf(plan).status).toBe('LOADED');
    expect(statusOf(plan).reasons.join()).toMatch(/Advertencia/);
    expect(plan.products[0].upcDescription).toBeNull();
  });

  describe('con data/productos.csv real (HU-01 CA-3)', () => {
    const csv = readFileSync(
      path.resolve(__dirname, '../../../../../../data/productos.csv'),
      'utf8',
    );
    const plan = buildImportPlan(readCsvRows(csv));
    const count = (s: string) => plan.rows.filter((r) => r.status === s).length;

    it('todas las 120 filas quedan en el plan con un estado', () => {
      expect(plan.rows).toHaveLength(120);
    });

    it('108 LOADED, 6 NORMALIZED, 6 REJECTED', () => {
      expect({
        loaded: count('LOADED'),
        normalized: count('NORMALIZED'),
        rejected: count('REJECTED'),
      }).toEqual({
        loaded: 108,
        normalized: 6,
        rejected: 6,
      });
    });

    it('rechaza exactamente las líneas esperadas', () => {
      const rejected = plan.rows
        .filter((r) => r.status === 'REJECTED')
        .map((r) => r.lineNumber);
      expect(rejected).toEqual([10, 17, 32, 39, 81, 91]);
    });

    it('5 categorías, 17 subcategorías, 114 productos con UPC únicos', () => {
      expect(plan.categories).toEqual(['BEB', 'LAC', 'LIM', 'PAN', 'SNK']);
      expect(plan.subcategories).toHaveLength(17);
      expect(plan.products).toHaveLength(114);
      expect(new Set(plan.products.map((p) => p.upcCode)).size).toBe(114);
    });
  });
});
