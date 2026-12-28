let cachedApp: any;

async function createApp() {
  if (cachedApp) return cachedApp;

  const { NestFactory } = await import('@nestjs/core');
  const { ValidationPipe } = await import('@nestjs/common');
  const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
  const { AppModule } = await import('../src/app.module.js');
  const { HttpExceptionFilter } = await import('../src/common/filters/http-exception.filter.js');
  const { LoggingInterceptor } = await import('../src/common/interceptors/logging.interceptor.js');
  const { AppConfigService } = await import('../src/config/config.service.js');
  const { SecurityMiddleware } = await import('../src/security/security.module.js');

  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  const appConfig = app.get(AppConfigService);

  app.setGlobalPrefix(appConfig.apiPrefix);

  app.enableCors({
    origin: appConfig.corsOrigin,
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
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  SecurityMiddleware.configure(app, appConfig);

  const config = new DocumentBuilder()
    .setTitle('Otakuzone API')
    .setDescription('Backend securise')
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', name: 'JWT', description: 'Entrez le token JWT', in: 'header' },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.init();
  cachedApp = app;
  return app;
}

export default async function handler(req: any, res: any) {
  const app = await createApp();
  const instance = app.getHttpAdapter().getInstance();
  return instance(req, res);
}
