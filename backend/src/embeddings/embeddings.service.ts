import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class EmbeddingsService {

  constructor(
    private readonly httpService: HttpService,
  ) {}

  async createEmbedding(text: string) {

    const response = await firstValueFrom(
      this.httpService.post(
        'http://localhost:11434/api/embeddings',
        {
          model: 'nomic-embed-text',
          prompt: text,
        },
      ),
    );

    return response.data.embedding;
  }
}