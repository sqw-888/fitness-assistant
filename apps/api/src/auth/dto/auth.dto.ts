import { IsBoolean, IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsOptional()
  @IsEmail({}, { message: '邮箱格式不正确' })
  email?: string;

  @IsOptional()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone?: string;

  @IsString()
  @MinLength(8, { message: '密码至少需要 8 位' })
  @MaxLength(72, { message: '密码不能超过 72 位' })
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  displayName?: string;

  @IsBoolean({ message: '需要明确同意隐私政策与健康数据处理授权' })
  consent: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  consentVersion?: string;
}

export class LoginDto {
  @IsString()
  @MinLength(1, { message: '请输入邮箱或手机号' })
  identifier: string;

  @IsString()
  @MinLength(1, { message: '请输入密码' })
  password: string;
}
