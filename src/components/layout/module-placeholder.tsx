import { Hammer } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";

export function ModulePlaceholder({
  title,
  description,
  planned,
}: {
  title: string;
  description: string;
  planned: string[];
}) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
        <div className="text-slate-300">
          <Hammer className="h-12 w-12" aria-hidden="true" />
        </div>
        <p className="text-base font-semibold text-slate-700">Módulo en desarrollo</p>
        <p className="max-w-lg text-sm text-slate-500">
          Este módulo forma parte del plan de implementación por fases y está en construcción.
          La siguiente funcionalidad está planificada:
        </p>
        <ul className="mt-2 grid max-w-xl grid-cols-1 gap-1.5 text-left text-sm text-slate-600 sm:grid-cols-2">
          {planned.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
