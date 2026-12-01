import { randomBytes } from 'node:crypto';

// Invitation and visit have independent lifetimes. No renewal endpoint.
export function createVisitorSessions({ now = Date.now, token = () => randomBytes(32).toString('hex') } = {}) {
  const invitations = new Map();
  const sessions = new Map();
  const prune = () => {
    const t = now();
    for (const map of [invitations, sessions]) for (const [k, v] of map) if (v <= t) map.delete(k);
  };
  const issue = () => {
    prune();
    invitations.clear(); // only the latest unused QR may be redeemed
    const code = token();
    invitations.set(code, now() + 300_000);
    return { code, expiresIn: 300 };
  };
  const redeem = (code) => {
    prune();
    if (typeof code !== 'string' || !invitations.has(code)) return null;
    invitations.delete(code); // atomic within this single API process
    const accessToken = token();
    const expiresAt = now() + 60_000;
    sessions.set(accessToken, expiresAt);
    return { accessToken, expiresAt, remainingMs: 60_000 };
  };
  const status = (accessToken) => {
    prune();
    const expiresAt = sessions.get(accessToken);
    if (!expiresAt) return null;
    return { expiresAt, remainingMs: Math.max(0, expiresAt - now()) };
  };
  return { issue, redeem, status };
}
export const visitorSessions = createVisitorSessions();
