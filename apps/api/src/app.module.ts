import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './common/prisma.module';
import { CyclesModule } from './cycles/cycles.module';
import { ExercisesModule } from './exercises/exercises.module';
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
    AuthModule,
    ProfileModule,
    CyclesModule,
    ExercisesModule,
    TemplatesModule,
    RecommendationsModule,
    WorkoutsModule,
    InsightsModule,
    PrivacyModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
