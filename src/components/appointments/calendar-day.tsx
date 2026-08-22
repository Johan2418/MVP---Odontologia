"use client";

import { useMemo } from "react";
import { getHoursRange, formatTime, isToday, fullDate } from "./calendar-utils";
import { cn } from "@/lib/utils";
import type { CalendarAppointment } from "./types";

interface Props {
  appointments: CalendarAppointment[];
  refDate: Date;
  onSelectAppointment: (apt: CalendarAppointment) => void;
  onSelectSlot: (date: Date, hour: number) => void;
}

const HOUR_HEIGHT = 80;
const START_HOUR = 7;
const END_HOUR = 20;

export function CalendarDay({ appointments, refDate, onSelectAppointment, onSelectSlot }: Props) {
  const hours = useMemo(() => getHoursRange(START_HOUR, END_HOUR), []);

  // Position appointments
  const positioned = useMemo(() => {
    return appointments.map((apt) => {
      const start = new Date(apt.startAt);
      const end = new Date(apt.endAt);
      const startMinutes = start.getHours() * 60 + start.getMinutes();
      const endMinutes = end.getHours() * 60 + end.getMinutes();
      const top = ((startMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
      const height = Math.max(((endMinutes - startMinutes) / 60) * HOUR_HEIGHT, 24);
      return { ...apt, top, height, color: apt.appointmentType?.color ?? apt.professional.color ?? "#0ea5e9" };
    });
  }, [appointments]);

  const handleSlotClick = (hour: number) => {
    onSelectSlot(refDate, hour);
  };

  return (
    <div className="flex flex-col bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className={cn(
        "px-4 py-3 border-b border-slate-200 sticky top-0 z-10 bg-white",
        isToday(refDate) && "bg-teal-50",
      )}>
        <h3 className={cn("text-lg font-bold", isToday(refDate) ? "text-teal-600" : "text-slate-900")}>
          {fullDate(refDate)}
        </h3>
        <p className="text-sm text-slate-500">{appointments.length} citas programadas</p>
      </div>

      {/* Body */}
      <div className="flex overflow-y-auto max-h-[calc(100vh-280px)]">
        {/* Time gutter */}
        <div className="w-20 shrink-0 border-r border-slate-200">
          {hours.map((h) => (
            <div
              key={h}
              style={{ height: HOUR_HEIGHT }}
              className="border-b border-slate-100 px-2 pt-0 text-xs font-medium text-slate-400 flex items-start justify-end"
            >
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
        </div>

        {/* Column */}
        <div className="flex-1 relative">
          {hours.map((h) => (
            <div
              key={h}
              style={{ height: HOUR_HEIGHT }}
              className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
              onClick={() => handleSlotClick(h)}
            />
          ))}

          {/* Appointments */}
          {positioned.map((apt) => (
            <div
              key={apt.id}
              onClick={(e) => { e.stopPropagation(); onSelectAppointment(apt); }}
              className={cn(
                "absolute left-2 right-2 rounded-lg px-3 py-2 cursor-pointer shadow-sm border-l-4 transition-shadow hover:shadow-md z-10",
                apt.status === "CANCELLED_BY_PATIENT" || apt.status === "CANCELLED_BY_CLINIC" || apt.status === "RESCHEDULED"
                  ? "opacity-50 line-through"
                  : "",
              )}
              style={{
                top: apt.top,
                height: apt.height,
                backgroundColor: `${apt.color}18`,
                borderLeftColor: apt.color,
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-sm" style={{ color: apt.color }}>
                    {formatTime(new Date(apt.startAt))} — {apt.patient.firstName} {apt.patient.lastName}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {apt.appointmentType?.name ?? "Consulta"}{apt.office ? ` • ${apt.office.name}` : ""}
                  </div>
                </div>
              </div>
              {apt.height > 56 && apt.reason && (
                <div className="text-xs text-slate-600 mt-1 truncate">{apt.reason}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
