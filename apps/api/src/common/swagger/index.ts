import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const swaggerOptions = new DocumentBuilder()
  .setTitle('OpenFlower API')
  .setDescription('OpenFlower API documentation')
  .setVersion('1.0.0')
  .addBearerAuth()
  .build();

export function createSwagger(app, enabled = false) {
  if (!enabled) return;
  const document = SwaggerModule.createDocument(app, swaggerOptions);
  SwaggerModule.setup('/openflower/swagger/docs', app, document);
}
