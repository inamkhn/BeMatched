import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, IsString, IsOptional, ValidateIf } from 'class-validator';

@InputType()
export class ForgotPasswordInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsEmail()
  @ValidateIf((o) => !o.phoneNumber)
  email?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => !o.email)
  phoneNumber?: string;
}
