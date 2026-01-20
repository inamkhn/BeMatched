import { Resolver, Mutation, Args, Context, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GraphQLUpload, FileUpload } from 'graphql-upload-ts';
import { ProfileService } from './profile.service';
import { SetRoleInput } from './dto/set-role.input';
import { BasicInfoInput } from './dto/basic-info.input';
import { JobPreferencesInput } from './dto/job-preferences.input';
import { EducationInput } from './dto/education.input';
import { ExperienceInput } from './dto/experience.input';
import { LanguageInput } from './dto/language.input';
import { RemoveEducationInput } from './dto/remove-education.input';
import { RemoveExperienceInput } from './dto/remove-experience.input';
import { RemoveLanguageInput } from './dto/remove-language.input';
import { VideoUploadInput } from './dto/video-upload.input';
import { ProfileStepResponse } from './dto/profile-step.response';
import { VideoUploadResponse, VideoStatusResponse } from './dto/video-upload.response';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Resolver()
export class ProfileResolver {
  constructor(private profileService: ProfileService) {}

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async setUserRole(
    @Args('input') input: SetRoleInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.setUserRole(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @Args('input') input: BasicInfoInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.updateProfile(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async updateJobPreferences(
    @Args('input') input: JobPreferencesInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.updateJobPreferences(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async uploadAndUpdateProfileImage(
    @Args({ name: 'file', type: () => GraphQLUpload }) file: FileUpload,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.uploadAndUpdateProfileImage(userId, file);
  }

  @Mutation(() => String)
  @UseGuards(JwtAuthGuard)
  async uploadProfileImage(
    @Args({ name: 'file', type: () => GraphQLUpload }) file: FileUpload,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<string> {
    const userId = context.req.user.userId;
    const result = await this.profileService.uploadProfileImage(userId, file);
    return result.photoUrl;
  }

  // ===== VIDEO UPLOAD RESOLVERS =====

  @Mutation(() => VideoUploadResponse)
  @UseGuards(JwtAuthGuard)
  async createVideoUpload(
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<VideoUploadResponse> {
    const userId = context.req.user.userId;
    return this.profileService.createVideoUpload(userId);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async updateVideoUpload(
    @Args('input') input: VideoUploadInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.updateVideoUpload(userId, input);
  }

  @Query(() => VideoStatusResponse, { nullable: true })
  @UseGuards(JwtAuthGuard)
  async getVideoStatus(
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<VideoStatusResponse | null> {
    const userId = context.req.user.userId;
    return this.profileService.getVideoStatus(userId);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async deleteVideo(
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.deleteVideo(userId);
  }

  // ===== EDUCATION RESOLVERS =====

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async addEducation(
    @Args('input') input: EducationInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.addEducation(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async removeEducation(
    @Args('input') input: RemoveEducationInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.removeEducation(userId, input);
  }

  // ===== EXPERIENCE RESOLVERS =====

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async addExperience(
    @Args('input') input: ExperienceInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.addExperience(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async removeExperience(
    @Args('input') input: RemoveExperienceInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.removeExperience(userId, input);
  }

  // ===== LANGUAGE RESOLVERS =====

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async addLanguage(
    @Args('input') input: LanguageInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.addLanguage(userId, input);
  }

  @Mutation(() => ProfileStepResponse)
  @UseGuards(JwtAuthGuard)
  async removeLanguage(
    @Args('input') input: RemoveLanguageInput,
    @Context() context: { req: { user: { userId: string } } },
  ): Promise<ProfileStepResponse> {
    const userId = context.req.user.userId;
    return this.profileService.removeLanguage(userId, input);
  }
}
