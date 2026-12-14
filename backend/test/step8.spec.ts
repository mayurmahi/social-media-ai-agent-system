import { describe, expect, it } from 'vitest';
import { signSession, validSession } from '../src/common/auth';
import { voiceFor } from '../src/media/tts';

describe('auth and voice', () => {
  it('rejects tampered or expired sessions', () => {
    const token = signSession('s', 2000);
    expect(validSession('s', token, 1000)).toBe(true);
    expect(validSession('s', token, 3000)).toBe(false);
    expect(validSession('other', token, 1000)).toBe(false);
    expect(validSession('s', '', 1000)).toBe(false);
  });
  it('picks a Hindi voice for Devanagari', () => {
    expect(voiceFor('नमस्ते')).toBe('hi-IN-SwaraNeural');
    expect(voiceFor('hello', 'English')).toBe('en-IN-NeerjaNeural');
  });
});
