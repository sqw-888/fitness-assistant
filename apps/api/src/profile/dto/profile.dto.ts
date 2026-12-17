import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FITNESS_LEVELS, GOALS, TRAINING_SETTINGS } from '../../engine/constants';

export class OnboardingDto {
  @IsInt({ message: '平均周期天数需为整数' })
  @Min(21, { message: '平均周期天数应在 21–45 天之间' })
  @Max(45, { message: '平均周期天数应在 21–45 天之间' })
  cycleLength: number;

  @IsInt({ message: '经期天数需为整数' })
  @Min(2, { message: '经期天数应在 2–10 天之间' })
  @Max(10, { message: '经期天数应在 2–10 天之间' })
  periodLength: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '最近一次经期开始日格式应为 YYYY-MM-DD' })
  lastPeriodStart: string;

  @IsIn(GOALS, { message: '请选择有效的训练目标' })
  goal: string;

  @IsIn(FITNESS_LEVELS, { message: '请选择有效的训练水平' })
  fitnessLevel: string;

  @IsIn(TRAINING_SETTINGS, { message: '请选择有效的训练场景' })
  trainingSetting: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  healthConditions?: string[];
}

export class UpdateProfileDto {
  @IsOptional()
  @IsInt()
  @Min(21, { message: '平均周期天数应在 21–45 天之间' })
  @Max(45, { message: '平均周期天数应在 21–45 天之间' })
  cycleLength?: number;

  @IsOptional()
  @IsInt()
  @Min(2, { message: '经期天数应在 2–10 天之间' })
  @Max(10, { message: '经期天数应在 2–10 天之间' })
  periodLength?: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '最近一次经期开始日格式应为 YYYY-MM-DD' })
  lastPeriodStart?: string;

  @IsOptional()
  @IsIn(GOALS, { message: '请选择有效的训练目标' })
  goal?: string;

  @IsOptional()
  @IsIn(FITNESS_LEVELS, { message: '请选择有效的训练水平' })
  fitnessLevel?: string;

  @IsOptional()
  @IsIn(TRAINING_SETTINGS, { message: '请选择有效的训练场景' })
  trainingSetting?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  healthConditions?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(30)
  displayName?: string;
}
