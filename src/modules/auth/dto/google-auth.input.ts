import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty } from 'class-validator';

@InputType()
export class GoogleAuthInput {
  @Field()
  @IsString()
  @IsNotEmpty({ message: 'Google ID token is required' })
  idToken: string;
}
