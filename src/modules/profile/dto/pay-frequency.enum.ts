import { registerEnumType } from '@nestjs/graphql';
import { PayFrequency } from '@prisma/client';

registerEnumType(PayFrequency, {
  name: 'PayFrequency',
  description: 'Pay frequency options',
});

export { PayFrequency };
