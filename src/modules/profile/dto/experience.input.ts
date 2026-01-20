import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsDateString } from 'class-validator';

@InputType()
export class ExperienceInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  position: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  company: string;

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

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  responsibilities?: string;
}
