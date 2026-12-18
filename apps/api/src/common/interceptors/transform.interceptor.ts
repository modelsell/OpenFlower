import { CallHandler, ExecutionContext, Injectable, NestInterceptor, HttpException, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { Observable, catchError, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { Result } from '@/common/result';
import { isArray } from 'class-validator';
import { QueryFailedError } from 'typeorm';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): any {
    return next.handle().pipe(
      map((data) => {
        const response = context.switchToHttp().getResponse();
        const request = context.switchToHttp().getRequest();
        response.statusCode = 200;
        /* 微信类支付类通知接口需要原样输出 */
        if (request.path.includes('notify')) {
          return data;
        }
        const message = response.status < 400 ? null : response.statusText;
        return Result.success(data, message);
      }),
      catchError((error) => {
        if (error instanceof QueryFailedError) return throwError(() => error);
        const statusCode = error.status || 500;
        let message = (error.message || error.response || 'Internal server error') as string;
        if (error.response && error.response.message) {
          if (isArray(error.response.message)) {
            message = error.response.message[0];
          } else {
            message = error.response.message;
          }
        }
        return throwError(new HttpException(message, statusCode));
      }),
    );
  }
}
