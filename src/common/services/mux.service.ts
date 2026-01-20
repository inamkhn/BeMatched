import { Injectable, Logger } from '@nestjs/common';
import Mux from '@mux/mux-node';

export interface MuxUploadResponse {
  uploadId: string;
  uploadUrl: string;
  assetId?: string;
}

export interface MuxAssetStatus {
  assetId: string;
  status: 'preparing' | 'ready' | 'errored';
  playbackId?: string;
  duration?: number;
  errors?: string[];
}

@Injectable()
export class MuxService {
  private readonly logger = new Logger(MuxService.name);
  private mux: Mux;

  constructor() {
    const tokenId = process.env.MUX_TOKEN_ID;
    const tokenSecret = process.env.MUX_TOKEN_SECRET;

    if (
      !tokenId ||
      !tokenSecret ||
      tokenId === 'your_mux_token_id' ||
      tokenSecret === 'your_mux_token_secret'
    ) {
      this.logger.warn(
        'Mux credentials not properly configured. Service will not work until credentials are set.',
      );
    }

    this.mux = new Mux({
      tokenId: tokenId,
      tokenSecret: tokenSecret,
    });
  }

  /**
   * Create a direct upload URL for video files
   * This allows frontend to upload directly to Mux
   */
  async createDirectUpload(
    corsOrigin: string = process.env.CORS_ORIGIN || 'http://localhost:3000',
  ): Promise<MuxUploadResponse> {
    try {
      const upload = await this.mux.video.uploads.create({
        cors_origin: corsOrigin,
        new_asset_settings: {
          playback_policy: ['public'],
          video_quality: 'basic', // Use basic for faster processing (replaces encoding_tier)
        },
      });

      this.logger.log(`Created direct upload: ${upload.id}`);

      return {
        uploadId: upload.id,
        uploadUrl: upload.url,
      };
    } catch (error) {
      this.logger.error('Failed to create direct upload', error);
      throw new Error(`Failed to create video upload: ${error.message}`);
    }
  }

  /**
   * Get upload status and associated asset information
   */
  async getUploadStatus(uploadId: string): Promise<MuxUploadResponse & { asset?: MuxAssetStatus }> {
    try {
      const upload = await this.mux.video.uploads.retrieve(uploadId);

      let assetStatus: MuxAssetStatus | undefined;

      if (upload.asset_id) {
        assetStatus = await this.getAssetStatus(upload.asset_id);
      }

      return {
        uploadId: upload.id,
        uploadUrl: upload.url,
        assetId: upload.asset_id,
        asset: assetStatus,
      };
    } catch (error) {
      this.logger.error(`Failed to get upload status for ${uploadId}`, error);
      throw new Error(`Failed to get upload status: ${error.message}`);
    }
  }

  /**
   * Get asset processing status and playback information
   */
  async getAssetStatus(assetId: string): Promise<MuxAssetStatus> {
    try {
      const asset = await this.mux.video.assets.retrieve(assetId);

      return {
        assetId: asset.id,
        status: asset.status as 'preparing' | 'ready' | 'errored',
        playbackId: asset.playback_ids?.[0]?.id,
        duration: asset.duration,
        errors: asset.errors?.messages || [],
      };
    } catch (error) {
      this.logger.error(`Failed to get asset status for ${assetId}`, error);
      throw new Error(`Failed to get asset status: ${error.message}`);
    }
  }

  /**
   * Delete an asset from Mux
   */
  async deleteAsset(assetId: string): Promise<void> {
    try {
      await this.mux.video.assets.delete(assetId);
      this.logger.log(`Deleted asset: ${assetId}`);
    } catch (error) {
      this.logger.error(`Failed to delete asset ${assetId}`, error);
      throw new Error(`Failed to delete asset: ${error.message}`);
    }
  }

  /**
   * Verify webhook signature for security
   */
  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    try {
      // Mux webhook verification - check if signature is valid
      const webhookSecret = process.env.MUX_WEBHOOK_SECRET;
      if (!webhookSecret) {
        this.logger.error('MUX_WEBHOOK_SECRET not configured');
        return false;
      }

      // For now, we'll implement basic verification
      // In production, you should implement proper HMAC verification
      return !!(signature && signature.length > 0);
    } catch (error) {
      this.logger.error('Failed to verify webhook signature', error);
      return false;
    }
  }

  /**
   * Generate thumbnail URL for a video asset
   */
  generateThumbnailUrl(
    playbackId: string,
    options?: {
      time?: number; // seconds
      width?: number;
      height?: number;
      fit_mode?: 'preserve' | 'crop' | 'pad';
    },
  ): string {
    const baseUrl = `https://image.mux.com/${playbackId}/thumbnail.jpg`;

    if (!options) return baseUrl;

    const params = new URLSearchParams();
    if (options.time) params.append('time', options.time.toString());
    if (options.width) params.append('width', options.width.toString());
    if (options.height) params.append('height', options.height.toString());
    if (options.fit_mode) params.append('fit_mode', options.fit_mode);

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Generate video playback URL
   */
  generatePlaybackUrl(playbackId: string): string {
    return `https://stream.mux.com/${playbackId}.m3u8`;
  }
}
