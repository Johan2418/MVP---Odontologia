import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "slate" | "blue" | "teal" | "green" | "amber" | "red" | "purple" | "cyan";

const tones: Record<BadgeTone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  teal: "bg-teal-50 text-teal-700 ring-teal-200",
  green: "bg-green-50 text-green-700 ring-green-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  purple: "bg-purple-50 text-purple-700 ring-purple-200",
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-200",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ className, tone = "slate", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Mapa de estados de cita → tono visual. */
export const appointmentStatusTone: Record<string, BadgeTone> = {
  SCHEDULED: "blue",
  PENDING_CONFIRMATION: "amber",
  CONFIRMED: "teal",
  PATIENT_ARRIVED: "cyan",
  IN_PROGRESS: "purple",
  COMPLETED: "green",
  CANCELLED_BY_PATIENT: "red",
  CANCELLED_BY_CLINIC: "slate",
  RESCHEDULED: "slate",
  NO_SHOW: "amber",
};
