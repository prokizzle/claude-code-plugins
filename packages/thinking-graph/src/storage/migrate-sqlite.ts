import { existsSync, appendFileSync } from 'fs';
import type { Node, Edge, Session, SkillRegistryEntry } from '../engine/types.js';

interface RawNode {
  id: string; type: string; content: string; session_id: string;
  project_id: string | null; metadata: string; created_at: string;
  updated_at: string; thought_number: number | null; total_thoughts: number | null;
  branch_id: string | null; is_revision: number; revises_thought: number | null;
}
interface RawEdge {
  id: string; source_id: string; target_id: string; type: string;
  weight: number; reasoning: string | null; created_at: string;
}
interface RawSession {
  id: string; project_id: string | null; project_path: string | null;
  description: string | null; started_at: string; last_active: string;
}
interface RawSkill {
  id: string; plugin_name: string; skill_name: string; verb: string | null;
  invocation: string; areas: string; detects: string; produces: string;
  invokes: string; platform: string | null;
}

function appendLine(path: string, value: unknown): void {
  appendFileSync(path, JSON.stringify(value) + '\n', 'utf-8');
}

export async function migrateSqliteToJsonl(opts: {
  dbPath: string;
  nodesPath: string;
  edgesPath: string;
  sessionsPath: string;
  skillsPath: string;
}): Promise<{ nodes: number; edges: number; sessions: number; skills: number }> {
  if (!existsSync(opts.dbPath)) {
    throw new Error(`SQLite database not found: ${opts.dbPath}`);
  }

  let Database: (new (path: string) => { prepare: (sql: string) => { all: () => unknown[] }; close: () => void });
  try {
    const mod = await import('better-sqlite3');
    Database = mod.default;
  } catch {
    throw new Error(
      'better-sqlite3 not available. Install it to run migration:\n' +
      '  npm install better-sqlite3\n' +
      'Then retry, or migrate manually by exporting data from the old database.'
    );
  }

  const db = new Database(opts.dbPath);

  try {
    const nodes = db.prepare('SELECT * FROM nodes').all() as RawNode[];
    for (const r of nodes) {
      const node: Node = {
        id: r.id, type: r.type as Node['type'], content: r.content,
        sessionId: r.session_id, projectId: r.project_id ?? undefined,
        metadata: JSON.parse(r.metadata || '{}'),
        createdAt: r.created_at, updatedAt: r.updated_at,
        thoughtNumber: r.thought_number ?? undefined,
        totalThoughts: r.total_thoughts ?? undefined,
        branchId: r.branch_id ?? undefined,
        isRevision: r.is_revision === 1,
        revisesThought: r.revises_thought ?? undefined,
      };
      appendLine(opts.nodesPath, node);
    }

    const edges = db.prepare('SELECT * FROM edges').all() as RawEdge[];
    for (const r of edges) {
      const edge: Edge = {
        id: r.id, sourceId: r.source_id, targetId: r.target_id,
        type: r.type as Edge['type'], weight: r.weight,
        reasoning: r.reasoning ?? undefined, createdAt: r.created_at,
      };
      appendLine(opts.edgesPath, edge);
    }

    const sessions = db.prepare('SELECT * FROM sessions').all() as RawSession[];
    for (const r of sessions) {
      const session: Session = {
        id: r.id, projectId: r.project_id ?? undefined,
        projectPath: r.project_path ?? undefined,
        description: r.description ?? undefined,
        startedAt: r.started_at, lastActiveAt: r.last_active,
      };
      appendLine(opts.sessionsPath, session);
    }

    let skills: RawSkill[] = [];
    try {
      skills = db.prepare('SELECT * FROM skill_registry').all() as RawSkill[];
    } catch { /* table may not exist in older DBs */ }
    for (const r of skills) {
      const skill: SkillRegistryEntry = {
        id: r.id, pluginName: r.plugin_name, skillName: r.skill_name,
        verb: r.verb ?? undefined, invocation: r.invocation,
        areas: JSON.parse(r.areas), detects: JSON.parse(r.detects),
        produces: JSON.parse(r.produces), invokes: JSON.parse(r.invokes),
        platform: r.platform ?? undefined,
      };
      appendLine(opts.skillsPath, skill);
    }

    return { nodes: nodes.length, edges: edges.length, sessions: sessions.length, skills: skills.length };
  } finally {
    db.close();
  }
}
