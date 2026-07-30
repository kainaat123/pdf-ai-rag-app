import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

interface StoredVector {
  index: number;
  content: string;
  embedding: number[];
}

interface SearchResult {
  content: string;
  score: number;
}

@Injectable()
export class VectorStoreService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  private toVectorLiteral(embedding: number[]) {
    return `[${embedding.join(',')}]`;
  }

  async save(vector: StoredVector, filename?: string) {
    await this.pool.query(
      `INSERT INTO document_chunks (filename, chunk_index, content, embedding)
       VALUES ($1, $2, $3, $4)`,
      [filename ?? null, vector.index, vector.content, this.toVectorLiteral(vector.embedding)],
    );
  }

async searchTopK(queryEmbedding: number[], k = 3): Promise<SearchResult[]> {
  const countCheck = await this.pool.query('SELECT count(*) FROM document_chunks');

  const result = await this.pool.query(
    `SELECT content, 1 - (embedding <=> $1) AS score
     FROM document_chunks
     ORDER BY embedding <=> $1
     LIMIT $2`,
    [this.toVectorLiteral(queryEmbedding), k],
  );
  return result.rows;
}

async clearAll() {
  await this.pool.query('DELETE FROM document_chunks');
}
}