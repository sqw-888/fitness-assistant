import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { OverrideRecommendationDto } from './dto/recommendation.dto';
import { RecommendationsService } from './recommendations.service';

@Controller('recommendations')
@UseGuards(JwtAuthGuard)
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get('today')
  today(@CurrentUser() user: AuthUser, @Query('date') date?: string) {
    return this.recommendations.getToday(user.userId, date);
  }

  @Post('today/override')
  override(
    @CurrentUser() user: AuthUser,
    @Body() dto: OverrideRecommendationDto,
    @Query('date') date?: string,
  ) {
    return this.recommendations.overrideToday(user.userId, dto, date);
  }

  @Get()
  history(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.recommendations.history(user.userId, from, to);
  }
}
