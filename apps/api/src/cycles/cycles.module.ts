import { Module } from '@nestjs/common';
import { CyclesController, PeriodsController, SymptomsController } from './cycles.controller';
import { CyclesService } from './cycles.service';

@Module({
  controllers: [CyclesController, PeriodsController, SymptomsController],
  providers: [CyclesService],
  exports: [CyclesService],
})
export class CyclesModule {}
