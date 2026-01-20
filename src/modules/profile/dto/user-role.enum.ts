import { registerEnumType } from '@nestjs/graphql';

export enum UserRole {
  TALENT = 'TALENT',
  EMPLOYER = 'EMPLOYER',
}

registerEnumType(UserRole, {
  name: 'UserRole',
  description: 'User role types',
});
