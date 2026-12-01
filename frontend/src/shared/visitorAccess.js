// Shared web visit state. Deadline uses a monotonic clock, not the browser wall clock.
let active = null;
let onExpired = null;
const clock = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
export const visitorClock = clock;
export function setVisit(token, remainingMs, startedAt = clock()) {
  const duration = Math.min(60_000, Math.max(0, remainingMs));
  const deadline = startedAt + duration;
  active = { token, deadline, wallDeadline: Date.now() + Math.max(0, deadline - clock()) };
}
export const remainingVisitMs = () => active ? Math.max(0, Math.min(active.deadline - clock(), active.wallDeadline - Date.now())) : 0;
export const getVisitToken = () => remainingVisitMs() > 0 ? active.token : null;
export const clearVisit = () => { active = null; };
export const setVisitExpiredHandler = (fn) => { onExpired = fn; };
export const notifyVisitExpired = (token) => { if (active?.token === token) { clearVisit(); onExpired?.(); } };
