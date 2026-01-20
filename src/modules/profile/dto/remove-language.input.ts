import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty } from 'class-validator';

@InputType()
export class RemoveLanguageInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  languageId: string; // ID of the language record to remove
}
