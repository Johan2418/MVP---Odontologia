"use client";

import { useMemo } from "react";
import { getWeekDays, getHoursRange, toDateKey, formatTime, dayName, shortDate, isToday } from "./calendar-utils";
import { cn } from "@/lib/utils";
import type { CalendarAppointment } from "./types";

interface Props {
  appointments: CalendarAppointment[];
  refDate: Date;
  onSelectAppointment: (apt: CalendarAppointment) => void;
  onSelectSlot: (date: Date, hour: number) => void;
}

const HOUR_HEIGHT = 64; // px per hour
const START_HOUR = 7;
const END_HOUR = 20;

export function CalendarWeek({ appointments, refDate, onSelectAppointment, onSelectSlot }: Props) {
  const weekDays = useMemo(() => getWeekDays(refDate), [refDate]);
  const hours = useMemo(() => getHoursRange(START_HOUR, END_HOUR), []);

  // Group appointments by date
  const appointmentsByDate = useMemo(() => {
    const map: Record<string, CalendarAppointment[]> = {};
    for (const apt of appointments) {
      const key = toDateKey(new Date(apt.startAt));
      if (!map[key]) map[key] = [];
      map[key].push(apt);
    }
    return map;
  }, [appointments]);

  const handleSlotClick = (date: Date, hour: number) => {
    onSelectSlot(date, hour);
  };

  return (
    <div className="flex flex-col bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
      {/* Header row */}
      <div className="flex border-b border-slate-200 sticky top-0 z-10 bg-white">
        {/* Time gutter */}
        <div className="w-16 shrink-0 border-r border-slate-200" />
        {/* Day columns */}
        {weekDays.map((day) => (
          <div
            key={toDateKey(day)}
            className={cn(
              "flex-1 border-r border-slate-100 px-2 py-3 text-center",
              isToday(day) && "bg-teal-50",
            )}
          >
            <div className="text-xs font-medium text-slate-500 uppercase">{dayName(day)}</div>
            <div
              className={cn(
                "text-lg font-bold",
                isToday(day) ? "text-teal-600" : "text-slate-900",
              )}
            >
              {day.getDate()}
            </div>
            <div className="text-[10px] text-slate-400">{shortDate(day)}</div>
          </div>
        ))}
      </div>

      {/* Body grid */}
      <div className="flex overflow-y-auto max-h-[calc(100vh-280px)]">
        {/* Time gutter */}
        <div className="w-16 shrink-0 border-r border-slate-200">
          {hours.map((h) => (
            <div
              key={h}
              style={{ height: HOUR_HEIGHT }}
              className="border-b border-slate-100 px-1 pt-0 text-[11px] font-medium text-slate-400 flex items-start justify-end"
            >
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
        </div>

        {/* Day columns */}
        {weekDays.map((day) => {
          const key = toDateKey(day);
          const dayAppts = appointmentsByDate[key] ?? [];

          return (
            <div key={key} className="flex-1 border-r border-slate-100 relative">
              {/* Hour slots */}
              {hours.map((h) => (
                <div
                  key={h}
                  style={{ height: HOUR_HEIGHT }}
                  className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => handleSlotClick(day, h)}
                />
              ))}

              {/* Appointments */}
              {dayAppts.map((apt) => {
                const start = new Date(apt.startAt);
                const end = new Date(apt.endAt);
                const startMinutes = start.getHours() * 60 + start.getMinutes();
                const endMinutes = end.getHours() * 60 + end.getMinutes();
                const top = ((startMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                const height = Math.max(((endMinutes - startMinutes) / 60) * HOUR_HEIGHT, 20);

                const color = apt.appointmentType?.color ?? apt.professional.color ?? "#0ea5e9";

                return (
                  <div
                    key={apt.id}
                    onClick={(e) => { e.stopPropagation(); onSelectAppointment(apt); }}
                    className={cn(
                      "absolute left-0.5 right-0.5 rounded px-1.5 py-1 cursor-pointer text-xs overflow-hidden shadow-sm border-l-3 transition-shadow hover:shadow-md z-10",
                      apt.status === "CANCELLED_BY_PATIENT" || apt.status === "CANCELLED_BY_CLINIC" || apt.status === "RESCHEDULED"
                        ? "opacity-50 line-through"
                        : "",
                    )}
                    style={{
                      top,
                      height,
                      backgroundColor: `${color}18`,
                      borderLeftColor: color,
                    }}
                  >
                    <div className="font-semibold text-slate-900 truncate" style={{ color }}>
                      {formatTime(start)} — {apt.patient.firstName} {apt.patient.lastName}
                    </div>
                    {height > 36 && (
                      <div className="text-[10px] text-slate-500 truncate">
                        {apt.appointmentType?.name ?? "Consulta"}{apt.office ? ` • ${apt.office.name}` : ""}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
