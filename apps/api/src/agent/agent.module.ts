import { Module } from '@nestjs/common';
import { CyclesModule } from '../cycles/cycles.module';
import { RecommendationsModule } from '../recommendations/recommendations.module';
import { WorkoutsModule } from '../workouts/workouts.module';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { DeepSeekProvider } from './deepseek.provider';

@Module({
  imports: [CyclesModule, RecommendationsModule, WorkoutsModule],
  controllers: [AgentController],
  providers: [AgentService, DeepSeekProvider],
  exports: [AgentService],
})
export class AgentModule {}
