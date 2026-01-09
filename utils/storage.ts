import { SessionReport, UserProfile } from '../types';

const REPORTS_KEY = 'aura_reports';
const PROFILE_KEY = 'aura_profile';

export const getReports = (): SessionReport[] => {
  const data = localStorage.getItem(REPORTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveReport = (report: SessionReport) => {
  const reports = getReports();
  // Add new report to the beginning
  const updated = [report, ...reports];
  localStorage.setItem(REPORTS_KEY, JSON.stringify(updated));
  
  // Update profile stats
  const profile = getUserProfile();
  updateUserProfile({
    ...profile,
    totalSessions: profile.totalSessions + 1,
    lastSessionDate: report.date,
  });
};

export const getLatestReport = (): SessionReport | null => {
  const reports = getReports();
  return reports.length > 0 ? reports[0] : null;
};

export const getUserProfile = (): UserProfile => {
  const data = localStorage.getItem(PROFILE_KEY);
  return data ? JSON.parse(data) : { name: 'Bestie', totalSessions: 0, lastSessionDate: null };
};

export const updateUserProfile = (profile: UserProfile) => {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
};
