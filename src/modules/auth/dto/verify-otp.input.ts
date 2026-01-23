import { InputType, Field, registerEnumType } from '@nestjs/graphql';
import { IsString, Length, IsEmail, IsEnum } from 'class-validator';

export enum OtpType {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
}

registerEnumType(OtpType, {
  name: 'OtpType',
  description: 'The type of OTP verification',
});

@InputType()
export class VerifyOtpInput {
  @Field()
  @IsEmail()
  email: string;

  @Field()
  @IsString()
  @Length(4, 4, { message: 'OTP must be 4 digits' })
  otpCode: string;

  @Field(() => OtpType)
  @IsEnum(OtpType)
  type: OtpType;
}
