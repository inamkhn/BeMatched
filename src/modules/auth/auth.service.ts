import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { ForgotPasswordInput } from './dto/forgot-password.input';
import { VerifyOtpInput } from './dto/verify-otp.input';
import { ResetPasswordInput } from './dto/reset-password.input';
import { ResendOtpInput } from './dto/resend-otp.input';
import { GoogleAuthInput } from './dto/google-auth.input';
import { TwilioService } from '../../common/services/twilio.service';
import { ResendService } from '../../common/services/resend.service';
import { GoogleService } from '../../common/services/google.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private twilioService: TwilioService,
    private resendService: ResendService,
    private googleService: GoogleService,
  ) {}

  async register(registerInput: RegisterInput) {
    const { email, password, phoneNumber, firstName, lastName } = registerInput;

    // Convert email to lowercase
    const emailLowerCase = email.toLowerCase();

    // Check if user already exists
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: emailLowerCase }, ...(phoneNumber ? [{ phoneNumber }] : [])],
      },
    });

    if (existingUser) {
      if (existingUser.email === emailLowerCase) {
        throw new ConflictException('Email already registered');
      }
      if (existingUser.phoneNumber === phoneNumber) {
        throw new ConflictException('Phone number already registered');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Generate OTP
    const otpCode = this.generateOTP();
    const otpExpiry = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    // Create user
    const user = await this.prisma.user.create({
      data: {
        firstName,
        lastName,
        email: emailLowerCase,
        phoneNumber,
        passwordHash,
        otpCode,
        otpExpiry,
        isVerified: false,
      },
    });

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user.id);

    // Send OTP via Email
    try {
      await this.resendService.sendEmail(
        emailLowerCase,
        'Verify Your Email - OTP Code',
        `Your verification code is: ${otpCode}. Valid for 2 minutes.`,
      );
    } catch (error) {
      throw new BadRequestException('Failed to send OTP. Please try again later.');
    }

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      message: 'Registration successful. Please verify your email with the OTP sent.',
    };
  }

  async login(loginInput: LoginInput) {
    const { email, password } = loginInput;

    // Convert email to lowercase
    const emailLowerCase = email.toLowerCase();

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: emailLowerCase },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user has a password (not OAuth-only user)
    if (!user.passwordHash) {
      throw new UnauthorizedException('Please login with your social account');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user is verified
    if (!user.isVerified) {
      throw new UnauthorizedException('Please verify your email before logging in');
    }

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      message: 'Login successful',
    };
  }

  private async generateTokens(userId: string) {
    // Generate access token (JWT)
    const accessToken = this.jwtService.sign({ userId }, { expiresIn: '15m' });

    // Generate refresh token (random string)
    const refreshToken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    const refreshTokenExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // Store refresh token hash
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        refreshTokenHash,
        refreshTokenExpiry,
      },
    });

    return { accessToken, refreshToken };
  }

  private generateOTP(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  async forgotPassword(forgotPasswordInput: ForgotPasswordInput) {
    const { email, phoneNumber } = forgotPasswordInput;

    // Validate that at least one is provided
    if (!email && !phoneNumber) {
      throw new BadRequestException('Please provide either email or phone number');
    }

    // Find user by email or phone number
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email: email.toLowerCase() }] : []),
          ...(phoneNumber ? [{ phoneNumber }] : []),
        ],
      },
    });

    if (!user) {
      // Don't reveal if user exists or not (security)
      return {
        success: true,
        message: 'If an account exists, you will receive a verification code',
        sentTo: email ? this.maskEmail(email) : this.maskPhone(phoneNumber || ''),
      };
    }

    // Generate OTP
    const otpCode = this.generateOTP();
    const otpExpiry = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    // Store OTP in database
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: otpCode,
        resetTokenExpiry: otpExpiry,
      },
    });

    // Send OTP based on what was provided
    if (phoneNumber && user.phoneNumber) {
      await this.twilioService.sendSMS(
        user.phoneNumber,
        `Your password reset code is: ${otpCode}. Valid for 2 minutes.`,
      );
    }

    if (email) {
      await this.resendService.sendPasswordResetEmail(user.email, otpCode);
    }

    return {
      success: true,
      message: 'Verification code sent successfully',
      sentTo: email ? this.maskEmail(user.email) : this.maskPhone(user.phoneNumber || ''),
    };
  }

  private maskEmail(email: string): string {
    const [username, domain] = email.split('@');
    const maskedUsername = username.charAt(0) + '***' + username.charAt(username.length - 1);
    return `${maskedUsername}@${domain}`;
  }

  private maskPhone(phone: string): string {
    if (!phone) return '';
    return phone.slice(0, -4).replace(/\d/g, '*') + phone.slice(-4);
  }

  async resendOtp(resendOtpInput: ResendOtpInput) {
    const { email } = resendOtpInput;

    // Convert email to lowercase
    const emailLowerCase = email.toLowerCase();

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: emailLowerCase },
    });

    if (!user) {
      throw new NotFoundException('User not found with this email');
    }

    // Check if user is already verified
    if (user.isVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Rate limiting: Check if OTP was sent recently (within last 60 seconds)
    if (user.otpExpiry) {
      const otpCreatedAt = new Date(user.otpExpiry.getTime() - 2 * 60 * 1000); // OTP expiry - 2 minutes = creation time
      const timeSinceLastOtp = Date.now() - otpCreatedAt.getTime();
      const cooldownPeriod = 60 * 1000; // 60 seconds

      if (timeSinceLastOtp < cooldownPeriod) {
        const remainingSeconds = Math.ceil((cooldownPeriod - timeSinceLastOtp) / 1000);
        throw new BadRequestException(
          `Please wait ${remainingSeconds} seconds before requesting a new OTP`,
        );
      }
    }

    // Generate new OTP
    const otpCode = this.generateOTP();
    const otpExpiry = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    // Update user with new OTP
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        otpCode,
        otpExpiry,
      },
    });

    // Send OTP via Email
    try {
      await this.resendService.sendEmail(
        emailLowerCase,
        'Verify Your Email - OTP Code',
        `Your verification code is: ${otpCode}. Valid for 2 minutes.`,
      );
    } catch (error) {
      throw new BadRequestException('Failed to send OTP. Please try again later.');
    }

    return {
      success: true,
      message: 'OTP has been resent successfully to your email',
      sentTo: this.maskEmail(emailLowerCase),
    };
  }

  async logout(userId: string) {
    // Clear refresh token from database
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        refreshTokenHash: null,
        refreshTokenExpiry: null,
      },
    });

    return {
      success: true,
      message: 'Logout successful',
    };
  }

  async verifyOtp(verifyOtpInput: VerifyOtpInput) {
    const { otpCode, email, type } = verifyOtpInput;

    // Convert email to lowercase
    const emailLowerCase = email.toLowerCase();

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: emailLowerCase },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid verification code');
    }

    let storedOtpCode: string | null;
    let storedOtpExpiry: Date | null;

    // Check different fields based on verification type
    if (type === 'EMAIL_VERIFICATION') {
      storedOtpCode = user.otpCode;
      storedOtpExpiry = user.otpExpiry;

      // Additional debugging for email verification
      if (!storedOtpCode || !storedOtpExpiry) {
        if (user.isVerified) {
          throw new BadRequestException('Email is already verified. You can login directly.');
        } else {
          throw new UnauthorizedException(
            'No verification code found. Please register or request a new OTP.',
          );
        }
      }
    } else if (type === 'PASSWORD_RESET') {
      storedOtpCode = user.resetToken;
      storedOtpExpiry = user.resetTokenExpiry;

      if (!storedOtpCode || !storedOtpExpiry) {
        throw new UnauthorizedException(
          'No password reset code found. Please request password reset first.',
        );
      }
    } else {
      throw new BadRequestException('Invalid verification type');
    }

    if (storedOtpExpiry < new Date()) {
      throw new UnauthorizedException('Verification code has expired. Please request a new one.');
    }

    // Verify OTP
    if (storedOtpCode !== otpCode) {
      throw new UnauthorizedException('Invalid verification code');
    }

    // Handle different verification types
    if (type === 'EMAIL_VERIFICATION') {
      // Mark user as verified and clear OTP
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          otpCode: null,
          otpExpiry: null,
          otpVerified: true,
        },
      });

      // Generate tokens for email verification
      const { accessToken, refreshToken } = await this.generateTokens(user.id);

      return {
        success: true,
        message: 'Email verified successfully',
        accessToken,
        refreshToken,
      };
    } else {
      // PASSWORD_RESET case
      // For password reset, extend the session after OTP verification
      const extendedExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          otpVerified: true, // Mark as verified for password reset flow
          resetTokenExpiry: extendedExpiry, // Extend the session
        },
      });

      return {
        success: true,
        message: 'Verification code verified successfully. You can now reset your password.',
        accessToken: undefined,
        refreshToken: undefined,
      };
    }
  }

  async resetPassword(resetPasswordInput: ResetPasswordInput) {
    const { email, newPassword } = resetPasswordInput;

    // Convert email to lowercase
    const emailLowerCase = email.toLowerCase();

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: emailLowerCase },
    });

    if (!user) {
      throw new NotFoundException('User not found with this email');
    }

    // Check if user has a password (not OAuth-only user)
    if (!user.passwordHash) {
      throw new BadRequestException('This account uses social login. Cannot reset password.');
    }

    // Check if OTP was verified for password reset
    if (!user.otpVerified || !user.resetToken || !user.resetTokenExpiry) {
      throw new UnauthorizedException('Please verify your OTP first before resetting password');
    }

    // Check if reset token is still valid (additional security check)
    if (user.resetTokenExpiry < new Date()) {
      throw new UnauthorizedException(
        'Reset session has expired. Please request a new password reset.',
      );
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Update password and clear reset tokens
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
        otpVerified: false, // Reset the verification flag
        // Also clear refresh token to logout from all devices
        refreshTokenHash: null,
        refreshTokenExpiry: null,
      },
    });

    return {
      success: true,
      message: 'Password reset successfully. Please login with your new password.',
    };
  }

  async googleAuth(googleAuthInput: GoogleAuthInput) {
    const { idToken } = googleAuthInput;

    // 1. Verify Google ID token
    const googleUser = await this.googleService.verifyIdToken(idToken);

    // 2. Extract user data
    const { googleId, email, firstName, lastName, emailVerified } = googleUser;

    if (!email) {
      throw new UnauthorizedException('Email not provided by Google');
    }

    const emailLowerCase = email.toLowerCase();

    // 3. Check if user exists by email
    let user = await this.prisma.user.findUnique({
      where: { email: emailLowerCase },
      include: { oauthProviders: true },
    });

    if (user) {
      // 4a. User exists - check if Google account is linked
      const googleProvider = user.oauthProviders.find((provider) => provider.provider === 'GOOGLE');

      if (!googleProvider) {
        // Link Google account to existing user
        await this.prisma.oAuthProvider.create({
          data: {
            userId: user.id,
            provider: 'GOOGLE',
            providerId: googleId,
          },
        });
      }

      // Update user verification status if Google email is verified
      if (emailVerified && !user.isVerified) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { isVerified: true },
          include: { oauthProviders: true },
        });
      }
    } else {
      // 4b. Create new user with Google account
      user = await this.prisma.user.create({
        data: {
          firstName,
          lastName,
          email: emailLowerCase,
          passwordHash: null, // No password for Google users
          isVerified: emailVerified, // Google emails are pre-verified
          oauthProviders: {
            create: {
              provider: 'GOOGLE',
              providerId: googleId,
            },
          },
        },
        include: { oauthProviders: true },
      });
    }

    // 5. Generate JWT tokens
    const { accessToken, refreshToken } = await this.generateTokens(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      message: 'Google authentication successful',
    };
  }
}
