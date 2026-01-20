import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty } from 'class-validator';

@InputType()
export class RemoveExperienceInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  experienceId: string; // ID of the experience record to remove
}
