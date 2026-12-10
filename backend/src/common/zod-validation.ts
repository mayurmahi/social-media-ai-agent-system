import { BadRequestException } from '@nestjs/common';
import { ZodType, ZodTypeDef } from 'zod';

export function parseWithZod<T>(
  schema: ZodType<T, ZodTypeDef, unknown>,
  data: unknown,
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ');
    throw new BadRequestException(`Validation failed: ${details}`);
  }
  return result.data;
}
