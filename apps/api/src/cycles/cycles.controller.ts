import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { CyclesService } from './cycles.service';
import {
  CorrectCycleDto,
  CreatePeriodDto,
  UpdatePeriodDto,
  UpsertSymptomDto,
} from './dto/cycle.dto';

@Controller('cycles')
@UseGuards(JwtAuthGuard)
export class CyclesController {
  constructor(private readonly cycles: CyclesService) {}

  @Get('today')
  today(@CurrentUser() user: AuthUser, @Query('date') date?: string) {
    return this.cycles.today(user.userId, date);
  }

  @Get('phase')
  phase(@CurrentUser() user: AuthUser, @Query('date') date?: string) {
    return this.cycles.phase(user.userId, date);
  }

  @Get('calendar')
  calendar(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.cycles.calendar(user.userId, from, to);
  }

  @Post('correct')
  correct(@CurrentUser() user: AuthUser, @Body() dto: CorrectCycleDto) {
    return this.cycles.correct(user.userId, dto);
  }
}

@Controller('periods')
@UseGuards(JwtAuthGuard)
export class PeriodsController {
  constructor(private readonly cycles: CyclesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.cycles.listPeriods(user.userId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePeriodDto) {
    return this.cycles.createPeriod(user.userId, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdatePeriodDto) {
    return this.cycles.updatePeriod(user.userId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.cycles.deletePeriod(user.userId, id);
  }
}

@Controller('symptoms')
@UseGuards(JwtAuthGuard)
export class SymptomsController {
  constructor(private readonly cycles: CyclesService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.cycles.listSymptoms(user.userId, from, to);
  }

  @Get(':date')
  get(@CurrentUser() user: AuthUser, @Param('date') date: string) {
    return this.cycles.getSymptom(user.userId, date);
  }

  @Put(':date')
  upsert(@CurrentUser() user: AuthUser, @Param('date') date: string, @Body() dto: UpsertSymptomDto) {
    return this.cycles.upsertSymptom(user.userId, date, dto);
  }

  @Delete(':date')
  remove(@CurrentUser() user: AuthUser, @Param('date') date: string) {
    return this.cycles.deleteSymptom(user.userId, date);
  }
}
