import { Injectable } from '@nestjs/common';
import { OllamaService } from '../ollama/ollama.service';
@Injectable()
export class ChatService {
  constructor(
    private readonly ollamaService: OllamaService,
  ) { }

  async chat(message: string) {
    const response = await this.ollamaService.askAI(message);

    return {
      reply: response,
    };
  }
}