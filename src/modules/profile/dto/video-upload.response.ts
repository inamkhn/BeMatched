import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class VideoUploadResponse {
  @Field()
  uploadId: string;

  @Field()
  uploadUrl: string;

  @Field({ nullable: true })
  assetId?: string;
}

@ObjectType()
export class VideoStatusResponse {
  @Field()
  assetId: string;

  @Field()
  status: string; // 'preparing' | 'ready' | 'errored'

  @Field({ nullable: true })
  playbackId?: string;

  @Field({ nullable: true })
  playbackUrl?: string;

  @Field({ nullable: true })
  thumbnailUrl?: string;

  @Field({ nullable: true })
  duration?: number;

  @Field(() => [String], { nullable: true })
  errors?: string[];
}
