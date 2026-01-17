import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';

@Injectable()
export class TwilioService {
  private client: Twilio | null = null;
  private fromNumber: string;

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    this.fromNumber = this.configService.get<string>('TWILIO_PHONE_NUMBER') || '';

    if (accountSid && authToken) {
      this.client = new Twilio(accountSid, authToken);
    }
  }

  async sendSMS(to: string, message: string): Promise<void> {
    if (!this.client) {
      console.log(`[DEV MODE] SMS to ${to}: ${message}`);
      return;
    }

    try {
      await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: to,
      });
      console.log(`SMS sent successfully to ${to}`);
    } catch (error) {
      console.error('Twilio SMS error:', error);
      throw new Error('Failed to send SMS');
    }
  }

  async sendOTP(phoneNumber: string, otpCode: string): Promise<void> {
    const message = `Your verification code is: ${otpCode}. Valid for 10 minutes.`;
    await this.sendSMS(phoneNumber, message);
  }
}
