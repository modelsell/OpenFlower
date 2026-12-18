import { Module, Global, Logger } from '@nestjs/common';
import { RedisCacheService } from './redisCache.service';
import { ConfigModule } from '@nestjs/config';

import { createClient } from 'redis';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async () => {
        const port = +process.env.REDIS_PORT;
        const host = process.env.REDIS_HOST;
        const password = process.env.REDIS_PASSWORD;
        const username = process.env.REDIS_USERNAME || process.env.REDIS_USER;

        if (!host || !port) {
          throw new Error('REDIS_HOST and REDIS_PORT are required.');
        }

        const client = createClient({
          socket: {
            host,
            port,
            connectTimeout: 10000,
            reconnectStrategy: (retries) => retries < 3 ? Math.min(1000 * (retries + 1), 3000) : new Error('Redis connection unavailable'),
          },
          username,
          password,
        });

        client.on('ready', () => {
          Logger.debug(`Your Redis connection successful`, 'RedistCacheModule');
        });
        client.on('error', () => {
          Logger.error(`Your Redis connection failed | 您的 Redist 连接失败`, 'RedistCacheModule');
        });
        await client.connect();
        return client;
      },
    },
    RedisCacheService,
  ],
  exports: ['REDIS_CLIENT', RedisCacheService],
})
export class RedisCacheModule {}
