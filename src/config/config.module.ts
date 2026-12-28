import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import configuration from './configuration';
import { AppConfigService } from './config.service';
import { SecurityConfigService } from './config.service';
import { DatabaseConfigService } from './config.service';
import { RedisConfigService } from './config.service';
import { CloudinaryConfigService } from './config.service';

const configServices = [
  AppConfigService,
  SecurityConfigService,
  DatabaseConfigService,
  RedisConfigService,
  CloudinaryConfigService,
];

const configKeys = [
  configuration.app,
  configuration.security,
  configuration.database,
  configuration.redis,
  configuration.cloudinary,
];

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      load: configKeys,
      envFilePath: ['.env.local', '.env'],
    }),
  ],
  providers: configServices,
  exports: configServices,
})
export class AppConfigModule {}