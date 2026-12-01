// ID_019 View Upcoming Events Calendar
import { apiRequest } from './client';

export interface CalendarEvent {
  id: number;
  clubId: number;
  clubName: string;
  title: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  attendeeCount: number;
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
  cancellationReason: string | null;
}

/** Upcoming events in an inclusive date range, optionally including cancellations. */
export function fetchCalendar(token: string | null, from: string, to: string, includeCancelled = false) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (includeCancelled) params.set('includeCancelled', 'true');
  const query = params.toString();
  return apiRequest<{ events: CalendarEvent[] }>(
    `/events/calendar${query ? `?${query}` : ''}`,
    { token },
  );
}
