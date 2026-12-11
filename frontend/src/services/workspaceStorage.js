const USER_KEY = "codecourt.preview-user";
const REPORTS_KEY = "codecourt.saved-reports";
const SETTINGS_KEY = "codecourt.settings";

function readJson(key, fallback) {
  const value = window.localStorage.getItem(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    if (error instanceof SyntaxError) return fallback;
    throw error;
  }
}

export function getPreviewUser() {
  return readJson(USER_KEY, null);
}

export function savePreviewUser(user) {
  const previous = getPreviewUser();
  window.localStorage.setItem(USER_KEY, JSON.stringify({
    ...user,
    avatar: user.avatar || previous?.avatar || "",
  }));
}

export function clearPreviewUser() {
  window.localStorage.removeItem(USER_KEY);
}

export function getSavedReports() {
  const reports = readJson(REPORTS_KEY, []);
  return Array.isArray(reports) ? reports : [];
}

export function saveReport(report) {
  const reports = getSavedReports().filter((item) => item.analysisId !== report.analysisId);
  window.localStorage.setItem(REPORTS_KEY, JSON.stringify([report, ...reports]));
}

export function clearSavedReports() {
  window.localStorage.removeItem(REPORTS_KEY);
}

export function getWorkspaceSettings() {
  const saved = readJson(SETTINGS_KEY, {});
  const settings = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const commitOptions = [100, 300, 500, 1000];

  return {
    theme: ["light", "dark", "system"].includes(settings.theme) ? settings.theme : "light",
    maxCommits: commitOptions.includes(settings.maxCommits) ? settings.maxCommits : 300,
    useGithubActivity: settings.useGithubActivity !== false,
    enablePenalties: settings.enablePenalties !== false,
  };
}

export function saveWorkspaceSettings(settings) {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
