import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AgentModule } from './agent/agent.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './common/prisma.module';
import { ConversationsModule } from './conversations/conversations.module';
import { CyclesModule } from './cycles/cycles.module';
import { ExercisesModule } from './exercises/exercises.module';
import { FavoritesModule } from './favorites/favorites.module';
import { HealthController } from './health/health.controller';
import { InsightsModule } from './insights/insights.module';
import { PrivacyModule } from './privacy/privacy.module';
import { ProfileModule } from './profile/profile.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { TemplatesModule } from './templates/templates.module';
import { WorkoutsModule } from './workouts/workouts.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/api/.env'],
    }),
    PrismaModule,
    AgentModule,
    AuthModule,
    ConversationsModule,
    ProfileModule,
    CyclesModule,
    ExercisesModule,
    FavoritesModule,
    TemplatesModule,
    RecommendationsModule,
    WorkoutsModule,
    InsightsModule,
    PrivacyModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
