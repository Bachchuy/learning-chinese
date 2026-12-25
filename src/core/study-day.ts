// MVP: ngày học được xác định theo Việt Nam (UTC+7), độc lập với timezone server.
const OFFSET_MS = 7 * 60 * 60 * 1000;
export function studyDayKey(date: Date): string {
  return new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}
export function startOfStudyDay(date = new Date()): Date {
  return new Date(Date.parse(studyDayKey(date) + "T00:00:00Z") - OFFSET_MS);
}
