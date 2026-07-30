import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UploadResponse {
  filename: string;
  pages: number;
  totalChunks: number;
}

export interface AskResponse {
  question: string;
  answer: string;
  sources: { score: number; content: string }[];
}

@Injectable({
  providedIn: 'root',
})
export class PdfAi {
  private readonly baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  uploadPdf(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadResponse>(`${this.baseUrl}/documents/upload`, formData);
  }

  ask(question: string): Observable<AskResponse> {
    return this.http.post<AskResponse>(`${this.baseUrl}/documents/ask`, { question });
  }

  async askStream(
  question: string,
  onSources: (sources: { score: number; content: string }[]) => void,
  onChunk: (text: string) => void,
): Promise<void> {
  const response = await fetch(`${this.baseUrl}/documents/ask/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

  if (!response.body) return;

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let sourcesParsed = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    if (!sourcesParsed) {
      const markerIndex = buffer.indexOf('---STREAM-START---\n');
      if (markerIndex === -1) continue;

      const sourcesJson = buffer.slice(0, markerIndex).trim();
      try {
        const parsed = JSON.parse(sourcesJson);
        onSources(parsed.sources ?? []);
      } catch {
      }

      buffer = buffer.slice(markerIndex + '---STREAM-START---\n'.length);
      sourcesParsed = true;
    }

    if (sourcesParsed && buffer) {
      onChunk(buffer);
      buffer = '';
    }
  }
}
}