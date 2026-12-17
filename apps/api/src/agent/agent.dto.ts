import { ArrayMaxSize, IsArray, IsIn, IsString, MaxLength } from 'class-validator';

class ChatMessageDto {
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  @MaxLength(4000)
  content: string;
}

export class ChatDto {
  @IsArray()
  @ArrayMaxSize(60)
  messages: ChatMessageDto[];
}
