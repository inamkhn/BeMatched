import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  UserRole as PrismaUserRole,
  LanguageProficiency as PrismaLanguageProficiency,
  Availability as PrismaAvailability,
  JobType as PrismaJobType,
  LocationType as PrismaLocationType,
  PayFrequency as PrismaPayFrequency,
} from '@prisma/client';
import { FileUpload } from 'graphql-upload-ts';
import { JobType } from './dto/job-type.enum';
import { LocationType } from './dto/location-type.enum';
import { PayFrequency } from './dto/pay-frequency.enum';
import { Availability } from './dto/availability.enum';
import { LanguageProficiency } from './dto/language-proficiency.enum';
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
import {
  ProfileStepResponse,
  TalentProfileResponse,
  EmployerProfileResponse,
} from './dto/profile-step.response';
import { VideoUploadResponse, VideoStatusResponse } from './dto/video-upload.response';
import { CloudinaryService } from '../../common/services/cloudinary.service';
import { MuxService } from '../../common/services/mux.service';

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private cloudinaryService: CloudinaryService,
    private muxService: MuxService,
  ) {}

  async setUserRole(userId: string, input: SetRoleInput): Promise<ProfileStepResponse> {
    try {
      // Convert GraphQL enum to Prisma enum
      const prismaRole = input.role as PrismaUserRole;

      // 1. Find the user
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          talentProfile: true,
          employerProfile: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // 2. Check if user already has the same role and profile
      if (user.role && user.role === prismaRole) {
        // Role already set to the same value - return existing profile
        if (prismaRole === PrismaUserRole.TALENT && user.talentProfile) {
          return {
            success: true,
            talentProfile: this.mapTalentProfileResponse(user.talentProfile),
            errors: [],
          };
        }
        if (prismaRole === PrismaUserRole.EMPLOYER && user.employerProfile) {
          return {
            success: true,
            employerProfile: this.mapEmployerProfileResponse(user.employerProfile),
            errors: [],
          };
        }
      }

      // 3. Update user role (allow role changes)
      await this.prisma.user.update({
        where: { id: userId },
        data: { role: prismaRole },
      });

      // 4. Create appropriate profile based on role
      if (prismaRole === PrismaUserRole.TALENT) {
        // Create or reuse TalentProfile
        let talentProfile = user.talentProfile;

        if (!talentProfile) {
          talentProfile = await this.prisma.talentProfile.create({
            data: {
              userId: userId,
              fullname: `${user.firstName} ${user.lastName}`, // Pre-fill from User
            },
          });
        }

        return {
          success: true,
          talentProfile: this.mapTalentProfileResponse(talentProfile),
          errors: [],
        };
      } else if (prismaRole === PrismaUserRole.EMPLOYER) {
        // Create or reuse EmployerProfile
        let employerProfile = user.employerProfile;

        if (!employerProfile) {
          employerProfile = await this.prisma.employerProfile.create({
            data: {
              userId: userId,
              fullname: `${user.firstName} ${user.lastName}`, // Pre-fill from User
            },
          });
        }

        return {
          success: true,
          employerProfile: this.mapEmployerProfileResponse(employerProfile),
          errors: [],
        };
      }

      return {
        success: true,
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to set user role',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  async updateProfile(userId: string, input: BasicInfoInput): Promise<ProfileStepResponse> {
    try {
      // 1. Find user with both profiles
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          talentProfile: true,
          employerProfile: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.role) {
        return {
          success: false,
          errors: [
            {
              field: 'role',
              message: 'User role not set. Please set your role first.',
              code: 'ROLE_NOT_SET',
            },
          ],
        };
      }

      // 2. Prepare update data for basic profile fields only
      const updateData: {
        fullname?: string;
        country?: string;
        city?: string;
        zipCode?: string;
        photoUrl?: string;
      } = {
        fullname: input.fullname,
        country: input.country,
        city: input.city,
        zipCode: input.zipCode,
        photoUrl: input.photoUrl,
      };

      // Remove undefined values
      const cleanedUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([, value]) => value !== undefined),
      );

      // 3. Update based on user role
      if (user.role === 'TALENT') {
        if (!user.talentProfile) {
          return {
            success: false,
            errors: [
              {
                field: 'profile',
                message: 'Talent profile not found. Please set your role first.',
                code: 'PROFILE_NOT_FOUND',
              },
            ],
          };
        }

        const updatedProfile = await this.prisma.talentProfile.update({
          where: { userId: userId },
          data: cleanedUpdateData,
        });

        return {
          success: true,
          talentProfile: this.mapTalentProfileResponse(updatedProfile),
          errors: [],
        };
      } else if (user.role === 'EMPLOYER') {
        if (!user.employerProfile) {
          return {
            success: false,
            errors: [
              {
                field: 'profile',
                message: 'Employer profile not found. Please set your role first.',
                code: 'PROFILE_NOT_FOUND',
              },
            ],
          };
        }

        const updatedProfile = await this.prisma.employerProfile.update({
          where: { userId: userId },
          data: cleanedUpdateData,
        });

        return {
          success: true,
          employerProfile: this.mapEmployerProfileResponse(updatedProfile),
          errors: [],
        };
      }

      return {
        success: false,
        errors: [
          {
            field: 'role',
            message: 'Invalid user role',
            code: 'INVALID_ROLE',
          },
        ],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to update profile info',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  async updateJobPreferences(
    userId: string,
    input: JobPreferencesInput,
  ): Promise<ProfileStepResponse> {
    try {
      // 1. Find user with talent profile
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          talentProfile: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found. Please set your role first.',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // 2. Prepare update data for job preferences
      const updateData: {
        desiredRoles?: string[];
        skills?: string[];
        jobTypes?: JobType[];
        locationTypes?: LocationType[];
        openToRelocation?: boolean;
        availability?: Availability;
        payFrequency?: PayFrequency;
        payRateMin?: number;
        payRateMax?: number;
      } = {};

      // Only update fields that are provided
      if (input.desiredRoles !== undefined) updateData.desiredRoles = input.desiredRoles;
      if (input.skills !== undefined) updateData.skills = input.skills;
      if (input.jobTypes !== undefined) updateData.jobTypes = input.jobTypes;
      if (input.locationTypes !== undefined) updateData.locationTypes = input.locationTypes;
      if (input.openToRelocation !== undefined)
        updateData.openToRelocation = input.openToRelocation;
      if (input.availability !== undefined) updateData.availability = input.availability;
      if (input.payFrequency !== undefined) updateData.payFrequency = input.payFrequency;

      // Convert pay rates from dollars to cents
      if (input.payRateMin !== undefined) {
        updateData.payRateMin = Math.round(input.payRateMin * 100);
      }
      if (input.payRateMax !== undefined) {
        updateData.payRateMax = Math.round(input.payRateMax * 100);
      }

      // 3. Update talent profile
      const updatedProfile = await this.prisma.talentProfile.update({
        where: { userId: userId },
        data: updateData,
        include: {
          education: true,
          experiences: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to update job preferences',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  /**
   * Upload profile image using Cloudinary
   */
  async uploadProfileImage(userId: string, file: FileUpload): Promise<{ photoUrl: string }> {
    try {
      // Upload image to Cloudinary
      const uploadResult = await this.cloudinaryService.uploadImage(file, 'profile-photos');

      return {
        photoUrl: uploadResult.secure_url,
      };
    } catch (error) {
      throw new Error(`Failed to upload profile image: ${error.message}`);
    }
  }

  /**
   * Upload profile image and update user profile
   */
  async uploadAndUpdateProfileImage(
    userId: string,
    file: FileUpload,
  ): Promise<ProfileStepResponse> {
    try {
      // 1. Find user with profiles
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          talentProfile: true,
          employerProfile: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.role) {
        return {
          success: false,
          errors: [
            {
              field: 'role',
              message: 'User role not set. Please set your role first.',
              code: 'ROLE_NOT_SET',
            },
          ],
        };
      }

      // 2. Upload image to Cloudinary
      const uploadResult = await this.cloudinaryService.uploadImage(file, 'profile-photos');

      // 3. Get old photo URL to delete later
      let oldPhotoUrl: string | null = null;
      if (user.role === 'TALENT' && user.talentProfile?.photoUrl) {
        oldPhotoUrl = user.talentProfile.photoUrl;
      } else if (user.role === 'EMPLOYER' && user.employerProfile?.photoUrl) {
        oldPhotoUrl = user.employerProfile.photoUrl;
      }

      // 4. Update profile based on user role
      if (user.role === 'TALENT' && user.talentProfile) {
        const updatedProfile = await this.prisma.talentProfile.update({
          where: { userId: userId },
          data: { photoUrl: uploadResult.secure_url },
        });

        // Delete old image if exists
        if (oldPhotoUrl) {
          const publicId = this.extractPublicIdFromUrl(oldPhotoUrl);
          if (publicId) {
            await this.cloudinaryService.deleteFile(publicId);
          }
        }

        return {
          success: true,
          talentProfile: this.mapTalentProfileResponse(updatedProfile),
          errors: [],
        };
      } else if (user.role === 'EMPLOYER' && user.employerProfile) {
        const updatedProfile = await this.prisma.employerProfile.update({
          where: { userId: userId },
          data: { photoUrl: uploadResult.secure_url },
        });

        // Delete old image if exists
        if (oldPhotoUrl) {
          const publicId = this.extractPublicIdFromUrl(oldPhotoUrl);
          if (publicId) {
            await this.cloudinaryService.deleteFile(publicId);
          }
        }

        return {
          success: true,
          employerProfile: this.mapEmployerProfileResponse(updatedProfile),
          errors: [],
        };
      }

      return {
        success: false,
        errors: [
          {
            field: 'profile',
            message: 'Profile not found. Please set your role first.',
            code: 'PROFILE_NOT_FOUND',
          },
        ],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to upload and update profile image',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  private extractPublicIdFromUrl(url: string): string | null {
    try {
      // Extract public_id from Cloudinary URL
      // Example: https://res.cloudinary.com/demo/image/upload/v1234567890/profile-photos/user123/abc123.jpg
      const matches = url.match(/\/v\d+\/(.+)\.[^.]+$/);
      return matches ? matches[1] : null;
    } catch {
      return null;
    }
  }

  private mapTalentProfileResponse(talentProfile: {
    id: string;
    fullname: string;
    country: string | null;
    city: string | null;
    zipCode: string | null;
    photoUrl: string | null;
    location?: string | null;
    desiredRoles?: string[];
    skills?: string[];
    jobTypes?: PrismaJobType[];
    locationTypes?: PrismaLocationType[];
    openToRelocation?: boolean;
    availability?: PrismaAvailability | null;
    payFrequency?: PrismaPayFrequency | null;
    payRateMin?: number | null;
    payRateMax?: number | null;
    education?: Array<{
      id: string;
      degreeOrProgram: string;
      institution: string;
      startDate: Date;
      endDate: Date | null;
      isCurrent: boolean;
    }>;
    experiences?: Array<{
      id: string;
      position: string;
      company: string;
      startDate: Date;
      endDate: Date | null;
      isCurrent: boolean;
      responsibilities: string | null;
    }>;
    languages?: Array<{
      id: string;
      languageName: string;
      proficiencyLevel: PrismaLanguageProficiency;
    }>;
  }): TalentProfileResponse {
    return {
      id: talentProfile.id,
      fullname: talentProfile.fullname,
      country: talentProfile.country || undefined,
      city: talentProfile.city || undefined,
      zipCode: talentProfile.zipCode || undefined,
      photoUrl: talentProfile.photoUrl || undefined,
      location: talentProfile.location || undefined,
      desiredRoles: talentProfile.desiredRoles || [],
      skills: talentProfile.skills || [],
      jobTypes: (talentProfile.jobTypes as JobType[]) || [],
      locationTypes: (talentProfile.locationTypes as LocationType[]) || [],
      openToRelocation: talentProfile.openToRelocation || false,
      availability: (talentProfile.availability as Availability) || undefined,
      payFrequency: (talentProfile.payFrequency as PayFrequency) || undefined,
      payRateMin: talentProfile.payRateMin ? talentProfile.payRateMin / 100 : undefined,
      payRateMax: talentProfile.payRateMax ? talentProfile.payRateMax / 100 : undefined,
      education:
        talentProfile.education?.map((edu) => ({
          id: edu.id,
          degreeOrProgram: edu.degreeOrProgram,
          institution: edu.institution,
          startDate: edu.startDate.toISOString(),
          endDate: edu.endDate?.toISOString() || undefined,
          isCurrent: edu.isCurrent,
        })) || [],
      experiences:
        talentProfile.experiences?.map((exp) => ({
          id: exp.id,
          position: exp.position,
          company: exp.company,
          startDate: exp.startDate.toISOString(),
          endDate: exp.endDate?.toISOString() || undefined,
          isCurrent: exp.isCurrent,
          responsibilities: exp.responsibilities || undefined,
        })) || [],
      languages:
        talentProfile.languages?.map((lang) => ({
          id: lang.id,
          languageName: lang.languageName,
          proficiencyLevel: lang.proficiencyLevel as LanguageProficiency,
        })) || [],
    };
  }

  private mapEmployerProfileResponse(employerProfile: {
    id: string;
    fullname: string;
    country: string | null;
    city: string | null;
    zipCode: string | null;
    photoUrl: string | null;
  }): EmployerProfileResponse {
    return {
      id: employerProfile.id,
      fullname: employerProfile.fullname,
      country: employerProfile.country || undefined,
      city: employerProfile.city || undefined,
      zipCode: employerProfile.zipCode || undefined,
      photoUrl: employerProfile.photoUrl || undefined,
    };
  }

  // ===== VIDEO UPLOAD METHODS =====

  /**
   * Create a new video upload URL for direct upload to Mux
   */
  async createVideoUpload(userId: string): Promise<VideoUploadResponse> {
    try {
      // 1. Find user and talent profile
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.talentProfile) {
        throw new NotFoundException('Talent profile not found. Please set your role first.');
      }

      // 2. Delete existing video if it exists
      if (user.talentProfile.muxAssetId) {
        try {
          await this.muxService.deleteAsset(user.talentProfile.muxAssetId);
        } catch (error) {
          // Log but don't fail if deletion fails
          console.warn(`Failed to delete existing asset: ${error.message}`);
        }
      }

      // 3. Create new upload URL
      const upload = await this.muxService.createDirectUpload();

      // 4. Store upload ID in profile
      await this.prisma.talentProfile.update({
        where: { userId: userId },
        data: {
          muxUploadId: upload.uploadId,
          muxAssetId: null, // Clear previous asset
          muxPlaybackId: null,
          matchletUrl: null,
          matchletThumbnailUrl: null,
          matchletDuration: null,
          matchletVerified: false,
        },
      });

      return {
        uploadId: upload.uploadId,
        uploadUrl: upload.uploadUrl,
      };
    } catch (error) {
      throw new Error(`Failed to create video upload: ${error.message}`);
    }
  }

  /**
   * Update video upload after completion
   */
  async updateVideoUpload(userId: string, input: VideoUploadInput): Promise<ProfileStepResponse> {
    try {
      // 1. Find user and talent profile
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found. Please set your role first.',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // 2. Verify the upload ID matches
      if (user.talentProfile.muxUploadId !== input.muxUploadId) {
        return {
          success: false,
          errors: [
            {
              field: 'muxUploadId',
              message: 'Invalid upload ID',
              code: 'INVALID_UPLOAD_ID',
            },
          ],
        };
      }

      // 3. Get upload status from Mux
      const uploadStatus = await this.muxService.getUploadStatus(input.muxUploadId);

      // 4. Update profile with asset information
      const updatedProfile = await this.prisma.talentProfile.update({
        where: { userId: userId },
        data: {
          muxAssetId: uploadStatus.assetId || null,
        },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to update video upload',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  /**
   * Get video status for a user
   */
  async getVideoStatus(userId: string): Promise<VideoStatusResponse | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile?.muxAssetId) {
        return null;
      }

      const assetStatus = await this.muxService.getAssetStatus(user.talentProfile.muxAssetId);

      return {
        assetId: assetStatus.assetId,
        status: assetStatus.status,
        playbackId: assetStatus.playbackId,
        playbackUrl: assetStatus.playbackId
          ? this.muxService.generatePlaybackUrl(assetStatus.playbackId)
          : undefined,
        thumbnailUrl: assetStatus.playbackId
          ? this.muxService.generateThumbnailUrl(assetStatus.playbackId)
          : undefined,
        duration: assetStatus.duration,
        errors: assetStatus.errors,
      };
    } catch (error) {
      throw new Error(`Failed to get video status: ${error.message}`);
    }
  }

  /**
   * Delete user's video
   */
  async deleteVideo(userId: string): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Delete from Mux if asset exists
      if (user.talentProfile.muxAssetId) {
        try {
          await this.muxService.deleteAsset(user.talentProfile.muxAssetId);
        } catch (error) {
          console.warn(`Failed to delete Mux asset: ${error.message}`);
        }
      }

      // Clear video data from profile
      const updatedProfile = await this.prisma.talentProfile.update({
        where: { userId: userId },
        data: {
          muxUploadId: null,
          muxAssetId: null,
          muxPlaybackId: null,
          matchletUrl: null,
          matchletThumbnailUrl: null,
          matchletDuration: null,
          matchletVerified: false,
        },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to delete video',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  // ===== EDUCATION METHODS =====

  /**
   * Add education to talent profile
   */
  async addEducation(userId: string, input: EducationInput): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found. Please set your role first.',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Create education record
      await this.prisma.education.create({
        data: {
          talentProfileId: user.talentProfile.id,
          degreeOrProgram: input.degreeOrProgram,
          institution: input.institution,
          startDate: new Date(input.startDate),
          endDate: input.endDate ? new Date(input.endDate) : null,
          isCurrent: input.isCurrent,
        },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to add education',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  /**
   * Remove education from talent profile
   */
  async removeEducation(userId: string, input: RemoveEducationInput): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Verify education belongs to this user
      const education = await this.prisma.education.findFirst({
        where: {
          id: input.educationId,
          talentProfileId: user.talentProfile.id,
        },
      });

      if (!education) {
        return {
          success: false,
          errors: [
            {
              field: 'educationId',
              message: 'Education record not found',
              code: 'EDUCATION_NOT_FOUND',
            },
          ],
        };
      }

      // Delete education record
      await this.prisma.education.delete({
        where: { id: input.educationId },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to remove education',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  // ===== EXPERIENCE METHODS =====

  /**
   * Add experience to talent profile
   */
  async addExperience(userId: string, input: ExperienceInput): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found. Please set your role first.',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Create experience record
      await this.prisma.experience.create({
        data: {
          talentProfileId: user.talentProfile.id,
          position: input.position,
          company: input.company,
          startDate: new Date(input.startDate),
          endDate: input.endDate ? new Date(input.endDate) : null,
          isCurrent: input.isCurrent,
          responsibilities: input.responsibilities,
        },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to add experience',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  /**
   * Remove experience from talent profile
   */
  async removeExperience(
    userId: string,
    input: RemoveExperienceInput,
  ): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Verify experience belongs to this user
      const experience = await this.prisma.experience.findFirst({
        where: {
          id: input.experienceId,
          talentProfileId: user.talentProfile.id,
        },
      });

      if (!experience) {
        return {
          success: false,
          errors: [
            {
              field: 'experienceId',
              message: 'Experience record not found',
              code: 'EXPERIENCE_NOT_FOUND',
            },
          ],
        };
      }

      // Delete experience record
      await this.prisma.experience.delete({
        where: { id: input.experienceId },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to remove experience',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  // ===== LANGUAGE METHODS =====

  /**
   * Add language to talent profile
   */
  async addLanguage(userId: string, input: LanguageInput): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found. Please set your role first.',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Check if language already exists for this user
      const existingLanguage = await this.prisma.language.findFirst({
        where: {
          talentProfileId: user.talentProfile.id,
          languageName: input.languageName,
        },
      });

      if (existingLanguage) {
        return {
          success: false,
          errors: [
            {
              field: 'languageName',
              message: 'This language is already added to your profile',
              code: 'LANGUAGE_ALREADY_EXISTS',
            },
          ],
        };
      }

      // Create language record
      await this.prisma.language.create({
        data: {
          talentProfileId: user.talentProfile.id,
          languageName: input.languageName,
          proficiencyLevel: input.proficiencyLevel as PrismaLanguageProficiency,
        },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to add language',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }

  /**
   * Remove language from talent profile
   */
  async removeLanguage(userId: string, input: RemoveLanguageInput): Promise<ProfileStepResponse> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { talentProfile: true },
      });

      if (!user?.talentProfile) {
        return {
          success: false,
          errors: [
            {
              field: 'profile',
              message: 'Talent profile not found',
              code: 'PROFILE_NOT_FOUND',
            },
          ],
        };
      }

      // Verify language belongs to this user
      const language = await this.prisma.language.findFirst({
        where: {
          id: input.languageId,
          talentProfileId: user.talentProfile.id,
        },
      });

      if (!language) {
        return {
          success: false,
          errors: [
            {
              field: 'languageId',
              message: 'Language record not found',
              code: 'LANGUAGE_NOT_FOUND',
            },
          ],
        };
      }

      // Delete language record
      await this.prisma.language.delete({
        where: { id: input.languageId },
      });

      // Return updated profile
      const updatedProfile = await this.prisma.talentProfile.findUnique({
        where: { userId: userId },
        include: {
          education: true,
          experiences: true,
          languages: true,
        },
      });

      return {
        success: true,
        talentProfile: this.mapTalentProfileResponse(updatedProfile!),
        errors: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: error.message || 'Failed to remove language',
            code: 'INTERNAL_ERROR',
          },
        ],
      };
    }
  }
}
