import { ObjectType, Field } from '@nestjs/graphql';
import { JobType } from './job-type.enum';
import { LocationType } from './location-type.enum';
import { PayFrequency } from './pay-frequency.enum';
import { Availability } from './availability.enum';
import { LanguageProficiency } from './language-proficiency.enum';

@ObjectType()
export class ValidationError {
  @Field()
  field: string;

  @Field()
  message: string;

  @Field()
  code: string;
}

@ObjectType()
export class EducationResponse {
  @Field()
  id: string;

  @Field()
  degreeOrProgram: string;

  @Field()
  institution: string;

  @Field()
  startDate: string;

  @Field({ nullable: true })
  endDate?: string;

  @Field()
  isCurrent: boolean;
}

@ObjectType()
export class ExperienceResponse {
  @Field()
  id: string;

  @Field()
  position: string;

  @Field()
  company: string;

  @Field()
  startDate: string;

  @Field({ nullable: true })
  endDate?: string;

  @Field()
  isCurrent: boolean;

  @Field({ nullable: true })
  responsibilities?: string;
}

@ObjectType()
export class LanguageResponse {
  @Field()
  id: string;

  @Field()
  languageName: string;

  @Field(() => LanguageProficiency)
  proficiencyLevel: LanguageProficiency;
}

@ObjectType()
export class TalentProfileResponse {
  @Field()
  id: string;

  @Field()
  fullname: string;

  @Field({ nullable: true })
  country?: string;

  @Field({ nullable: true })
  city?: string;

  @Field({ nullable: true })
  zipCode?: string;

  @Field({ nullable: true })
  photoUrl?: string;

  @Field({ nullable: true })
  location?: string;

  @Field(() => [String], { nullable: true })
  desiredRoles?: string[];

  @Field(() => [String], { nullable: true })
  skills?: string[];

  @Field(() => [JobType], { nullable: true })
  jobTypes?: JobType[];

  @Field(() => [LocationType], { nullable: true })
  locationTypes?: LocationType[];

  @Field({ nullable: true })
  openToRelocation?: boolean;

  @Field(() => Availability, { nullable: true })
  availability?: Availability;

  @Field(() => PayFrequency, { nullable: true })
  payFrequency?: PayFrequency;

  @Field({ nullable: true })
  payRateMin?: number; // in cents

  @Field({ nullable: true })
  payRateMax?: number; // in cents

  @Field(() => [EducationResponse], { nullable: true })
  education?: EducationResponse[];

  @Field(() => [ExperienceResponse], { nullable: true })
  experiences?: ExperienceResponse[];

  @Field(() => [LanguageResponse], { nullable: true })
  languages?: LanguageResponse[];
}

@ObjectType()
export class EmployerProfileResponse {
  @Field()
  id: string;

  @Field()
  fullname: string;

  @Field({ nullable: true })
  country?: string;

  @Field({ nullable: true })
  city?: string;

  @Field({ nullable: true })
  zipCode?: string;

  @Field({ nullable: true })
  photoUrl?: string;
}

@ObjectType()
export class ProfileStepResponse {
  @Field()
  success: boolean;

  @Field(() => TalentProfileResponse, { nullable: true })
  talentProfile?: TalentProfileResponse;

  @Field(() => EmployerProfileResponse, { nullable: true })
  employerProfile?: EmployerProfileResponse;

  @Field(() => [ValidationError])
  errors: ValidationError[];
}
