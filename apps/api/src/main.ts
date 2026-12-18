import * as Dotenv from 'dotenv';
Dotenv.config({ path: '.env', quiet: true });
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { PORT } from '@/config/main';
import { initDatabase } from '@/modules/database/initDatabase';
import { validateRuntimeSecrets } from '@/config/runtime-security';
import { configureHttpApplication } from '@/config/http-application';
import { configureOutboundRequests } from '@/common/utils/outboundRequests';

async function bootstrap() {
  validateRuntimeSecrets();
  if (process.env.NODE_ENV === 'production') configureOutboundRequests();
  await initDatabase();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: process.env.NODE_ENV === 'production' ? ['log', 'warn', 'error'] : undefined,
  });
  configureHttpApplication(app);
  const bindHost = process.env.OPENFLOWER_BIND_HOST?.trim();
  const server = bindHost ? await app.listen(PORT, bindHost) : await app.listen(PORT);
  Logger.log(`OpenFlower API listening on port ${PORT}`, 'Main');
  server.timeout = 5 * 60 * 1000;
}

bootstrap().catch((error) => {
  Logger.error(error instanceof Error ? error.message : 'Startup failed', 'Main');
  // Initialized queues/Redis keep the event loop alive after a bootstrap error.
  // Exit so the supervisor can recover instead of keeping an unhealthy process.
  process.exit(1);
});
