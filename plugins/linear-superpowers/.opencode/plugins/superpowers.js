/**
 * Linear-Superpowers plugin for OpenCode
 *
 * Injects superpower skills paths and session bootstrap content.
 */

import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const extractAndStripFrontmatter = (content) => {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { frontmatter: {}, content };
  const frontmatterStr = match[1];
  const body = match[2];
  const frontmatter = {};
  for (const line of frontmatterStr.split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '');
      frontmatter[key] = value;
    }
  }
  return { frontmatter, content: body };
};

export const SuperpowersPlugin = async ({ directory }) => {
  const superpowersRoot = path.resolve(__dirname, '../..');
  const skillsDir = path.join(superpowersRoot, 'skills');

  const getBootstrapContent = () => {
    const skillPath = path.join(skillsDir, 'using-superpowers', 'SKILL.md');
    if (!fs.existsSync(skillPath)) return null;
    const fullContent = fs.readFileSync(skillPath, 'utf8');
    const { content } = extractAndStripFrontmatter(fullContent);

    return `<EXTREMELY_IMPORTANT>
You have superpowers.

**IMPORTANT: The using-superpowers skill content is included below. It is ALREADY LOADED — you are currently following it. Do NOT use the skill tool to load "using-superpowers" again.**

${content}

**Tool Mapping for OpenCode:**
- \`TodoWrite\` → \`todowrite\`
- \`Task\` with subagents → use \`@mention\` syntax
- \`Skill\` tool → OpenCode's native \`skill\` tool
- \`Read\`, \`Write\`, \`Edit\`, \`Bash\` → your native tools
</EXTREMELY_IMPORTANT>`;
  };

  return {
    config: async (config) => {
      config.skills = config.skills || {};
      config.skills.paths = config.skills.paths || [];
      if (!config.skills.paths.includes(skillsDir)) {
        config.skills.paths.push(skillsDir);
      }
    },

    'experimental.chat.messages.transform': async (_input, output) => {
      const bootstrap = getBootstrapContent();
      if (!bootstrap || !output.messages?.length) return;
      const firstUser = output.messages.find(m => m.info?.role === 'user');
      if (!firstUser || !firstUser.parts?.length) return;
      if (firstUser.parts.some(p => p.type === 'text' && p.text?.includes('EXTREMELY_IMPORTANT'))) return;
      const ref = firstUser.parts[0];
      firstUser.parts.unshift({ ...ref, type: 'text', text: bootstrap });
    },

    event: async ({ event }) => {
      if (event.type === 'session.created') {
        const homeDir = os.homedir();
        let linearTeamKey = '';
        let linearCliAvailable = false;

        try {
          const { execSync } = await import('child_process');
          if (execSync('which linear-cli', { encoding: 'utf8', stdio: 'pipe' }).trim()) {
            linearCliAvailable = true;
            const searchDir = process.cwd();
            const envLinearTeam = process.env.LINEAR_TEAM_KEY;
            if (envLinearTeam) {
              linearTeamKey = envLinearTeam;
            } else {
              let dir = searchDir;
              while (dir !== '/') {
                const tomlPath = path.join(dir, '.linear.toml');
                if (fs.existsSync(tomlPath)) {
                  const content = fs.readFileSync(tomlPath, 'utf8');
                  const match = content.match(/^\s*key\s*=\s*"?([^"]+)"?/m);
                  if (match) linearTeamKey = match[1].trim();
                  break;
                }
                dir = path.dirname(dir);
              }
            }
          }
        } catch {}

        if (linearTeamKey || linearCliAvailable) {
          const linearContext = linearTeamKey
            ? `\n\n**Linear Team Context:** Team key is \`${linearTeamKey}\`. Use \`--team ${linearTeamKey}\` for all linear-* skills.`
            : '\n\n**Linear CLI:** Available but no team detected. Ask the user which team to use.';
          try {
            const { client } = await import('@anthropic-ai/sdk').catch(() => ({ client: null }));
          } catch {}
        }
      }
    }
  };
};
