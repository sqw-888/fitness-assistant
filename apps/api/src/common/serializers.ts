/**
 * 数据库行 → API DTO 的序列化辅助
 */
import type { PeriodLog, SymptomLog, User, UserProfile } from '@prisma/client';
import { formatDate } from '../engine/phase';

export function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function toJsonString(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  return JSON.stringify(v);
}

export function userToDto(user: User) {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    displayName: user.displayName,
    consentAt: user.consentAt,
    consentVersion: user.consentVersion,
    createdAt: user.createdAt,
  };
}

export function profileToDto(profile: UserProfile) {
  return {
    id: profile.id,
    cycleLength: profile.cycleLength,
    periodLength: profile.periodLength,
    lastPeriodStart: formatDate(profile.lastPeriodStart),
    goal: profile.goal,
    fitnessLevel: profile.fitnessLevel,
    trainingSetting: profile.trainingSetting,
    healthConditions: parseJsonArray(profile.healthConditions),
    onboardingCompleted: !!profile.onboardingCompletedAt,
    onboardingCompletedAt: profile.onboardingCompletedAt,
    manualCorrectionAt: profile.manualCorrectionAt,
    updatedAt: profile.updatedAt,
  };
}

export function periodToDto(log: PeriodLog) {
  return {
    id: log.id,
    startDate: formatDate(log.startDate),
    endDate: log.endDate ? formatDate(log.endDate) : null,
    flow: log.flow,
    note: log.note,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
}

export function symptomToDto(log: SymptomLog) {
  return {
    id: log.id,
    date: formatDate(log.date),
    energy: log.energy,
    mood: log.mood,
    painLevel: log.painLevel,
    sleepQuality: log.sleepQuality,
    symptoms: parseJsonArray(log.symptoms),
    note: log.note,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
}
