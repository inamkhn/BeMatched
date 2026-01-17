import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class ResendOtpResponse {
  @Field()
  success: boolean;

  @Field()
  message: string;

  @Field(() => String, { nullable: true })
  sentTo?: string; // masked phone number
}
