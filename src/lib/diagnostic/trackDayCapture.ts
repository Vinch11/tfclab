import { validTestDate, TRACK_DISTANCE_CAPTURE, type TrackDuration } from "@/lib/testMeasurementReview";

type Record15 = { speedMps: number; date: string | null; origin: string };
const number = (raw: string) => raw.trim() ? Number(raw.replace(",", ".")) : NaN;
export function decodeSprintRecord(raw: string, value: string): Record15 | null {
  try {
    const r = JSON.parse(raw) as Record15;
    if (r && Number.isFinite(r.speedMps) && r.speedMps > 0 &&
      (r.date === null || validTestDate(r.date)) && typeof r.origin === "string" &&
      Math.round(r.speedMps * 15 * 10) / 10 === number(value)) return r;
  } catch { /* Missing or invalid draft metadata is not evidence. */ }
  return null;
}
export function trackDistanceSource(input: {
  value: string; date: string; duration: TrackDuration; approved: boolean;
  surface: "piste" | "route"; today: string; record?: Record15 | null;
}) {
  const { value, date, duration, approved, surface, today, record } = input;
  const distanceM = number(value);
  const actualDate = record ? record.date : validTestDate(date) && date <= today ? date : null;
  const source = duration === 15 ? record ? "nolio" : "track_day" : duration === 360 ? "vma_test" : "test_20min";
  const protocol = duration === 15 ? "Sprint 15 s" : duration === 360 ? "Test indépendant 6 min" : "Test 20 min";
  return {
    captureProtocol: TRACK_DISTANCE_CAPTURE, source, protocol, testDate: actualDate,
    distanceM, durationSec: duration, conditions: surface,
    ...(record ? { recordSpeedMps: record.speedMps, recordOrigin: record.origin, measurement: "speed" } : {
      ...(approved && actualDate ? { measurement: "distance", maximal: true, estimate: false } : {}),
    }),
  };
}

