import { Resolver, Mutation, Args, Context } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { ForgotPasswordInput } from './dto/forgot-password.input';
import { VerifyOtpInput } from './dto/verify-otp.input';
import { ResetPasswordInput } from './dto/reset-password.input';
import { ResendOtpInput } from './dto/resend-otp.input';
import { GoogleAuthInput } from './dto/google-auth.input';
import { AuthResponse } from './dto/auth.response';
import { LogoutResponse } from './dto/logout.response';
import { ForgotPasswordResponse } from './dto/forgot-password.response';
import { VerifyOtpResponse } from './dto/verify-otp.response';
import { ResetPasswordResponse } from './dto/reset-password.response';
import { ResendOtpResponse } from './dto/resend-otp.response';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => AuthResponse)
  async register(@Args('input') registerInput: RegisterInput): Promise<AuthResponse> {
    return this.authService.register(registerInput);
  }

  @Mutation(() => VerifyOtpResponse)
  async verifyOtp(@Args('input') verifyOtpInput: VerifyOtpInput): Promise<VerifyOtpResponse> {
    return this.authService.verifyOtp(verifyOtpInput);
  }

  @Mutation(() => ResendOtpResponse)
  async resendOtp(@Args('input') resendOtpInput: ResendOtpInput): Promise<ResendOtpResponse> {
    return this.authService.resendOtp(resendOtpInput);
  }

  @Mutation(() => AuthResponse)
  async login(@Args('input') loginInput: LoginInput): Promise<AuthResponse> {
    return this.authService.login(loginInput);
  }

  @Mutation(() => AuthResponse)
  async googleAuth(@Args('input') googleAuthInput: GoogleAuthInput): Promise<AuthResponse> {
    return this.authService.googleAuth(googleAuthInput);
  }

  @Mutation(() => ForgotPasswordResponse)
  async forgotPassword(
    @Args('input') forgotPasswordInput: ForgotPasswordInput,
  ): Promise<ForgotPasswordResponse> {
    return this.authService.forgotPassword(forgotPasswordInput);
  }

  @Mutation(() => ResetPasswordResponse)
  async resetPassword(
    @Args('input') resetPasswordInput: ResetPasswordInput,
  ): Promise<ResetPasswordResponse> {
    return this.authService.resetPassword(resetPasswordInput);
  }

  @Mutation(() => LogoutResponse)
  @UseGuards(JwtAuthGuard)
  async logout(@Context() context: { req: { user: { userId: string } } }): Promise<LogoutResponse> {
    const userId = context.req.user.userId;
    return this.authService.logout(userId);
  }
}
