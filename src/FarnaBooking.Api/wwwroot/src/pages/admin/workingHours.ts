export type DayHours = { open: string; close: string } | null;
export type WorkingHoursMap = Record<string, DayHours>;

export const DEFAULT_WORKING_HOURS: WorkingHoursMap = {
  mon: { open: '09:00', close: '18:00' },
  tue: { open: '09:00', close: '18:00' },
  wed: { open: '09:00', close: '18:00' },
  thu: { open: '09:00', close: '18:00' },
  fri: { open: '09:00', close: '18:00' },
  sat: { open: '09:00', close: '15:00' },
  sun: null,
};
