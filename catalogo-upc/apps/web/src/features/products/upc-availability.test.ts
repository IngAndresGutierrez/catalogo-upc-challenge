import { findUpcOwner } from "./upc-availability";

const products = [
  { id: 1, upcCode: "795106933306" },
  { id: 2, upcCode: "010433218194" },
];

describe("findUpcOwner (HU-02 CA-5)", () => {
  it("encuentra el producto que ya usa el UPC", () => {
    expect(findUpcOwner(products, "010433218194")).toEqual(products[1]);
  });

  it("ignora el producto que se está editando", () => {
    expect(findUpcOwner(products, "795106933306", 1)).toBeUndefined();
  });

  it("no encuentra un UPC libre", () => {
    expect(findUpcOwner(products, "900000000001")).toBeUndefined();
  });
});
