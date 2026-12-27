import { MissionRecord } from '../types/mission';

const STORAGE_KEY = 'space_mission_planner_runs_v1';

export function loadSavedMissions(): MissionRecord[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as MissionRecord[];
  } catch {
    return null;
  }
}

export function persistMissions(missions: MissionRecord[]): void {
  try {
    // Keep up to 30 most recent mission runs to stay well within localStorage quota
    const trimmed = missions.slice(0, 30);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSavedMissions(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
