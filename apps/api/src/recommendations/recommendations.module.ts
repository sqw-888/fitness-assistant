import { Module } from '@nestjs/common';
import { CyclesModule } from '../cycles/cycles.module';
import { TemplatesModule } from '../templates/templates.module';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';

@Module({
  imports: [CyclesModule, TemplatesModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
  exports: [RecommendationsService],
})
export class RecommendationsModule {}
