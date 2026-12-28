import { Injectable } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { SecurityConfigService } from '../config/config.service';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

@Injectable()
export class EncryptionService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;
  private readonly ivLength = 16;
  private readonly tagLength = 16;

  constructor(private readonly securityConfig: SecurityConfigService) {}

  async encrypt(text: string): Promise<string> {
    const password = this.securityConfig.encryptionKey;
    const salt = randomBytes(16);
    const key = (await scryptAsync(password, salt, this.keyLength)) as Buffer;
    const iv = randomBytes(this.ivLength);
    const cipher = createCipheriv(this.algorithm, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(text, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([salt, iv, tag, encrypted]).toString('base64');
  }

  async decrypt(encryptedData: string): Promise<string> {
    const password = this.securityConfig.encryptionKey;
    const buffer = Buffer.from(encryptedData, 'base64');
    const salt = buffer.subarray(0, 16);
    const iv = buffer.subarray(16, 32);
    const tag = buffer.subarray(32, 48);
    const encrypted = buffer.subarray(48);
    const key = (await scryptAsync(password, salt, this.keyLength)) as Buffer;
    const decipher = createDecipheriv(this.algorithm, key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }
}
