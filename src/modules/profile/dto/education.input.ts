import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsDateString } from 'class-validator';

@InputType()
export class EducationInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  degreeOrProgram: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  institution: string;

  @Field()
  @IsDateString()
  startDate: string; // ISO date string

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endDate?: string; // ISO date string

  @Field({ defaultValue: false })
  @IsBoolean()
  isCurrent: boolean;
}
