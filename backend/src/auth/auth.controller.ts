import { Controller, Post, Patch, Get, Body, Request, UseGuards, HttpCode, HttpStatus, Param, Delete } from '@nestjs/common';
import { AuthService, FriendResponse, FriendshipStatus, ProfileResponse } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleSignInDto } from './dto/google-signin.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<{ token: string }> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<{ token: string }> {
    return this.authService.login(dto);
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  async googleSignIn(@Body() dto: GoogleSignInDto): Promise<{ token: string }> {
    return this.authService.googleSignIn(dto.idToken);
  }

  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  async requestPasswordReset(@Body() dto: RequestPasswordResetDto): Promise<{ ok: true }> {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('password-reset/verify')
  @HttpCode(HttpStatus.OK)
  async verifyPasswordReset(@Body() dto: VerifyPasswordResetDto): Promise<{ ok: true }> {
    return this.authService.verifyPasswordResetCode(dto.email, dto.code);
  }

  @Post('password-reset/reset')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ ok: true }> {
    return this.authService.resetPassword(dto.email, dto.code, dto.newPassword);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@Request() req: any): Promise<ProfileResponse> {
    return this.authService.getProfile(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMe(
    @Request() req: any,
    @Body() dto: UpdateProfileDto,
  ): Promise<ProfileResponse> {
    return this.authService.updateProfile(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Request() req: any,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ ok: true }> {
    return this.authService.changePassword(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('friends')
  async getFriends(@Request() req: any): Promise<FriendResponse[]> {
    return this.authService.getFriends(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('friend-requests')
  async getFriendRequests(@Request() req: any): Promise<FriendResponse[]> {
    return this.authService.getFriendRequests(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('friend-requests/:targetId')
  @HttpCode(HttpStatus.OK)
  async sendFriendRequest(
    @Request() req: any,
    @Param('targetId') targetId: string,
  ): Promise<{ ok: true; status: FriendshipStatus }> {
    return this.authService.sendFriendRequest(req.user.userId, targetId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('friend-requests/:requesterId/accept')
  @HttpCode(HttpStatus.OK)
  async acceptFriendRequest(
    @Request() req: any,
    @Param('requesterId') requesterId: string,
  ): Promise<{ ok: true }> {
    return this.authService.acceptFriendRequest(req.user.userId, requesterId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('friend-requests/:requesterId')
  @HttpCode(HttpStatus.OK)
  async declineFriendRequest(
    @Request() req: any,
    @Param('requesterId') requesterId: string,
  ): Promise<{ ok: true }> {
    return this.authService.declineFriendRequest(req.user.userId, requesterId);
  }
}
