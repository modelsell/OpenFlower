import { Logger } from '@nestjs/common';
import {
  createSafeLogger,
  extractErrorInfo,
  isSafeLoggerDebugEnabled,
  maskSensitive,
  truncateForLog,
} from './safeLogger';

describe('safeLogger', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.restoreAllMocks();
    process.env = { ...originalEnv };
    delete process.env.LOG_VERBOSE;
    delete process.env.LOG_LEVEL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('masks sensitive fields recursively', () => {
    const masked = maskSensitive({
      token: 'abc123',
      Authorization: 'Bearer secret',
      nested: {
        apiKey: 'key',
        password: 'pw',
        url: 'https://example.com/callback?token=secret&safe=1',
      },
    });

    expect(masked).toEqual({
      token: '[REDACTED]',
      Authorization: '[REDACTED]',
      nested: {
        apiKey: '[REDACTED]',
        password: '[REDACTED]',
        url: 'https://example.com/callback?[REDACTED_QUERY]',
      },
    });
  });

  it('redacts top-level log fields as well as nested credentials', () => {
    const spy = jest.spyOn(Logger, 'log').mockImplementation(() => undefined);
    createSafeLogger('Api').log('requested', { id: 5, token: 'sensitive', apiKey: 'sensitive', nested: { cookie: 'sensitive' } });
    expect(spy.mock.calls[0][0]).toContain('id=5');
    expect(spy.mock.calls[0][0]).not.toContain('sensitive');
  });

  it('truncates long values with a marker', () => {
    const result = truncateForLog('x'.repeat(1300), 20);

    expect(result).toBe('xxxxxxxxxxxxxxxxxxxx...<truncated 1280 chars>');
  });

  it('extracts axios-style error information', () => {
    const info = extractErrorInfo({
      code: 'ERR_BAD_REQUEST',
      message: 'Request failed',
      response: {
        status: 400,
        data: {
          code: 'INVALID_IMAGE',
          message: 'reference image is inaccessible',
        },
      },
    });

    expect(info).toMatchObject({
      code: 'INVALID_IMAGE',
      httpStatus: 400,
      message: 'reference image is inaccessible',
      responseData: {
        code: 'INVALID_IMAGE',
        message: 'reference image is inaccessible',
      },
    });
  });

  it('gates debug logs unless verbose logging is enabled', () => {
    const debugSpy = jest.spyOn(Logger, 'debug').mockImplementation(() => undefined);
    const logger = createSafeLogger('VideoProvider');

    logger.debug('response', { taskId: 'abc' });
    expect(debugSpy).not.toHaveBeenCalled();

    process.env.LOG_VERBOSE = 'true';
    logger.debug('response', { taskId: 'abc' });
    expect(debugSpy).toHaveBeenCalledWith('response taskId=abc', 'VideoProvider');
  });

  it('only enables debug for explicit supported flags', () => {
    const debugSpy = jest.spyOn(Logger, 'debug').mockImplementation(() => undefined);
    const logger = createSafeLogger('MidjourneyService');

    process.env.LOG_VERBOSE = '1';
    logger.debug('draw_command_prompt', { id: 2553 });
    expect(isSafeLoggerDebugEnabled()).toBe(false);
    expect(debugSpy).not.toHaveBeenCalled();

    process.env.LOG_VERBOSE = 'true';
    logger.debug('draw_command_prompt', { id: 2553 });
    expect(isSafeLoggerDebugEnabled()).toBe(true);
    expect(debugSpy).toHaveBeenCalledWith('draw_command_prompt id=2553', 'MidjourneyService');

    debugSpy.mockClear();
    process.env.LOG_VERBOSE = 'false';
    process.env.LOG_LEVEL = 'info,debug';
    logger.debug('provider_response', { model: 'nano-banana' });
    expect(isSafeLoggerDebugEnabled()).toBe(false);
    expect(debugSpy).not.toHaveBeenCalled();

    process.env.LOG_LEVEL = 'debug';
    logger.debug('provider_response', { model: 'nano-banana' });
    expect(isSafeLoggerDebugEnabled()).toBe(true);
    expect(debugSpy).toHaveBeenCalledWith('provider_response model=nano-banana', 'MidjourneyService');
  });

  it('passes only real error stack as Logger.error stack argument', () => {
    const errorSpy = jest.spyOn(Logger, 'error').mockImplementation(() => undefined);
    const err = new Error('upstream failed');
    const logger = createSafeLogger('VideoProvider');

    logger.error('failed', err, { raw: { token: 'secret', message: 'nope' } });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const [message, stack, context] = errorSpy.mock.calls[0];
    expect(message).toContain('failed');
    expect(message).toContain('reason="upstream failed"');
    expect(message).toContain('"token":"[REDACTED]"');
    expect(stack).toBe(err.stack);
    expect(context).toBe('VideoProvider');
  });
});
