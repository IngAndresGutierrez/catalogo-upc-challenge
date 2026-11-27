import "@testing-library/jest-dom";

// Radix (Select, AlertDialog) usa APIs de puntero y scroll que jsdom no implementa.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
