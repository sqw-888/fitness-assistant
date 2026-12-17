import { Controller, Get, Param, Query } from '@nestjs/common';
import { TemplatesService } from './templates.service';

/** 训练模板为公共内容,无需登录即可浏览 */
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  list(
    @Query('goal') goal?: string,
    @Query('level') level?: string,
    @Query('setting') setting?: string,
    @Query('phase') phase?: string,
  ) {
    return this.templates.list({ goal, level, setting, phase });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.templates.findOne(id);
  }
}
