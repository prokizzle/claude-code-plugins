import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { StorageAdapter } from '../storage/adapter.js';
import type { Node, SkillRegistryEntry } from './types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEEDS_DIR = join(__dirname, '../../seeds');

export async function seedPrinciples(storage: StorageAdapter): Promise<number> {
  const raw = JSON.parse(readFileSync(join(SEEDS_DIR, 'principles.json'), 'utf-8'));
  const now = new Date().toISOString();
  let count = 0;

  for (const p of raw) {
    const existing = await storage.getNode(p.id);
    if (!existing) {
      await storage.insertNode({
        id: p.id,
        type: p.type,
        content: p.content,
        sessionId: 'seed',
        metadata: p.metadata ?? {},
        createdAt: now,
        updatedAt: now,
      } as Node);
      count++;
    }
  }
  return count;
}

export async function seedSkillRegistry(storage: StorageAdapter): Promise<number> {
  const skills: SkillRegistryEntry[] = JSON.parse(
    readFileSync(join(SEEDS_DIR, 'skill-registry.json'), 'utf-8'),
  );
  let count = 0;

  for (const s of skills) {
    const existing = await storage.querySkills({ id: s.id });
    if (existing.length === 0) {
      await storage.insertSkill(s);
      count++;
    }
  }
  return count;
}

export async function seedAll(
  storage: StorageAdapter,
): Promise<{ principles: number; skills: number }> {
  // Ensure a 'seed' session exists for FK constraint on seed nodes
  const seedSession = await storage.getSession('seed');
  if (!seedSession) {
    const now = new Date().toISOString();
    await storage.insertSession({
      id: 'seed',
      description: 'Seed data session',
      startedAt: now,
      lastActiveAt: now,
    });
  }

  const principles = await seedPrinciples(storage);
  const skills = await seedSkillRegistry(storage);
  return { principles, skills };
}
