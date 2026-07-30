import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { OllamaModule } from '../ollama/ollama.module';
@Module({
  imports: [OllamaModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}