import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import { LanguageProficiency } from './language-proficiency.enum';

@InputType()
export class LanguageInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  languageName: string; // e.g., "English", "Spanish", "French"

  @Field(() => LanguageProficiency)
  @IsEnum(LanguageProficiency)
  proficiencyLevel: LanguageProficiency;
}
