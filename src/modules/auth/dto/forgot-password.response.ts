import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class ForgotPasswordResponse {
  @Field()
  success: boolean;

  @Field()
  message: string;

  @Field(() => String, { nullable: true })
  sentTo?: string; // email or phone number (masked)
}
