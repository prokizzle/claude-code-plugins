import { readFileSync, appendFileSync, existsSync } from 'fs';

export interface VectorMatch {
  id: string;
  score: number;
}

export class VectorIndex {
  private readonly vectors = new Map<string, Float32Array>();

  load(path: string): void {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, 'utf-8').split('\n')) {
      if (!line.trim()) continue;
      const { id, vec } = JSON.parse(line) as { id: string; vec: number[] };
      this.vectors.set(id, new Float32Array(vec));
    }
  }

  append(path: string, id: string, vec: Float32Array): void {
    this.vectors.set(id, vec);
    appendFileSync(path, JSON.stringify({ id, vec: Array.from(vec) }) + '\n', 'utf-8');
  }

  search(queryVec: Float32Array, topK: number): VectorMatch[] {
    const results: VectorMatch[] = [];
    for (const [id, vec] of this.vectors) {
      results.push({ id, score: dot(queryVec, vec) });
    }
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  has(id: string): boolean {
    return this.vectors.has(id);
  }
}

function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}
