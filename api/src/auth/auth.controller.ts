import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { CredentialsDto } from './dto/credentials.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { Features } from './decorators/features.decorator';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: CredentialsDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: CredentialsDto) {
    return this.authService.login(dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async logout(@Req() req: any) {
    return this.authService.logout(req.user.id);
  }

  @Post('guest')
  @HttpCode(HttpStatus.CREATED)
  async guest() {
    return this.authService.guest();
  }

  @Get('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async verify(@Req() req: any) {
    return this.authService.verify(req.user);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.CREATED)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  // Demo RBAC: Only users with FEATURE_A can access this
  @Get('test-feature-a')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Features('FEATURE_A')
  async testFeatureA() {
    return { message: 'You have access to FEATURE_A' };
  }

  // Demo RBAC: Only admins with FEATURE_B can access this
  @Get('test-feature-b')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Features('FEATURE_B')
  async testFeatureB() {
    return { message: 'You have access to FEATURE_B' };
  }
}
