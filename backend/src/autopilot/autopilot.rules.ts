const IST = 5.5 * 3600_000;
export const AUTO_AFTER_MS = 12 * 3600_000;

/** Upcoming posting slots (next 7 days) from frequency + preferred IST time. */
export function upcomingSlots(freq: string, time: string, now = new Date()): Date[] {
  const m = time.match(/(\d{1,2}):(\d{2})/);
  const hour = m ? Number(m[1]) : 18;
  const minute = m ? Number(m[2]) : 0;
  // "Manual" = the user picks dates; "Mon,Wed,Fri" = chosen days; older values still work.
  if (/manual/i.test(freq)) return [];
  const picked = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    .map((d, i) => (new RegExp(`\\b${d}\\b`, 'i').test(freq) ? i : -1))
    .filter((i) => i >= 0);
  const days = picked.length ? picked
    : /daily/i.test(freq) ? [0, 1, 2, 3, 4, 5, 6]
    : /^5/.test(freq) ? [1, 2, 3, 4, 5] : [1, 3, 5];
  const ist = new Date(now.getTime() + IST);
  const slots: Date[] = [];
  for (let d = 0; d <= 7; d++) {
    const local = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + d, hour, minute);
    const slot = new Date(local - IST);
    const ahead = slot.getTime() - now.getTime();
    if (days.includes(new Date(local).getUTCDay()) && ahead > 3600_000 && ahead <= 7 * 86400_000) {
      slots.push(slot);
    }
  }
  return slots;
}

export function shouldAutoApprove(gate: string, qaPassed: boolean, waitingMs: number): boolean {
  if (!qaPassed) return false;
  if (gate === 'Auto-post (Trusted)') return true;
  return gate === 'Auto after 12h' && waitingMs >= AUTO_AFTER_MS;
}

/** Deliberately strict: only pure praise / emoji is auto-replied. Everything else needs a human. */
export function isSafeComment(comment: string): boolean {
  const t = comment.trim();
  if (!t || t.length > 60 || t.includes('?')) return false;
  const rest = t
    .toLowerCase()
    .replace(/\b(nice|great|awesome|amazing|superb|super|good|cool|love|loved|it|this|thanks|thank|you|congrats|congratulations|wow|excellent|post|video|work|very|so)\b/g, '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s!.,]/gu, '');
  return rest === '';
}
