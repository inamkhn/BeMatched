import { registerEnumType } from '@nestjs/graphql';

export enum Availability {
  IMMEDIATE = 'IMMEDIATE',
  ONE_TO_TWO_WEEKS = 'ONE_TO_TWO_WEEKS',
  ONE_MONTH = 'ONE_MONTH',
}

registerEnumType(Availability, {
  name: 'Availability',
  description: 'Availability options for when talent can start working',
});
