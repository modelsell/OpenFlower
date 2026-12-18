import { Catch, ArgumentsHost, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { Result } from '@/common/result';

@Catch(QueryFailedError)
export class TypeOrmQueryFailedFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    if (response.headersSent) return;
    const code = (exception.driverError as Error & { code?: string }).code;
    if (code === 'ER_DUP_ENTRY') {
      const status = HttpStatus.BAD_REQUEST;
      response.status(status).json(Result.fail(status, '该记录已经存在，请勿重复添加！'));
      return;
    }

    const reason = typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(code) ? code : 'UNKNOWN';
    Logger.error(`Database query failed (${reason})`, 'TypeOrmQueryFailedFilter');
    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    response.status(status).json(Result.fail(status, '数据库操作失败，请稍后重试'));
  }
}
