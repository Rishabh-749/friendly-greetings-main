import { getCurrentUser } from "./userStorage";

// Types for user activity tracking
export interface PoseRecord {
  poseName: string;
  bestTime: number;
  totalSessions: number;
  lastPracticed: string;
}

export interface UserActivity {
  poseRecords: Record<string, PoseRecord>;
  cycleData: {
    lastPeriodDate?: string;
    cycleLength?: number;
    periodLength?: number;
    symptoms?: string[];
  };
  symptomHistory: Array<{
    date: string;
    symptoms: string[];
    severity: string;
  }>;
  nutritionLogs: Array<{
    date: string;
    meals: string[];
    waterIntake: number;
  }>;
  stressLogs: Array<{
    date: string;
    level: number;
    activities: string[];
  }>;
  lastUpdated: string;
}

const ACTIVITY_KEY = "wellnessflow_activity";

// Get storage key for current user
const getStorageKey = (): string | null => {
  const currentUser = getCurrentUser();
  if (!currentUser) return null;
  return `${ACTIVITY_KEY}_${currentUser.name}`;
};

// Initialize default activity data
const getDefaultActivity = (): UserActivity => ({
  poseRecords: {},
  cycleData: {},
  symptomHistory: [],
  nutritionLogs: [],
  stressLogs: [],
  lastUpdated: new Date().toISOString(),
});

// Get user activity data
export const getUserActivity = (): UserActivity => {
  const key = getStorageKey();
  if (!key) return getDefaultActivity();

  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error("Error reading user activity:", error);
  }

  return getDefaultActivity();
};

// Save user activity data
export const saveUserActivity = (activity: UserActivity): void => {
  const key = getStorageKey();
  if (!key) return;

  try {
    activity.lastUpdated = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify(activity));
  } catch (error) {
    console.error("Error saving user activity:", error);
  }
};

// Update pose record (best time, sessions)
export const updatePoseRecord = (
  poseName: string,
  holdTime: number
): PoseRecord => {
  const activity = getUserActivity();
  
  const existing = activity.poseRecords[poseName] || {
    poseName,
    bestTime: 0,
    totalSessions: 0,
    lastPracticed: new Date().toISOString(),
  };

  // Update record
  existing.bestTime = Math.max(existing.bestTime, holdTime);
  existing.totalSessions += 1;
  existing.lastPracticed = new Date().toISOString();

  activity.poseRecords[poseName] = existing;
  saveUserActivity(activity);

  return existing;
};

// Get best time for a specific pose
export const getPoseBestTime = (poseName: string): number => {
  const activity = getUserActivity();
  return activity.poseRecords[poseName]?.bestTime || 0;
};

// ===== Daily rep tracking (how many times a pose was completed today) =====
const todayKey = () => new Date().toISOString().split("T")[0]; // YYYY-MM-DD

const DAILY_REPS_KEY = "wellnessflow_daily_reps";

const getDailyRepsStorageKey = (): string | null => {
  const currentUser = getCurrentUser();
  if (!currentUser) return null;
  return `${DAILY_REPS_KEY}_${currentUser.name}`;
};

type DailyReps = Record<string, Record<string, number>>; // { "2026-05-27": { tree: 2, chair: 1 } }

const readDailyReps = (): DailyReps => {
  const key = getDailyRepsStorageKey();
  if (!key) return {};
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeDailyReps = (data: DailyReps) => {
  const key = getDailyRepsStorageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error("Error saving daily reps:", err);
  }
};

export const getTodayPoseReps = (poseName: string): number => {
  const data = readDailyReps();
  return data[todayKey()]?.[poseName] || 0;
};

export const incrementTodayPoseReps = (poseName: string): number => {
  const data = readDailyReps();
  const day = todayKey();
  if (!data[day]) data[day] = {};
  data[day][poseName] = (data[day][poseName] || 0) + 1;
  writeDailyReps(data);
  return data[day][poseName];
};


// Get all pose records
export const getAllPoseRecords = (): PoseRecord[] => {
  const activity = getUserActivity();
  return Object.values(activity.poseRecords);
};

// Update cycle data
export const updateCycleData = (data: Partial<UserActivity["cycleData"]>): void => {
  const activity = getUserActivity();
  activity.cycleData = { ...activity.cycleData, ...data };
  saveUserActivity(activity);
};

// Get cycle data
export const getCycleData = (): UserActivity["cycleData"] => {
  const activity = getUserActivity();
  return activity.cycleData;
};

// Add symptom entry
export const addSymptomEntry = (
  symptoms: string[],
  severity: string
): void => {
  const activity = getUserActivity();
  activity.symptomHistory.push({
    date: new Date().toISOString(),
    symptoms,
    severity,
  });
  // Keep last 100 entries
  if (activity.symptomHistory.length > 100) {
    activity.symptomHistory = activity.symptomHistory.slice(-100);
  }
  saveUserActivity(activity);
};

// Get symptom history
export const getSymptomHistory = (): UserActivity["symptomHistory"] => {
  const activity = getUserActivity();
  return activity.symptomHistory;
};

// Add stress log
export const addStressLog = (level: number, activities: string[]): void => {
  const activity = getUserActivity();
  activity.stressLogs.push({
    date: new Date().toISOString(),
    level,
    activities,
  });
  // Keep last 100 entries
  if (activity.stressLogs.length > 100) {
    activity.stressLogs = activity.stressLogs.slice(-100);
  }
  saveUserActivity(activity);
};

// Get stress logs
export const getStressLogs = (): UserActivity["stressLogs"] => {
  const activity = getUserActivity();
  return activity.stressLogs;
};

// Clear all activity for current user
export const clearUserActivity = (): void => {
  const key = getStorageKey();
  if (key) {
    localStorage.removeItem(key);
  }
};
