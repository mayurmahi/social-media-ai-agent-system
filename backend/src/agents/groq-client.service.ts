import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { ZodType, ZodTypeDef } from 'zod';

export interface GroqJsonCallOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  retryDelayMs?: number;
  maxTokens?: number;
}

@Injectable()
export class GroqClientService {
  private readonly logger = new Logger(GroqClientService.name);
  private readonly endpoint =
    'https://api.groq.com/openai/v1/chat/completions';

  constructor(private readonly configService: ConfigService) {}

  hasApiKey(): boolean {
    return Boolean(this.configService.get<string>('GROQ_API_KEY')?.trim());
  }

  getModel(): string {
    return (
      this.configService.get<string>('GROQ_MODEL')?.trim() ||
      'openai/gpt-oss-20b'
    );
  }

  async generateJson<T>(
    schema: ZodType<T, ZodTypeDef, unknown>,
    options: GroqJsonCallOptions,
  ): Promise<T> {
    const apiKey = this.configService.get<string>('GROQ_API_KEY')?.trim();
    if (!apiKey) {
      throw new Error(
        'GROQ_API_KEY is missing in backend/.env. Add a valid Groq API key to run AI generation.',
      );
    }

    const model = this.getModel();
    const temperature = options.temperature ?? 0.25;
    const retryDelayMs = options.retryDelayMs ?? 1200;
    const maxTokens = Math.max(options.maxTokens ?? 2800, 2048);
    const isReasoningModel =
      model.includes('gpt-oss') || model.includes('qwen');

    let lastError = 'Unknown AI generation error';
    let correctionPrompt = '';
    let useStrictJsonFormat = true;

    const extractJsonString = (raw: string): string => {
      const stripped = raw
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const firstBrace = stripped.indexOf('{');
      const lastBrace = stripped.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        return stripped.slice(firstBrace, lastBrace + 1);
      }
      return stripped;
    };

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await axios.post(
          this.endpoint,
          {
            model,
            temperature,
            max_tokens: maxTokens,
            ...(isReasoningModel ? { reasoning_effort: 'low' } : {}),
            ...(useStrictJsonFormat
              ? { response_format: { type: 'json_object' } }
              : {}),
            messages: [
              { role: 'system', content: options.systemPrompt },
              {
                role: 'user',
                content: correctionPrompt
                  ? `${options.userPrompt}\n\nIMPORTANT FIX REQUIRED FROM PREVIOUS ATTEMPT:\n${correctionPrompt}`
                  : options.userPrompt,
              },
            ],
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000,
          },
        );

        const rawText: string | undefined =
          res.data?.choices?.[0]?.message?.content;
        if (!rawText || typeof rawText !== 'string') {
          throw new Error('Empty response content from Groq API');
        }

        const cleaned = extractJsonString(rawText);
        const parsedJson = JSON.parse(cleaned);
        const validated = schema.safeParse(parsedJson);
        if (!validated.success) {
          const issues = validated.error.issues
            .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
            .join('; ');
          throw new Error(`Schema validation failed: ${issues}`);
        }

        return validated.data;
      } catch (err: any) {
        const apiErr = err?.response?.data?.error?.message;
        const apiCode = err?.response?.data?.error?.code;
        lastError = apiErr || err?.message || 'Groq call failed';

        if (attempt === 1) {
          if (
            apiCode === 'json_validate_failed' ||
            String(lastError).includes('Failed to validate JSON')
          ) {
            useStrictJsonFormat = false;
          }
          const isJsonOrSchemaError =
            err instanceof SyntaxError ||
            String(lastError).includes('Schema validation failed') ||
            String(lastError).includes('Empty response');

          if (!isJsonOrSchemaError && err?.response?.status === 401) {
            throw new Error(`Groq auth error: ${lastError}`);
          }

          correctionPrompt = `Previous output was invalid (${lastError}). Respond ONLY with a single raw JSON object (no markdown fences, no commentary) matching every required field.`;
          this.logger.warn(
            `Groq JSON attempt 1 failed (${lastError}). Retrying once after ${retryDelayMs}ms...`,
          );
          if (retryDelayMs > 0) {
            await new Promise((r) => setTimeout(r, retryDelayMs));
          }
        }
      }
    }

    throw new Error(`Groq JSON generation failed after retry: ${lastError}`);
  }
}
