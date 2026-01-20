import { registerEnumType } from '@nestjs/graphql';
import { LocationType } from '@prisma/client';

registerEnumType(LocationType, {
  name: 'LocationType',
  description: 'Location type options',
});

export { LocationType };
