import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import type { SkillRegistryEntry } from '../engine/types.js';

export const recommendSkillsSchema = z.object({
  query: z.string().optional().describe('Free-text search across skill names, areas, and verbs'),
  area: z.string().optional().describe('Filter by area (e.g., accessibility, security, monetization, copy, architecture)'),
  verb: z.string().optional().describe('Filter by action verb (e.g., audit, create, refactor, research)'),
  platform: z.enum(['ios', 'android', 'web', 'all']).optional().describe('Filter by platform'),
  produces: z.string().optional().describe('Filter by node type the skill produces (e.g., detection, tech_debt, code_fact, decision)'),
  detects: z.string().optional().describe('Filter by what the skill detects (e.g., missing, needs-work)'),
});

export type RecommendSkillsInput = z.infer<typeof recommendSkillsSchema>;

function matchesQuery(skill: SkillRegistryEntry, query: string): boolean {
  const q = query.toLowerCase();
  return (
    skill.skillName.toLowerCase().includes(q) ||
    skill.pluginName.toLowerCase().includes(q) ||
    (skill.verb?.toLowerCase().includes(q) ?? false) ||
    skill.areas.some(a => a.toLowerCase().includes(q)) ||
    skill.detects.some(d => d.toLowerCase().includes(q)) ||
    skill.produces.some(p => p.toLowerCase().includes(q))
  );
}

export async function recommendSkillsHandler(graph: ThinkingGraph, input: RecommendSkillsInput) {
  // Build filter for structured fields
  const filter: Partial<SkillRegistryEntry> = {};
  if (input.verb) filter.verb = input.verb;
  if (input.platform) filter.platform = input.platform;

  // Query the registry
  let results = await graph.storage.querySkills(filter);

  // Apply free-text search
  if (input.query) {
    results = results.filter(s => matchesQuery(s, input.query!));
  }

  // Apply area filter (areas is an array, need partial match)
  if (input.area) {
    const area = input.area.toLowerCase();
    results = results.filter(s => s.areas.some(a => a.toLowerCase().includes(area)));
  }

  // Apply produces filter
  if (input.produces) {
    const produces = input.produces.toLowerCase();
    results = results.filter(s => s.produces.some(p => p.toLowerCase().includes(produces)));
  }

  // Apply detects filter
  if (input.detects) {
    const detects = input.detects.toLowerCase();
    results = results.filter(s => s.detects.some(d => d.toLowerCase().includes(detects)));
  }

  // Format results with invocation commands
  const skills = results.map(s => ({
    id: s.id,
    plugin: s.pluginName,
    skill: s.skillName,
    invocation: s.invocation,
    verb: s.verb,
    areas: s.areas,
    detects: s.detects,
    produces: s.produces,
    invokes: s.invokes,
    platform: s.platform,
  }));

  // Build suggestions for the agent
  const suggestions: { tool: string; when: string; example: Record<string, unknown> }[] = skills.slice(0, 3).map(s => ({
    tool: 'skill',
    when: `Invoke ${s.plugin}:${s.skill} to ${s.verb ?? 'run'} ${s.areas.length > 0 ? `(covers: ${s.areas.join(', ')})` : ''}`,
    example: { skill: `${s.plugin}:${s.skill}` },
  }));

  // If skills produce node types, suggest piping results back via learn
  if (skills.some(s => s.produces.length > 0)) {
    suggestions.push({
      tool: 'learn',
      when: 'After invoking a skill, store its key findings back in the graph',
      example: { skill: 'learn', content: '<skill findings>', type: 'skill_result' } as any,
    });
  }

  // If no local matches, suggest external skill discovery
  if (skills.length === 0) {
    const searchQuery = input.query ?? input.area ?? input.verb ?? '';
    suggestions.push({
      tool: 'skill',
      when: 'No installed skills match — search the marketplace for skills to install',
      example: { skill: 'find-skills', args: searchQuery },
    });
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        matchCount: skills.length,
        skills,
        ...(suggestions.length > 0 && { suggestions }),
      }),
    }],
  };
}
