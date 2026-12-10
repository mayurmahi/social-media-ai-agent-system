import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export function redactSecrets(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\b(gsk_|sk_)[A-Za-z0-9_-]{8,}/g, '$1[REDACTED]');
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let rawMessage = 'Internal server error';
    if (exception instanceof HttpException) {
      const resp = exception.getResponse();
      if (typeof resp === 'string') {
        rawMessage = resp;
      } else if (resp && typeof resp === 'object' && 'message' in resp) {
        const msgField = (resp as { message?: unknown }).message;
        rawMessage = Array.isArray(msgField)
          ? msgField.join(', ')
          : String(msgField || exception.message);
      } else {
        rawMessage = exception.message;
      }
    } else if (exception instanceof Error) {
      rawMessage = exception.message;
    }

    const message = redactSecrets(rawMessage);
    if (status >= 500) {
      this.logger.error(
        `${req.method} ${req.url} -> ${status}: ${message}`,
        exception instanceof Error ? redactSecrets(exception.stack || '') : undefined,
      );
    } else {
      this.logger.warn(`${req.method} ${req.url} -> ${status}: ${message}`);
    }

    res.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: req.url,
      message,
    });
  }
}
