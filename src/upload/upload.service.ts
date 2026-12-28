import {
  Injectable,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { CloudinaryConfigService } from '../config/config.service';
import { bufferToStream } from './buffer-to-stream';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(private readonly cloudinaryConfig: CloudinaryConfigService) {
    cloudinary.config({
      cloud_name: cloudinaryConfig.cloudName,
      api_key: cloudinaryConfig.apiKey,
      api_secret: cloudinaryConfig.apiSecret,
      secure: true,
    });
  }

  async uploadImage(file: Express.Multer.File, folder: string): Promise<string> {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException('Type de fichier non autorisé');
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('Fichier trop volumineux (max 10 Mo)');
    }

    try {
      const result = await this.uploadStream(file, folder);
      return result.secure_url;
    } catch (error) {
      this.logger.error('Erreur upload Cloudinary', error);
      throw new BadRequestException('Échec de l\'upload');
    }
  }

  async uploadVoice(file: Express.Multer.File, folder: string): Promise<string> {
    const allowedMimes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];
    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException('Type de fichier audio non autorisé');
    }

    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('Fichier audio trop volumineux (max 20 Mo)');
    }

    try {
      const result = await this.uploadStream(file, folder, 'video');
      return result.secure_url;
    } catch (error) {
      this.logger.error('Erreur upload vocal', error);
      throw new BadRequestException('Échec de l\'upload vocal');
    }
  }

  private uploadStream(
    file: Express.Multer.File,
    folder: string,
    resourceType: 'image' | 'video' = 'image',
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          transformation: [
            { quality: 'auto:good' },
            { fetch_format: 'auto' },
          ],
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result!);
          }
        },
      );
      bufferToStream(file.buffer).pipe(uploadStream);
    });
  }
}
