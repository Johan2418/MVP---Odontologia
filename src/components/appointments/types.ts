/** Shared appointment types for all calendar, detail, and form components. */

export interface CalendarAppointment {
  id: string;
  startAt: string;
  endAt: string;
  durationMinutes: number;
  status: string;
  reason: string | null;
  notes?: string | null;
  cancellationReason?: string | null;
  patient: { id: string; firstName: string; lastName: string; phone: string | null; email?: string | null; historyNumber: string };
  professional: { id: string; firstName: string; lastName: string; color: string };
  appointmentType: { id?: string; name: string; color: string | null } | null;
  office: { name: string } | null;
  specialty?: { name: string } | null;
  statusHistory?: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export interface CalendarProfessional {
  id: string;
  firstName: string;
  lastName: string;
  color: string;
}
