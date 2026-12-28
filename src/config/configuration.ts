import { registerAs } from '@nestjs/config';

export default {
  app: registerAs('app', () => ({
    port: parseInt(process.env.PORT ?? '3000', 10),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    apiPrefix: process.env.API_PREFIX ?? 'api',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  })),
  security: registerAs('security', () => ({
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10),
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? 'access-secret-change-me',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'refresh-secret-change-me',
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '900000', 10),
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX ?? '100', 10),
    authRateLimitMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX ?? '5', 10),
    uploadMaxSize: parseInt(process.env.UPLOAD_MAX_SIZE ?? '10485760', 10),
    encryptionKey: process.env.ENCRYPTION_KEY ?? 'encryption-key-change-me-32-chars',
  })),
  database: registerAs('database', () => ({
    url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/otakuzone?schema=public',
  })),
  redis: registerAs('redis', () => ({
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  })),
  cloudinary: registerAs('cloudinary', () => ({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  })),
};
