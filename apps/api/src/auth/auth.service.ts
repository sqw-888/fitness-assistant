import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma.service';
import { profileToDto, userToDto } from '../common/serializers';
import { LoginDto, RegisterDto } from './dto/auth.dto';

const CURRENT_CONSENT_VERSION = '1.0';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private sign(userId: string): string {
    return this.jwt.sign({ sub: userId });
  }

  async register(dto: RegisterDto) {
    if (!dto.consent) {
      throw new BadRequestException('需要明确同意隐私政策与健康数据处理授权');
    }
    const email = dto.email ? dto.email.trim().toLowerCase() : undefined;
    const phone = dto.phone ? dto.phone.trim() : undefined;
    if (!email && !phone) {
      throw new BadRequestException('请填写邮箱或手机号');
    }

    const or: Array<{ email?: string; phone?: string }> = [];
    if (email) or.push({ email });
    if (phone) or.push({ phone });
    const existing = await this.prisma.user.findFirst({ where: { OR: or } });
    if (existing) {
      throw new ConflictException(existing.email === email && email ? '该邮箱已注册' : '该手机号已注册');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        phone,
        passwordHash,
        displayName: dto.displayName?.trim() || null,
        consentAt: new Date(),
        consentVersion: dto.consentVersion || CURRENT_CONSENT_VERSION,
      },
    });

    return { accessToken: this.sign(user.id), user: userToDto(user) };
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: identifier.includes('@')
        ? { email: identifier.toLowerCase() }
        : { phone: identifier },
    });
    if (!user) {
      throw new UnauthorizedException('账号或密码不正确');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('账号或密码不正确');
    }
    return { accessToken: this.sign(user.id), user: userToDto(user) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new UnauthorizedException('用户不存在');
    return {
      user: userToDto(user),
      profile: user.profile ? profileToDto(user.profile) : null,
      onboardingCompleted: !!user.profile?.onboardingCompletedAt,
    };
  }
}
