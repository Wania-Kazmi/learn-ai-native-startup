// The customer door's two addresses (spec.md, section 13): sign-in and companies (src/auth.ts), and the
// page's small API (src/api.ts). They are kept apart from the code behind them, so the Worker loads that
// code, with Better Auth, only when a request reaches one of them (src/index.ts). The week's worker, its
// Workflow, the bank's feed and the hourly check never need it. My co-founder's draft of 28 December 2026.
export const AUTH_BASE_PATH = "/api/auth";
export const API_BASE = "/api/v1";
// The builder's page and the two pages' files (src/pages/pages.ts).
export const APP_PATH = "/app";
