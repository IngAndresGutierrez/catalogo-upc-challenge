import { toProductResponse } from './product.mapper';

describe('toProductResponse', () => {
  it('expone el UPC con 12 dígitos, las fechas ISO UTC y los códigos de catálogo', () => {
    expect(
      toProductResponse({
        id: 7,
        upcCode: 10433218194n,
        upcDescription: 'Agua Mineral 1.5L',
        subcategoryId: 3,
        dateAdded: new Date('2026-03-10T15:20:00.000Z'),
        updatedDate: new Date('2026-04-02T18:45:00.000Z'),
        addedBy: 'mrivera',
        modifiedBy: 'mrivera',
        subcategory: { code: 'BEB-AGU', category: { code: 'BEB' } },
      }),
    ).toEqual({
      id: 7,
      upcCode: '010433218194',
      upcDescription: 'Agua Mineral 1.5L',
      categoryCode: 'BEB',
      subcategoryCode: 'BEB-AGU',
      dateAdded: '2026-03-10T15:20:00Z',
      updatedDate: '2026-04-02T18:45:00Z',
      addedBy: 'mrivera',
      modifiedBy: 'mrivera',
    });
  });
});
