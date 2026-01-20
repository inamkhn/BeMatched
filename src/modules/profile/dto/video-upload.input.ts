import { InputType, Field } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';

@InputType()
export class VideoUploadInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  muxUploadId: string; // Required for updating after upload completion
}
