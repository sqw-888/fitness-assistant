import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { templateInclude, templateToDto, TemplatesService } from '../templates/templates.service';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly templates: TemplatesService,
  ) {}

  async list(userId: string) {
    const favs = await this.prisma.userFavoriteTemplate.findMany({
      where: { userId },
      include: { template: { include: templateInclude } },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items: favs.map((f) => ({
        id: f.id,
        templateId: f.templateId,
        createdAt: f.createdAt,
        template: templateToDto(f.template),
      })),
    };
  }

  async add(userId: string, templateId: string) {
    await this.templates.findRawById(templateId);
    const fav = await this.prisma.userFavoriteTemplate.upsert({
      where: { userId_templateId: { userId, templateId } },
      create: { userId, templateId },
      update: {},
    });
    return { favorited: true, id: fav.id, templateId };
  }

  async remove(userId: string, templateId: string) {
    const fav = await this.prisma.userFavoriteTemplate.findUnique({
      where: { userId_templateId: { userId, templateId } },
    });
    if (!fav) throw new NotFoundException('未收藏该模板');
    await this.prisma.userFavoriteTemplate.delete({ where: { id: fav.id } });
    return { favorited: false, templateId };
  }
}
