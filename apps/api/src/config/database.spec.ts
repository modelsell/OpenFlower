describe('database config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = {
      ...originalEnv,
      DB_PORT: '3306',
      DB_HOST: '127.0.0.1',
      DB_USER: 'user',
      DB_PASS: 'pass',
      DB_DATABASE: 'db',
    };
    delete process.env.MYSQL_CONNECTION_LIMIT;
    delete process.env.MYSQL_CONNECT_TIMEOUT;
    delete process.env.MYSQL_QUEUE_LIMIT;
    delete process.env.MYSQL_SLOW_QUERY_MS;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test('uses safe MySQL pool defaults for production runtime', async () => {
    const config = (await import('./database')).default as any;

    expect(config.extra).toEqual({
      connectionLimit: 17,
      connectTimeout: 10000,
      waitForConnections: true,
      queueLimit: 500,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });
    expect(config.maxQueryExecutionTime).toBe(1000);
  });

  test('allows MySQL pool defaults to be overridden from environment', async () => {
    process.env.MYSQL_CONNECTION_LIMIT = '25';
    process.env.MYSQL_CONNECT_TIMEOUT = '20000';
    process.env.MYSQL_QUEUE_LIMIT = '1000';
    process.env.MYSQL_SLOW_QUERY_MS = '2000';

    const config = (await import('./database')).default as any;

    expect(config.extra.connectionLimit).toBe(25);
    expect(config.extra.connectTimeout).toBe(20000);
    expect(config.extra.queueLimit).toBe(1000);
    expect(config.maxQueryExecutionTime).toBe(2000);
  });
});
