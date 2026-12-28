import { Module } from '@nestjs/common';
import helmet from 'helmet';
import hpp from 'hpp';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from '../config/config.module';
import { AppConfigService } from '../config/config.service';
import { EncryptionService } from './encryption.service';
import { CleanupService } from './cleanup.service';
import { sanitizeRequest } from './sanitize.middleware';

export class SecurityMiddleware {
  static configure(app: any, appConfig: AppConfigService) {
    app.use(helmet());
    app.use(helmet.contentSecurityPolicy({
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https:', appConfig.corsOrigin],
      },
    }));
    app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));
    app.use((req: any, res: any, next: any) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      next();
    });
    app.use(sanitizeRequest);
    app.use(hpp());
  }
}

@Module({
  imports: [
    AppConfigModule,
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 30,
      },
      {
        name: 'medium',
        ttl: 60000,
        limit: 100,
      },
      {
        name: 'long',
        ttl: 600000,
        limit: 1000,
      },
    ]),
  ],
  providers: [EncryptionService, CleanupService],
  exports: [EncryptionService, CleanupService],
})
export class SecurityModule {}
