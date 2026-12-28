import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { AppConfigService } from './config/config.service';
import { SecurityModule, SecurityMiddleware } from './security/security.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const appConfig = app.get(AppConfigService);

  app.setGlobalPrefix(appConfig.apiPrefix);

  const configuredOrigin = appConfig.corsOrigin;

  const isAllowedOrigin = (origin: string | undefined): boolean => {
    if (!origin) return false;
    if (origin === configuredOrigin) return true;
    // Autoriser les déploiements Vercel du frontend (preview et production)
    try {
      const url = new URL(origin);
      return url.hostname.endsWith('.vercel.app');
    } catch {
      return false;
    }
  };

  app.enableCors({
    origin: (_origin: string | undefined, callback: any) => {
      if (!_origin || isAllowedOrigin(_origin)) {
        callback(null, _origin ?? configuredOrigin);
      } else {
        callback(new Error(`Not allowed by CORS: ${_origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  app.enableShutdownHooks();

  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  SecurityMiddleware.configure(app, appConfig);

  const config = new DocumentBuilder()
    .setTitle('Otakuzone API')
    .setDescription('Backend sécurisé pour le réseau social communautaire Otakuzone')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Entrez le token JWT',
        in: 'header',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(appConfig.port);
  console.log(`🚀 Otakuzone backend running on port ${appConfig.port}`);
}

bootstrap();
