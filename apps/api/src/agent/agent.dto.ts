import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ChatDto {
  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsString()
  @MinLength(1, { message: '消息不能为空' })
  @MaxLength(4000)
  message: string;
}
