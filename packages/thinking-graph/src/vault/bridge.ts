/**
 * Lightweight Obsidian vault bridge for thinking-graph.
 *
 * Reads and writes markdown files with YAML frontmatter to an Obsidian vault,
 * scoped by project. Does NOT depend on the knowledge-graph package — it uses
 * gray-matter and simple file I/O so the two MCP servers stay decoupled.
 *
 * knowledge-graph can later re-index the same vault for semantic search,
 * community detection, and graph analytics.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, basename, relative, extname } from 'path';
import { homedir } from 'os';
import matter from 'gray-matter';
import { tokenize } from '../engine/dedup.js';
import type { NodeType } from '../engine/types.js';

// ─── Types ────────────────────────────────────────────

export interface VaultNote {
  relPath: string;
  title: string;
  content: string;
  frontmatter: Record<string, unknown>;
}

export interface VaultSearchResult {
  relPath: string;
  title: string;
  excerpt: string;
  score: number;
  source: 'vault';
}

export interface VaultWriteOpts {
  title: string;
  type: NodeType;
  content: string;
  projectSlug: string;
  metadata?: Record<string, unknown>;
}

// ─── Directory mapping ────────────────────────────────

const TYPE_DIRS: Record<string, string> = {
  insight: 'Insights',
  pattern: 'Patterns',
  principle: 'Principles',
  decision: 'Decisions',
  code_fact: 'Code Facts',
  tech_debt: 'Tech Debt',
  research: 'Research',
  thought: 'Thoughts',
  assumption: 'Assumptions',
  detection: 'Detections',
  skill_result: 'Skill Results',
};

// ─── Helpers ──────────────────────────────────────────

function expandHome(p: string): string {
  if (p.startsWith('~/')) return join(homedir(), p.slice(2));
  return p;
}

// Obsidian titles should stay under 60 chars for clean sidebar display.
// macOS allows 255 bytes but long titles break Obsidian search and links.
const MAX_TITLE_LENGTH = 60;

function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*#^\[\]]/g, '')  // filesystem + Obsidian-reserved chars
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TITLE_LENGTH);
}

/**
 * Derive a short, meaningful title from freeform content.
 * Takes the first sentence (or first N words) and sanitizes it.
 */
export function deriveTitle(content: string, fallback: string): string {
  // Strip leading markdown headings/bullets
  const cleaned = content.replace(/^[#\-*>\s]+/, '').trim();
  if (!cleaned) return sanitizeFilename(fallback);

  // Take first sentence (up to period, newline, or em-dash)
  const firstSentence = cleaned.split(/[.\n—]/, 1)[0].trim();

  // If the sentence is short enough, use it
  if (firstSentence.length > 0 && firstSentence.length <= MAX_TITLE_LENGTH) {
    const title = firstSentence.replace(/[^a-zA-Z0-9 \-_]/g, '').trim();
    if (title.length >= 5) return sanitizeFilename(title);
  }

  // Otherwise take first ~8 words
  const words = cleaned.replace(/[^a-zA-Z0-9 \-_]/g, '').split(/\s+/).filter(Boolean);
  const shortTitle = words.slice(0, 8).join(' ');
  return sanitizeFilename(shortTitle || fallback);
}

/**
 * Walk a directory tree and yield .md files.
 */
function* walkMd(dir: string): Generator<string> {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      yield* walkMd(full);
    } else if (extname(entry) === '.md') {
      yield full;
    }
  }
}

// ─── VaultBridge ──────────────────────────────────────

export class VaultBridge {
  private vaultRoot: string;

  constructor(vaultPath: string) {
    this.vaultRoot = expandHome(vaultPath);
  }

  get root(): string {
    return this.vaultRoot;
  }

  /** Resolve the directory for a given project + node type. */
  private projectDir(projectSlug: string, type?: string): string {
    const base = join(this.vaultRoot, projectSlug);
    if (!type) return base;
    const subdir = TYPE_DIRS[type] ?? type;
    return join(base, subdir);
  }

  // ─── Write ──────────────────────────────────────────

  /**
   * Write a note to the vault. Returns the relative path within the vault.
   * If a file with the same title already exists, appends a timestamp suffix.
   */
  write(opts: VaultWriteOpts): string {
    const dir = this.projectDir(opts.projectSlug, opts.type);
    mkdirSync(dir, { recursive: true });

    let filename = `${sanitizeFilename(opts.title)}.md`;
    let absPath = join(dir, filename);

    // Deduplicate filename
    if (existsSync(absPath)) {
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      filename = `${sanitizeFilename(opts.title)} ${ts}.md`;
      absPath = join(dir, filename);
    }

    const fm: Record<string, unknown> = {
      title: opts.title,
      type: opts.type,
      project: opts.projectSlug,
      created: new Date().toISOString(),
      ...opts.metadata,
    };

    const fileContent = matter.stringify(opts.content, fm);
    writeFileSync(absPath, fileContent, 'utf-8');

    this.markPendingIndex();

    return relative(this.vaultRoot, absPath);
  }

  /**
   * Drop a sentinel at the vault root so the knowledge-graph indexer flushes
   * these pending writes on the next `kg_search()` — it auto-indexes
   * (incrementally) when the sentinel is present, so search is never stale.
   * Best-effort: a failure here must not break the write path; it only delays
   * freshness until a later write re-drops the sentinel or `kg_index()` runs.
   */
  private markPendingIndex(): void {
    try {
      const sentinel = join(this.vaultRoot, '.kg-pending-index');
      writeFileSync(sentinel, new Date().toISOString(), 'utf-8');
    } catch {
      // Non-fatal — a later write re-drops the sentinel; `kg_index()` is a
      // manual backstop.
    }
  }

  // ─── Read ───────────────────────────────────────────

  /** Read a single note by relative path. */
  read(relPath: string): VaultNote | null {
    const absPath = join(this.vaultRoot, relPath);
    if (!existsSync(absPath)) return null;

    const raw = readFileSync(absPath, 'utf-8');
    const parsed = matter(raw);
    return {
      relPath,
      title: (parsed.data.title as string) ?? basename(relPath, '.md'),
      content: parsed.content,
      frontmatter: parsed.data,
    };
  }

  // ─── Search ─────────────────────────────────────────

  /**
   * Full-text search across the project's vault directory.
   * Uses Jaccard token overlap for scoring (same algo as dedup).
   */
  search(query: string, projectSlug: string, opts?: { limit?: number; type?: string }): VaultSearchResult[] {
    const dir = opts?.type
      ? this.projectDir(projectSlug, opts.type)
      : this.projectDir(projectSlug);

    const queryTokens = new Set(tokenize(query));
    if (queryTokens.size === 0) return [];

    const results: VaultSearchResult[] = [];
    const limit = opts?.limit ?? 20;

    for (const absPath of walkMd(dir)) {
      const raw = readFileSync(absPath, 'utf-8');
      const parsed = matter(raw);
      const text = parsed.content;
      const title = (parsed.data.title as string) ?? basename(absPath, '.md');

      // Score: Jaccard overlap on content tokens
      const contentTokens = new Set(tokenize(text));
      if (contentTokens.size === 0) continue;

      const intersection = [...queryTokens].filter(t => contentTokens.has(t)).length;
      if (intersection === 0) continue;

      const union = new Set([...queryTokens, ...contentTokens]).size;
      const score = intersection / union;

      // Extract an excerpt around the first matching token
      const excerpt = extractExcerpt(text, query);

      results.push({
        relPath: relative(this.vaultRoot, absPath),
        title,
        excerpt,
        score,
        source: 'vault',
      });
    }

    // Sort by score descending, take top N
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, limit);
  }

  /**
   * List all notes for a project, optionally filtered by type.
   */
  list(projectSlug: string, type?: string): VaultNote[] {
    const dir = type
      ? this.projectDir(projectSlug, type)
      : this.projectDir(projectSlug);

    const notes: VaultNote[] = [];
    for (const absPath of walkMd(dir)) {
      const raw = readFileSync(absPath, 'utf-8');
      const parsed = matter(raw);
      notes.push({
        relPath: relative(this.vaultRoot, absPath),
        title: (parsed.data.title as string) ?? basename(absPath, '.md'),
        content: parsed.content,
        frontmatter: parsed.data,
      });
    }
    return notes;
  }
}

// ─── Utility ──────────────────────────────────────────

function extractExcerpt(text: string, query: string, radius = 120): string {
  const lower = text.toLowerCase();
  const words = query.toLowerCase().split(/\W+/).filter(Boolean);
  let bestIdx = -1;

  for (const w of words) {
    const idx = lower.indexOf(w);
    if (idx !== -1) { bestIdx = idx; break; }
  }

  if (bestIdx === -1) return text.slice(0, radius * 2);

  const start = Math.max(0, bestIdx - radius);
  const end = Math.min(text.length, bestIdx + radius);
  let excerpt = text.slice(start, end).trim();
  if (start > 0) excerpt = '...' + excerpt;
  if (end < text.length) excerpt += '...';
  return excerpt;
}
