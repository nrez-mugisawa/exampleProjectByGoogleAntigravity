import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { MESSAGES } from '../constants/messages';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any)['requestId'] || 'system';

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message = 'Internal server error';
    let messageId = 'ERR_SYS_000';

    if (exception instanceof HttpException) {
      const res = exception.getResponse() as any;
      message = typeof res === 'string' ? res : res.message || message;
      messageId = res.messageId || 'ERR_HTTP_' + status;
    }

    // Try to map validation errors to MSG_VAL_001 if not already set
    if (status === HttpStatus.BAD_REQUEST && !messageId.startsWith('ERR_')) {
      messageId = MESSAGES.ERR_VAL_001.id;
    }

    const errorResponse = {
      statusCode: status,
      message: message,
      messageId: messageId,
      path: request.url,
      timestamp: new Date().toISOString(),
      requestId: requestId,
    };

    this.logger.error(
      `[${requestId}] Error: ${status} | Path: ${request.url} | Message: ${JSON.stringify(
        message,
      )}`,
    );

    response.status(status).json(errorResponse);
  }
}
