import { cn } from "@/lib/utils";
import { encodeUpcA } from "./upc-a";

const GUARD_MODULES = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);

interface UpcBarcodeProps extends React.ComponentProps<"svg"> {
  code: string;
}

/**
 * Código de barras UPC-A real (SVG) generado a partir del código. Las barras de guarda
 * se alargan como en una etiqueta impresa.
 */
export function UpcBarcode({ code, className, ...props }: UpcBarcodeProps) {
  const modules = encodeUpcA(code);
  return (
    <svg
      viewBox="0 0 95 60"
      preserveAspectRatio="none"
      role="img"
      aria-label={`Código de barras UPC ${code}`}
      className={cn("block", className)}
      {...props}
    >
      {[...modules].map((bit, i) =>
        bit === "1" ? (
          <rect
            key={i}
            x={i}
            y={0}
            width={1}
            height={GUARD_MODULES.has(i) ? 60 : 52}
            fill="currentColor"
          />
        ) : null,
      )}
    </svg>
  );
}
