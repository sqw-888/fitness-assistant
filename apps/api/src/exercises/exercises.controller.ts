import { Controller, Get, Param, Query } from '@nestjs/common';
import { ExercisesService } from './exercises.service';

/** 动作库为公共内容,无需登录即可浏览 */
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  list(
    @Query('setting') setting?: string,
    @Query('equipment') equipment?: string,
    @Query('muscleGroup') muscleGroup?: string,
    @Query('category') category?: string,
    @Query('difficulty') difficulty?: string,
    @Query('phase') phase?: string,
    @Query('search') search?: string,
  ) {
    return this.exercises.list({ setting, equipment, muscleGroup, category, difficulty, phase, search });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.exercises.findOne(id);
  }
}
