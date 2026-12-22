import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe — strips unknown fields, validates all DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS — allow web and mobile apps
  app.enableCors({
    origin: [
      process.env.WEB_URL ?? 'http://localhost:3000',
      'https://localhost:3000', // HTTPS dev
      'http://localhost:8081', // Expo
    ],
    credentials: true,
  });

  // Global API prefix
  app.setGlobalPrefix('api/v1');

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`OrbitPay API running on http://localhost:${port}/api/v1`);
}

bootstrap();
