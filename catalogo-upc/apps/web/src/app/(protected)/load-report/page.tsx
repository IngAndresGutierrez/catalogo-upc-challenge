import type { Metadata } from "next";
import { LoadReportScreen } from "@/features/load-report/components/load-report-screen";

export const metadata: Metadata = { title: "Carga inicial" };

export default function LoadReportPage() {
  return <LoadReportScreen />;
}
