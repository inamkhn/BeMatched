import { InputType, Field } from '@nestjs/graphql';
import { IsOptional, IsArray, IsBoolean, IsEnum, IsNumber, Min, Max } from 'class-validator';
import { JobType } from './job-type.enum';
import { LocationType } from './location-type.enum';
import { PayFrequency } from './pay-frequency.enum';
import { Availability } from './availability.enum';

@InputType()
export class JobPreferencesInput {
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  desiredRoles?: string[];

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  skills?: string[];

  @Field(() => [JobType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(JobType, { each: true })
  jobTypes?: JobType[];

  @Field(() => [LocationType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(LocationType, { each: true })
  locationTypes?: LocationType[];

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  openToRelocation?: boolean;

  @Field(() => Availability, { nullable: true })
  @IsOptional()
  @IsEnum(Availability)
  availability?: Availability;

  @Field(() => PayFrequency, { nullable: true })
  @IsOptional()
  @IsEnum(PayFrequency)
  payFrequency?: PayFrequency;

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  payRateMin?: number; // Will be converted to cents in service

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000000) // Max $10,000 per hour/month/year
  payRateMax?: number; // Will be converted to cents in service
}
