import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const convs = await this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    return {
      items: convs.map((c) => ({
        id: c.id,
        title: c.title ?? '新对话',
        updatedAt: c.updatedAt,
        preview: c.messages[0]?.content?.slice(0, 60) ?? '',
      })),
    };
  }

  async get(userId: string, id: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) throw new NotFoundException('会话不存在');
    return {
      id: conv.id,
      title: conv.title,
      messages: conv.messages.map((m) => ({
        role: m.role,
        content: m.content,
        synced: m.synced,
        action: m.actionJson ? safeParse(m.actionJson) : null,
        createdAt: m.createdAt,
      })),
    };
  }

  async remove(userId: string, id: string) {
    const conv = await this.prisma.conversation.findFirst({ where: { id, userId }, select: { id: true } });
    if (!conv) throw new NotFoundException('会话不存在');
    await this.prisma.conversation.delete({ where: { id } });
    return { deleted: true };
  }
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
