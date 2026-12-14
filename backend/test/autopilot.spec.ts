import { describe, expect, it } from 'vitest';
import { isSafeComment, shouldAutoApprove, upcomingSlots } from '../src/autopilot/autopilot.rules';
import { isPrivateIp } from '../src/companies/autofill.service';

describe('posting days from setup', () => {
  const now = new Date('2026-12-11T00:00:00Z');
  const days = (f: string) => upcomingSlots(f, '18:00', now).map((d) => d.getUTCDay()).sort();
  it('uses chosen days and honours Manual', () => {
    expect(days('Tue,Thu')).toEqual([2, 4]);
    expect(days('Manual')).toEqual([]);
    expect(days('3x / week')).toEqual([1, 3, 5]);
  });
});

describe('autopilot rules', () => {
  const now = new Date('2026-12-10T06:00:00Z');
  it('builds IST slots', () => {
    expect(upcomingSlots('Daily', '18:00', now)).toHaveLength(7);
    expect(upcomingSlots('3x / week', '18:00', now)).toHaveLength(3);
    expect(upcomingSlots('Daily', '18:00', now)[0].toISOString()).toBe('2026-12-10T12:30:00.000Z');
  });
  it('never auto-approves a QA failure', () => {
    expect(shouldAutoApprove('Auto-post (Trusted)', false, 0)).toBe(false);
    expect(shouldAutoApprove('Ask my OK first', true, 1e9)).toBe(false);
  });
  it('auto-replies only to pure praise', () => {
    expect(isSafeComment('Great video! 🔥')).toBe(true);
    for (const t of ['price?', 'not good', 'great, now refund me']) expect(isSafeComment(t)).toBe(false);
  });
  it('blocks private addresses', () => {
    for (const ip of ['127.0.0.1', '10.0.0.5', '169.254.169.254', '::1']) expect(isPrivateIp(ip)).toBe(true);
    expect(isPrivateIp('8.8.8.8')).toBe(false);
  });
});
