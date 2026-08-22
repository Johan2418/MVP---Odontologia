"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CalendarWeek } from "./calendar-week";
import { CalendarDay } from "./calendar-day";
import { AppointmentDetail } from "./appointment-detail";
import { getWeekDays, toDateKey } from "./calendar-utils";
import { cn } from "@/lib/utils";
import type { CalendarAppointment, CalendarProfessional } from "./types";

interface Props {
  initialAppointments: CalendarAppointment[];
  professionals: CalendarProfessional[];
  initialDate: string;
}

type ViewMode = "week" | "day";

export function AgendaClient({ initialAppointments, professionals, initialDate }: Props) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [refDate, setRefDate] = useState(new Date(initialDate));
  const [selectedAppointment, setSelectedAppointment] = useState<CalendarAppointment | null>(null);
  const [professionalFilter, setProfessionalFilter] = useState<string>("all");
  const [, setRefreshKey] = useState(0);

  // Filter appointments by professional
  const filteredAppointments = useMemo(() => {
    if (professionalFilter === "all") return initialAppointments;
    return initialAppointments.filter((a) => a.professional.id === professionalFilter);
  }, [initialAppointments, professionalFilter]);

  // Navigation
  const goToday = () => setRefDate(new Date());
  const goPrev = () => {
    const d = new Date(refDate);
    d.setDate(d.getDate() + (viewMode === "week" ? -7 : -1));
    setRefDate(d);
  };
  const goNext = () => {
    const d = new Date(refDate);
    d.setDate(d.getDate() + (viewMode === "week" ? 7 : 1));
    setRefDate(d);
  };

  // Slot click → create appointment
  const handleSelectSlot = useCallback((date: Date, hour: number) => {
    const dateStr = toDateKey(date);
    router.push(`/agenda/nueva?date=${dateStr}&hour=${hour}`);
  }, [router]);

  // Appointment click → detail
  const handleSelectAppointment = useCallback((apt: CalendarAppointment) => {
    setSelectedAppointment(apt);
  }, []);

  // After status change, refresh
  const handleUpdate = useCallback(() => {
    setSelectedAppointment(null);
    setRefreshKey((k) => k + 1);
    router.refresh();
  }, [router]);

  // Week header text
  const weekDays = useMemo(() => getWeekDays(refDate), [refDate]);
  const headerText = viewMode === "week"
    ? `${weekDays[0].toLocaleDateString("es-ES", { day: "numeric", month: "short" })} — ${weekDays[6].toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`
    : refDate.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Navigation */}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={goPrev}>←</Button>
          <Button variant="secondary" size="sm" onClick={goToday}>Hoy</Button>
          <Button variant="ghost" size="sm" onClick={goNext}>→</Button>
        </div>

        <h2 className="text-sm font-semibold text-slate-700">{headerText}</h2>

        <div className="ml-auto flex items-center gap-2">
          {/* Professional filter */}
          <select
            value={professionalFilter}
            onChange={(e) => setProfessionalFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="all">Todos los profesionales</option>
            {professionals.map((p) => (
              <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
            ))}
          </select>

          {/* View toggle */}
          <div className="flex rounded-lg border border-slate-300 overflow-hidden">
            <button
              onClick={() => setViewMode("week")}
              className={cn(
                "px-3 py-1.5 text-sm font-medium transition-colors",
                viewMode === "week" ? "bg-teal-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50",
              )}
            >
              Semana
            </button>
            <button
              onClick={() => setViewMode("day")}
              className={cn(
                "px-3 py-1.5 text-sm font-medium transition-colors",
                viewMode === "day" ? "bg-teal-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50",
              )}
            >
              Día
            </button>
          </div>

          {/* New appointment */}
          <Button size="sm" onClick={() => router.push("/agenda/nueva")}>
            + Nueva cita
          </Button>
        </div>
      </div>

      {/* Calendar */}
      {viewMode === "week" ? (
        <CalendarWeek
          appointments={filteredAppointments}
          refDate={refDate}
          onSelectAppointment={handleSelectAppointment}
          onSelectSlot={handleSelectSlot}
        />
      ) : (
        <CalendarDay
          appointments={filteredAppointments}
          refDate={refDate}
          onSelectAppointment={handleSelectAppointment}
          onSelectSlot={handleSelectSlot}
        />
      )}

      {/* Detail panel */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <AppointmentDetail
              appointment={selectedAppointment as CalendarAppointment}
              onClose={() => setSelectedAppointment(null)}
              onUpdate={handleUpdate}
            />
          </div>
        </div>
      )}
    </div>
  );
}
