import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService) {}

  get port(): number {
    return this.config.get<number>('app.port') ?? 3000;
  }

  get nodeEnv(): string {
    return this.config.get<string>('app.nodeEnv') ?? 'development';
  }

  get apiPrefix(): string {
    return this.config.get<string>('app.apiPrefix') ?? 'api';
  }

  get frontendUrl(): string {
    return this.config.get<string>('app.frontendUrl') ?? 'http://localhost:5173';
  }

  get corsOrigin(): string {
    return this.config.get<string>('app.corsOrigin') ?? 'http://localhost:5173';
  }
}

@Injectable()
export class SecurityConfigService {
  constructor(private readonly config: ConfigService) {}

  get bcryptSaltRounds(): number {
    return this.config.get<number>('security.bcryptSaltRounds') ?? 12;
  }

  get jwtAccessSecret(): string {
    return this.config.get<string>('security.jwtAccessSecret') ?? '';
  }

  get jwtRefreshSecret(): string {
    return this.config.get<string>('security.jwtRefreshSecret') ?? '';
  }

  get jwtAccessExpiresIn(): string {
    return this.config.get<string>('security.jwtAccessExpiresIn') ?? '15m';
  }

  get jwtRefreshExpiresIn(): string {
    return this.config.get<string>('security.jwtRefreshExpiresIn') ?? '7d';
  }

  get rateLimitWindowMs(): number {
    return this.config.get<number>('security.rateLimitWindowMs') ?? 900000;
  }

  get rateLimitMax(): number {
    return this.config.get<number>('security.rateLimitMax') ?? 100;
  }

  get authRateLimitMax(): number {
    return this.config.get<number>('security.authRateLimitMax') ?? 5;
  }

  get uploadMaxSize(): number {
    return this.config.get<number>('security.uploadMaxSize') ?? 10485760;
  }

  get encryptionKey(): string {
    return this.config.get<string>('security.encryptionKey') ?? '';
  }
}

@Injectable()
export class DatabaseConfigService {
  constructor(private readonly config: ConfigService) {}

  get url(): string {
    return this.config.get<string>('database.url') ?? '';
  }
}

@Injectable()
export class RedisConfigService {
  constructor(private readonly config: ConfigService) {}

  get url(): string {
    return this.config.get<string>('redis.url') ?? 'redis://localhost:6379';
  }
}

@Injectable()
export class CloudinaryConfigService {
  constructor(private readonly config: ConfigService) {}

  get cloudName(): string {
    return this.config.get<string>('cloudinary.cloudName') ?? '';
  }

  get apiKey(): string {
    return this.config.get<string>('cloudinary.apiKey') ?? '';
  }

  get apiSecret(): string {
    return this.config.get<string>('cloudinary.apiSecret') ?? '';
  }
}
