import { Module } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { ProfileResolver } from './profile.resolver';
import { MuxWebhookController } from './webhooks/mux-webhook.controller';
import { WebhookTestController } from './webhooks/webhook-test.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { CloudinaryService } from '../../common/services/cloudinary.service';
import { MuxService } from '../../common/services/mux.service';
// Import the enums to register them with GraphQL
import './dto/user-role.enum';
import './dto/job-type.enum';
import './dto/location-type.enum';
import './dto/pay-frequency.enum';
import './dto/availability.enum';
import './dto/language-proficiency.enum';

@Module({
  imports: [PrismaModule],
  controllers: [MuxWebhookController, WebhookTestController],
  providers: [ProfileService, ProfileResolver, CloudinaryService, MuxService],
  exports: [ProfileService],
})
export class ProfileModule {}
