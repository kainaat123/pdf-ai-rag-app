import { Injectable } from '@nestjs/common';

@Injectable()
export class OllamaService {
  async askAI(message: string) {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama3.2:1b', prompt: message, stream: false, keep_alive: '30m' }),
    });
    const data = await response.json();
    return data.response;
  }

  async askAIStream(prompt: string, onChunk: (text: string) => void) {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama3.2:1b', prompt, stream: true, keep_alive: '30m' }),
    });

    if (!response.body) return;

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.trim()) continue;
        const parsed = JSON.parse(line);
        if (parsed.response) onChunk(parsed.response);
      }
    }
  }
}