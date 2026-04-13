import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../database/redis.service';
import { CredentialsDto } from './dto/credentials.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ROLE_FEATURES } from './constants/role-features';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(dto: CredentialsDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        role: Role.USER,
      },
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  async login(dto: CredentialsDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.issueTokens(user.id, user.role);
    return {
      user: { id: user.id, email: user.email, role: user.role },
      features: ROLE_FEATURES[user.role],
      ...tokens,
    };
  }

  async logout(userId: number) {
    await this.redis.del(`auth:refresh:${userId}`);
    return { message: 'Successfully logged out.' };
  }

  async guest() {
    // Guest token has no userId (or 0)
    const tokens = await this.issueTokens(0, Role.GUEST);
    return {
      user: { id: 0, email: 'guest@example.com', role: Role.GUEST },
      features: ROLE_FEATURES[Role.GUEST],
      ...tokens,
    };
  }

  async verify(userPayload: any) {
    if (!userPayload || !userPayload.id) {
      throw new UnauthorizedException();
    }
    return {
      userId: userPayload.sub,
      role: userPayload.role,
      features: ROLE_FEATURES[userPayload.role as Role] || [],
    };
  }

  async refresh(dto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const userId = payload.sub;
      const savedToken = await this.redis.get(`auth:refresh:${userId}`);

      if (!savedToken || savedToken !== dto.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Re-issue access token (optionally re-issue refresh token too - "token rotation")
      const newTokens = await this.issueTokens(userId, payload.role);
      return {
        user: { id: userId, role: payload.role },
        features: ROLE_FEATURES[payload.role as Role] || [],
        ...newTokens,
      };
    } catch (e) {
      throw new UnauthorizedException('Token refresh failed');
    }
  }

  private async issueTokens(userId: number, role: Role) {
    const payload = { sub: userId, role };
    const features = ROLE_FEATURES[role];

    const accessToken = await this.jwtService.signAsync(
      { ...payload, features },
      {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });

    // Store refresh token in Redis
    if (userId !== 0) {
      await this.redis.set(`auth:refresh:${userId}`, refreshToken, 7 * 24 * 60 * 60);
    }

    return { accessToken, refreshToken };
  }
}
