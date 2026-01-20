import { Controller, Post, Body, Headers, Logger, HttpCode, HttpStatus } from '@nestjs/common';
import { MuxService } from '../../../common/services/mux.service';
import { PrismaService } from '../../../prisma/prisma.service';

interface MuxWebhookEvent {
  type: string;
  object: {
    type: string;
    id: string;
  };
  id: string;
  environment: {
    name: string;
    id: string;
  };
  data: {
    id: string;
    status?: string;
    playback_ids?: Array<{
      id: string;
      policy: string;
    }>;
    duration?: number;
    errors?: {
      messages: string[];
    };
  };
  created_at: string;
}

@Controller('webhooks/mux')
export class MuxWebhookController {
  private readonly logger = new Logger(MuxWebhookController.name);

  constructor(
    private muxService: MuxService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() event: MuxWebhookEvent,
    @Headers('mux-signature') signature: string,
  ): Promise<{ received: boolean }> {
    try {
      // Verify webhook signature for security
      const isValid = this.muxService.verifyWebhookSignature(JSON.stringify(event), signature);

      if (!isValid) {
        this.logger.warn(`Invalid webhook signature for event ${event.id}`);
        return { received: false };
      }

      // Handle different webhook events
      switch (event.type) {
        case 'video.asset.ready':
          await this.handleAssetReady(event);
          break;
        case 'video.asset.errored':
          await this.handleAssetErrored(event);
          break;
        case 'video.upload.asset_created':
          await this.handleUploadAssetCreated(event);
          break;
        case 'video.upload.cancelled':
          await this.handleUploadCancelled(event);
          break;
        case 'video.upload.errored':
          await this.handleUploadErrored(event);
          break;
        default:
          this.logger.warn(`Unhandled webhook event type: ${event.type}`);
      }

      return { received: true };
    } catch (error) {
      this.logger.error(`Error processing webhook ${event.id}:`, error);
      return { received: false };
    }
  }

  private async handleAssetReady(event: MuxWebhookEvent): Promise<void> {
    try {
      const assetId = event.data.id;
      const playbackId = event.data.playback_ids?.[0]?.id;
      const duration = event.data.duration;

      if (!playbackId) {
        this.logger.warn(`Asset ${assetId} ready but no playback ID found`);
        return;
      }

      // Generate URLs
      const playbackUrl = this.muxService.generatePlaybackUrl(playbackId);
      const thumbnailUrl = this.muxService.generateThumbnailUrl(playbackId);

      // Update talent profile with ready video information
      const updatedProfile = await this.prisma.talentProfile.updateMany({
        where: { muxAssetId: assetId },
        data: {
          muxPlaybackId: playbackId,
          matchletUrl: playbackUrl,
          matchletThumbnailUrl: thumbnailUrl,
          matchletDuration: duration ? Math.round(duration) : undefined,
          matchletVerified: true,
        },
      });

      this.logger.log(
        `Video asset ${assetId} processed successfully for ${updatedProfile.count} profiles`,
      );

      if (updatedProfile.count === 0) {
        this.logger.warn(`No talent profiles found with asset ID ${assetId}`);
      }
    } catch (error) {
      this.logger.error(`Error handling asset ready for ${event.data.id}`, error);
    }
  }

  private async handleAssetErrored(event: MuxWebhookEvent): Promise<void> {
    try {
      const assetId = event.data.id;
      const errors = event.data.errors?.messages || ['Unknown error'];

      this.logger.error(`Asset ${assetId} processing failed: ${errors.join(', ')}`);

      // Update the profile to indicate the error
      const updatedProfile = await this.prisma.talentProfile.updateMany({
        where: { muxAssetId: assetId },
        data: {
          matchletVerified: false,
        },
      });

      if (updatedProfile.count > 0) {
        this.logger.log(`Marked video as failed for ${updatedProfile.count} profiles`);
      }
    } catch (error) {
      this.logger.error(`Error handling asset error for ${event.data.id}`, error);
    }
  }

  private async handleUploadAssetCreated(event: MuxWebhookEvent): Promise<void> {
    try {
      // Asset created but not ready yet - waiting for processing
    } catch (error) {
      this.logger.error(`Error handling upload asset created for ${event.data.id}`, error);
    }
  }

  private async handleUploadCancelled(event: MuxWebhookEvent): Promise<void> {
    try {
      const assetId = event.data.id;
      this.logger.warn(`Upload cancelled for asset ${assetId}`);
    } catch (error) {
      this.logger.error(`Error handling upload cancelled for ${event.data.id}`, error);
    }
  }

  private async handleUploadErrored(event: MuxWebhookEvent): Promise<void> {
    try {
      const assetId = event.data.id;
      const errors = event.data.errors?.messages || ['Unknown error'];

      this.logger.error(`Upload failed for asset ${assetId}: ${errors.join(', ')}`);
    } catch (error) {
      this.logger.error(`Error handling upload error for ${event.data.id}`, error);
    }
  }
}
