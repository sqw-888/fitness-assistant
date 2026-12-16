import { Controller, Delete, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { PrivacyService } from './privacy.service';

@Controller('privacy')
@UseGuards(JwtAuthGuard)
export class PrivacyController {
  constructor(private readonly privacy: PrivacyService) {}

  @Get('export')
  export(@CurrentUser() user: AuthUser) {
    return this.privacy.export(user.userId);
  }

  @Delete('account')
  deleteAccount(@CurrentUser() user: AuthUser) {
    return this.privacy.deleteAccount(user.userId);
  }
}
