import { Injectable, BadRequestException } from '@nestjs/common';
import pdfParse from 'pdf-parse';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { OllamaService } from 'src/ollama/ollama.service';
import { Response } from 'express';
@Injectable()
export class DocumentsService {

  constructor(
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorStoreService: VectorStoreService,
    private readonly ollamaService: OllamaService,
  ) { }

  private splitIntoChunks(
    text: string,
    chunkSize = 1000,
    overlap = 200,
  ) {
    const chunks: {
      index: number;
      content: string;
    }[] = [];

    let start = 0;
    let index = 0;

    while (start < text.length) {
      const end = start + chunkSize;

      chunks.push({
        index,
        content: text.slice(start, end),
      });

      index++;

      start += chunkSize - overlap;
    }

    return chunks;
  }
  async upload(file: Express.Multer.File) {

    if (!file) {
      throw new BadRequestException('No file uploaded.');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are supported.');
    }

    await this.vectorStoreService.clearAll();

    let pdf;
    try {
      pdf = await pdfParse(file.buffer);
    } catch (err) {
      console.error('PDF parse failed:', err);
      throw new BadRequestException(
        'Could not read this PDF. It may be corrupted or in an unsupported format.',
      );
    }

    const chunks = this.splitIntoChunks(pdf.text);

    if (!chunks.length) {
      throw new BadRequestException(
        'No readable text found in this PDF. It may be a scanned image without OCR text.',
      );
    }

    const chunksWithEmbeddings: {
      index: number;
      content: string;
      embedding: number[];
    }[] = [];

    for (const chunk of chunks) {
      const embedding =
        await this.embeddingsService.createEmbedding(
          chunk.content,
        );

      const chunkWithEmbedding = {
        ...chunk,
        embedding,
      };

      chunksWithEmbeddings.push(chunkWithEmbedding);

      await this.vectorStoreService.save(chunkWithEmbedding, file.originalname);
    }

    return {
      filename: file.originalname,
      pages: pdf.numpages,
      totalChunks: chunksWithEmbeddings.length,
      firstChunk: chunksWithEmbeddings[0],
    };
  }

  async ask(question: string) {
    const questionEmbedding = await this.embeddingsService.createEmbedding(question);


    const results = await this.vectorStoreService.searchTopK(questionEmbedding, 3);

    if (!results.length) {
      return {
        answer: 'No relevant information found.',
      };
    }

    const context = results
      .map(item => item.content)
      .join('\n\n');


    const prompt = `
You are an AI assistant answering questions from a PDF.

Use only the provided context.

Context:
${context}


Question:
${question}


Give a short and clear answer:
`;


    const answer =
      await this.ollamaService.askAI(prompt);


    return {
      question,
      answer,
      sources: results.map(item => ({
        score: item.score,
        content: item.content,
      })),
    };
  }

  async askStream(question: string, res: Response) {
    const questionEmbedding = await this.embeddingsService.createEmbedding(question);
    const results = await this.vectorStoreService.searchTopK(questionEmbedding, 3);

    if (!results.length) {
      res.write('No relevant information found.');
      res.end();
      return;
    }

    const context = results.map(item => item.content).join('\n\n');
    const prompt = `
You are an AI assistant answering questions from a PDF.

Use only the provided context.

Context:
${context}

Question:
${question}

Give a short and clear answer:
`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');

    // send sources first as one JSON line, then a delimiter
    res.write(JSON.stringify({ sources: results.map(r => ({ score: r.score, content: r.content })) }) + '\n---STREAM-START---\n');

    await this.ollamaService.askAIStream(prompt, (chunk) => {
      res.write(chunk);
    });

    res.end();
  }
}