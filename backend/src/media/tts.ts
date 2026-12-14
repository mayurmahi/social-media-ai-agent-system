import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);

export function voiceFor(text: string, language = ''): string {
  return /hindi/i.test(language) || /[\u0900-\u097F]/.test(text)
    ? 'hi-IN-SwaraNeural'
    : 'en-IN-NeerjaNeural';
}

/** Free Edge voices via `pip install edge-tts`. Throws if it is not installed or offline. */
export async function synthesize(text: string, textFile: string, outFile: string, language?: string) {
  await fs.writeFile(textFile, text, 'utf8');
  const python = process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');
  await run(python, ['-m', 'edge_tts', '--voice', voiceFor(text, language), '--file', textFile, '--write-media', outFile], { timeout: 60000 });
}
