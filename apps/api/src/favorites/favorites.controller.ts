import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsNotEmpty, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { FavoritesService } from './favorites.service';

class AddFavoriteDto {
  @IsString()
  @IsNotEmpty({ message: '请提供模板 ID' })
  templateId: string;
}

@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.favorites.list(user.userId);
  }

  @Post()
  add(@CurrentUser() user: AuthUser, @Body() dto: AddFavoriteDto) {
    return this.favorites.add(user.userId, dto.templateId);
  }

  @Delete(':templateId')
  remove(@CurrentUser() user: AuthUser, @Param('templateId') templateId: string) {
    return this.favorites.remove(user.userId, templateId);
  }
}
