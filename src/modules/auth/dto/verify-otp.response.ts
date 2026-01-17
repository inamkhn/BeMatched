import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class VerifyOtpResponse {
  @Field()
  success: boolean;

  @Field()
  message: string;

  @Field(() => String, { nullable: true })
  accessToken?: string;

  @Field(() => String, { nullable: true })
  refreshToken?: string;
}
