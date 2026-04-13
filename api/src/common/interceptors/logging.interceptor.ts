import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');
  private readonly SENSITIVE_KEYS = ['password', 'refreshToken', 'accessToken', 'secret'];

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, headers } = request;
    const requestId = uuidv4();
    (request as any)['requestId'] = requestId; // Store for other interceptors/filters

    const startTime = Date.now();

    // Log request
    this.logger.log(
      `[${requestId}] Request: ${method} ${url} | Body: ${JSON.stringify(
        this.maskSensitiveData(body),
      )}`,
    );

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - startTime;
        const response = context.switchToHttp().getResponse();
        const statusCode = response.statusCode;

        // Log response
        this.logger.log(
          `[${requestId}] Response: ${statusCode} | Duration: ${duration}ms | Data: ${JSON.stringify(
            this.maskSensitiveData(data),
          )}`,
        );
      }),
    );
  }

  private maskSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.maskSensitiveData(item));
    }

    const maskedData = { ...data };
    for (const key in maskedData) {
      if (this.SENSITIVE_KEYS.includes(key)) {
        maskedData[key] = '***';
      } else if (typeof maskedData[key] === 'object') {
        maskedData[key] = this.maskSensitiveData(maskedData[key]);
      }
    }
    return maskedData;
  }
}
