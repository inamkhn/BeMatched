import { registerEnumType } from '@nestjs/graphql';

export enum LanguageProficiency {
  BASIC = 'BASIC',
  CONVERSATIONAL = 'CONVERSATIONAL',
  FLUENT = 'FLUENT',
  NATIVE = 'NATIVE',
}

registerEnumType(LanguageProficiency, {
  name: 'LanguageProficiency',
  description: 'Language proficiency levels',
});
