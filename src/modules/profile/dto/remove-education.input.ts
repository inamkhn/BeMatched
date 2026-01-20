import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty } from 'class-validator';

@InputType()
export class RemoveEducationInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  educationId: string; // ID of the education record to remove
}
