import { PartialType } from '@nestjs/mapped-types';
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

export class CorrectCycleDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '日期格式应为 YYYY-MM-DD' })
  lastPeriodStart?: string;

  @IsOptional()
  @IsInt()
  @Min(21, { message: '平均周期天数应在 21–45 天之间' })
  @Max(45, { message: '平均周期天数应在 21–45 天之间' })
  cycleLength?: number;
}

export class CreatePeriodDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '开始日期格式应为 YYYY-MM-DD' })
  startDate: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '结束日期格式应为 YYYY-MM-DD' })
  endDate?: string | null;

  @IsOptional()
  @IsIn(['light', 'medium', 'heavy'], { message: '流量应为 light / medium / heavy' })
  flow?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string | null;
}

export class UpdatePeriodDto extends PartialType(CreatePeriodDto) {}

export class UpsertSymptomDto {
  @IsOptional()
  @IsIn(['high', 'medium', 'low'], { message: '精力应为 high / medium / low' })
  energy?: string | null;

  @IsOptional()
  @IsIn(['good', 'okay', 'low'], { message: '情绪应为 good / okay / low' })
  mood?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  painLevel?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3)
  sleepQuality?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  symptoms?: string[] | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string | null;
}
