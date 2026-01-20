import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

export interface FileUpload {
  filename: string;
  mimetype: string;
  encoding: string;
  createReadStream: () => Readable;
}

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  width?: number;
  height?: number;
  resource_type: 'image';
  format: string;
  bytes: number;
}

@Injectable()
export class CloudinaryService {
  constructor(private configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  async uploadImage(
    file: FileUpload,
    folder: string = 'profile-photos',
  ): Promise<CloudinaryUploadResult> {
    // Validate image file
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('File must be an image');
    }

    const allowedFormats = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedFormats.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: folder,
          resource_type: 'image',
          transformation: [
            { width: 500, height: 500, crop: 'fill', gravity: 'face' }, // Square crop focused on face
            { quality: 'auto', fetch_format: 'auto' }, // Automatic optimization
          ],
          allowed_formats: ['jpg', 'png', 'webp'],
          max_bytes: 5 * 1024 * 1024, // 5MB limit
        },
        (error, result) => {
          if (error) {
            reject(new BadRequestException(`Image upload failed: ${error.message}`));
          } else {
            resolve(result as CloudinaryUploadResult);
          }
        },
      );

      file.createReadStream().pipe(uploadStream);
    });
  }

  async deleteFile(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error('Failed to delete file from Cloudinary:', error);
    }
  }

  // Generate optimized image URL
  generateOptimizedImageUrl(publicId: string, width?: number, height?: number): string {
    return cloudinary.url(publicId, {
      resource_type: 'image',
      transformation: [
        ...(width && height ? [{ width, height, crop: 'fill' }] : []),
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
  }
}
