import { InputType, Field } from '@nestjs/graphql';
import { IsEnum } from 'class-validator';
import { UserRole } from './user-role.enum';

@InputType()
export class SetRoleInput {
  @Field(() => UserRole)
  @IsEnum(UserRole)
  role: UserRole;
}
