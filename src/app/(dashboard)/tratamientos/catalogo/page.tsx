import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ProcedureCatalog } from "@/components/treatments/procedure-catalog";

export const metadata = {
  title: "Catálogo de Procedimientos — Clínica Dental",
};

export default function ProcedureCatalogPage() {
  return (
    <div>
      <PageHeader
        title="Catálogo de Procedimientos"
        description="Procedimientos disponibles con precios y duración estimada"
        actions={
          <Link href="/tratamientos" className="text-sm text-slate-600 hover:text-teal-600">← Volver a tratamientos</Link>
        }
      />
      <ProcedureCatalog />
    </div>
  );
}
