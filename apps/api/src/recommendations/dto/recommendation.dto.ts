import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class OverrideRecommendationDto {
  @IsIn(['up', 'down', 'reset'], { message: 'action 应为 up / down / reset' })
  action: 'up' | 'down' | 'reset';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reason?: string;
}
