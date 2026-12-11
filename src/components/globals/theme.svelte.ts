/**
 * App theme: follows the OS colour scheme until the user picks light or dark,
 * then remembers that choice. Shared by every window of the same origin.
 *   initTheme() once before mounting; toggleTheme() from a control; read theme.current.
 */
export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "cc-theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function storedTheme(): ThemeMode | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

function resolveTheme(): ThemeMode {
  return storedTheme() ?? (media.matches ? "dark" : "light");
}

export const theme = $state<{ current: ThemeMode }>({ current: resolveTheme() });

function applyTheme(mode: ThemeMode) {
  theme.current = mode;
  document.documentElement.dataset.theme = mode;
}

export function initTheme() {
  applyTheme(resolveTheme());
  media.addEventListener("change", () => {
    if (!storedTheme()) applyTheme(resolveTheme());
  });
  // Keeps the main and Tasks windows in step when either one toggles.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) applyTheme(resolveTheme());
  });
}

export function toggleTheme() {
  const next: ThemeMode = theme.current === "dark" ? "light" : "dark";
  localStorage.setItem(STORAGE_KEY, next);
  applyTheme(next);
}
