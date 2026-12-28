/**
 * Splits a shell command line into the commands it runs, with quoting understood.
 *
 * Covers what agents write: quotes, escapes, comments, heredocs, here-strings, separators, subshells,
 * arithmetic, command substitution and `bash -c`. It is not a full shell grammar. It does not understand
 * `case` patterns, and it skips heredoc bodies, also when they are a script for `bash`.
 */

/** Programs that run the command after them: the options that take a value, and how many words come first. */
const WRAPPERS = new Map([
  ['command', {}],
  ['env', { valueOptions: ['-u', '-C'] }],
  ['exec', {}],
  ['nice', { valueOptions: ['-n'] }],
  ['nohup', {}],
  ['npx', { valueOptions: ['-p', '--package'] }],
  ['proxy', {}],
  ['rtk', {}],
  ['sudo', { valueOptions: ['-u', '-g', '-h', '-p'] }],
  ['time', {}],
  ['timeout', { valueOptions: ['-s', '-k'], leadingWords: 1 }],
  ['xargs', { valueOptions: ['-I', '-n', '-P', '-L', '-s', '-d', '-a', '-E'] }],
]);
const KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!', '{']);
const SHELLS = new Set(['sh', 'bash', 'zsh']);
const ASSIGNMENT = /^\w+=/;
const HEREDOC = /^<<(-?)[ \t]*(?:'([^']+)'|"([^"]+)"|\\?([\w.-]+))/;
const LONGEST_HEREDOC_TAG = 200;

/** Index of the next `mark` that no backslash escapes, or the end of the text. */
function findUnescaped(source, mark, start) {
  let i = start;
  while (i < source.length && source[i] !== mark) i += source[i] === '\\' ? 2 : 1;
  return Math.min(i, source.length);
}

/** Index just past the arithmetic that opens with `((` at `start`, or -1 if this is not arithmetic. */
function endOfArithmetic(source, start) {
  if (!source.startsWith('((', start)) return -1;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === '(') depth++;
    if (source[i] === ')' && --depth === 0) return source[i - 1] === ')' ? i + 1 : -1;
  }
  return -1;
}

/** Index just past the bodies of the heredocs that were opened on the line ending at `start`. */
function skipHeredocs(source, start, heredocs) {
  return heredocs.reduce((position, { tag, indented }) => {
    let lineStart = position;
    while (lineStart < source.length) {
      const newline = source.indexOf('\n', lineStart);
      const lineEnd = newline === -1 ? source.length : newline;
      const line = source.slice(lineStart, lineEnd).replace(/\r$/, '');
      lineStart = lineEnd + 1;
      if ((indented ? line.replace(/^\t+/, '') : line) === tag) break;
    }
    return Math.min(lineStart, source.length);
  }, start);
}

/**
 * Reads commands from `start`, each as {words, before, previous, readsStatus}:
 *   words        list of {text, globs}. `globs` has the index in `source` of each character that the
 *                shell would expand as a pattern.
 *   before       the separators between this command and the previous one, such as `|` or `;`.
 *   previous     the command before it at the same level, or null.
 *   readsStatus  whether the shell expands `$?` in it.
 * Inside `$(`, stops after the `)` that closes it. Returns the commands, including nested ones, and the
 * index where reading stopped.
 */
function scan(source, start, isSubstitution = false) {
  const nested = [];
  const commands = [];
  let words = [];
  let separators = '';
  let readsStatus = false;
  let heredocs = [];
  let word = null;
  let depth = 0;
  let i = start;

  const append = (text, globs = []) => {
    word = { text: (word?.text ?? '') + text, globs: [...(word?.globs ?? []), ...globs] };
  };
  const endWord = () => {
    if (word) words.push(word);
    word = null;
  };
  const endCommand = (separator) => {
    endWord();
    if (words.length > 0) {
      commands.push({ words, before: separators, previous: commands.at(-1) ?? null, readsStatus });
      words = [];
      separators = '';
      readsStatus = false;
    }
    separators += separator;
  };

  /** Reads an expansion at `i`, inside or outside double quotes. Returns false if there is none. */
  const readExpansion = () => {
    if (source.startsWith('$?', i)) {
      readsStatus = true;
      i += 2;
    } else if (source[i] === '`') {
      const end = findUnescaped(source, '`', i + 1);
      nested.push(...scan(source.slice(0, end), i + 1).commands);
      i = end + 1;
    } else if (source.startsWith('$(', i)) {
      const arithmeticEnd = endOfArithmetic(source, i + 1);
      const inner = arithmeticEnd === -1 ? scan(source, i + 2, true) : { commands: [], end: arithmeticEnd };
      nested.push(...inner.commands);
      i = inner.end;
    } else if (source.startsWith('${', i)) {
      i = findUnescaped(source, '}', i) + 1;
    } else {
      return false;
    }
    append('$');
    return true;
  };

  const readDoubleQuoted = () => {
    append('');
    i++;
    while (i < source.length && source[i] !== '"') {
      if (readExpansion()) continue;
      if (source[i] === '\\') i++;
      append(source[i] ?? '');
      i++;
    }
    i++;
  };

  /** Reads '...' or $'...'. Only the second form has escapes. */
  const readSingleQuoted = () => {
    const isAnsi = source[i] === '$';
    const from = i + (isAnsi ? 2 : 1);
    const plainEnd = source.indexOf("'", from);
    const end = isAnsi ? findUnescaped(source, "'", from) : plainEnd === -1 ? source.length : plainEnd;
    append(source.slice(from, end));
    i = end + 1;
  };

  /** Reads `<<<`, `<<TAG`, `>&` or `&>` at `i`. Returns false if there is none. */
  const readRedirection = () => {
    if (source.startsWith('<<<', i)) {
      endWord();
      i += 3;
      return true;
    }
    const heredoc = source.startsWith('<<', i) ? source.slice(i, i + LONGEST_HEREDOC_TAG).match(HEREDOC) : null;
    if (heredoc) {
      endWord();
      heredocs = [...heredocs, { tag: heredoc[2] ?? heredoc[3] ?? heredoc[4], indented: heredoc[1] === '-' }];
      i += heredoc[0].length;
      return true;
    }
    if (!source.startsWith('>&', i) && !source.startsWith('&>', i)) return false;
    append(source.slice(i, i + 2));
    i += 2;
    return true;
  };

  while (i < source.length) {
    const char = source[i];
    const arithmeticEnd = char === '(' && !word ? endOfArithmetic(source, i) : -1;
    if (char === '\\') {
      if (source[i + 1] !== '\n') append(source[i + 1] ?? '');
      i += 2;
    } else if (char === "'" || source.startsWith("$'", i)) {
      readSingleQuoted();
    } else if (char === '"') {
      readDoubleQuoted();
    } else if (readExpansion() || readRedirection()) {
      continue;
    } else if (arithmeticEnd !== -1) {
      i = arithmeticEnd;
    } else if (char === '#' && !word) {
      const newline = source.indexOf('\n', i);
      i = newline === -1 ? source.length : newline;
    } else if (' \t\r'.includes(char)) {
      endWord();
      i++;
    } else if (char === '\n') {
      endCommand(char);
      i = skipHeredocs(source, i + 1, heredocs);
      heredocs = [];
    } else if (char === ')' && isSubstitution && depth === 0) {
      i++;
      break;
    } else if (';|&()'.includes(char)) {
      if (char === '(') depth++;
      if (char === ')') depth--;
      endCommand(char);
      i++;
    } else {
      const isGlob = '*?['.includes(char) && source[i - 1] !== '$';
      append(char, isGlob ? [i] : []);
      i++;
    }
  }
  endCommand('');
  return { commands: [...commands, ...nested], end: Math.min(i, source.length) };
}

/** Index of the first word after a wrapper's own options and leading words. */
function skipWrapper(words, start, { valueOptions = [], leadingWords = 0 }) {
  let i = start;
  while (words[i]?.text.startsWith('-')) i += valueOptions.includes(words[i].text) ? 2 : 1;
  return i + leadingWords;
}

/** Drops leading keywords, assignments and wrappers such as `sudo`, then names the program. */
function toCommand(words) {
  let start = 0;
  while (start < words.length) {
    const { text } = words[start];
    if (WRAPPERS.has(text)) start = skipWrapper(words, start + 1, WRAPPERS.get(text));
    else if (KEYWORDS.has(text) || ASSIGNMENT.test(text)) start++;
    else break;
  }
  const program = (words[start]?.text ?? '').split('/').at(-1);
  return { program, args: words.slice(start + 1) };
}

/** The script in `bash -c <script>`, or null. */
function inlineScript({ program, args }) {
  if (!SHELLS.has(program)) return null;
  const flag = args.findIndex(({ text }) => /^-\w*c$/.test(text));
  return flag === -1 ? null : (args[flag + 1]?.text ?? null);
}

/**
 * Returns every command in `source` as {program, args, before, previous, readsStatus}, where each arg is
 * {text, globs} and `previous` is {program, args, before}. See `scan` for the last three. A command from a
 * `bash -c` script has `isInline` set: its `globs` are indexes in that script, not in `source`.
 */
export function parseCommands(source) {
  const parsed = scan(source, 0).commands.map(({ words, before, previous, readsStatus }) => ({
    ...toCommand(words),
    before,
    previous: previous && { ...toCommand(previous.words), before: previous.before },
    readsStatus,
  }));
  const scripts = parsed.map(inlineScript).filter((script) => script !== null);
  return [...parsed, ...scripts.flatMap(parseCommands).map((command) => ({ ...command, isInline: true }))];
}
