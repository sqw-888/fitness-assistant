import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateWorkoutDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '日期格式应为 YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @IsString()
  recommendationId?: string;

  @IsBoolean({ message: 'completed 需为布尔值' })
  completed: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  durationMin?: number;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'RPE 应在 1–10 之间' })
  @Max(10, { message: 'RPE 应在 1–10 之间' })
  rpe?: number;

  @IsOptional()
  @IsIn(['high', 'medium', 'low'], { message: '训练后精力应为 high / medium / low' })
  energyAfter?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  setsReps?: unknown[];
}

export class UpdateWorkoutDto extends PartialType(CreateWorkoutDto) {}
