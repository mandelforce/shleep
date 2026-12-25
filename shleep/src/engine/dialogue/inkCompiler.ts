import { Compiler } from 'inkjs/full';
import { INK_EXTERNALS } from './externals';

export interface InkFileResult {
  file: string;
  json: string | null;
  errors: string[];
  warnings: string[];
  knots: string[];
  /** EXTERNAL names the author declared that the engine does not offer. */
  unknownExternals: string[];
  /** VARs the file declares (bound from state before each conversation). */
  vars: string[];
}

const EXTERNAL_RE = /^\s*EXTERNAL\s+(\w+)\s*\(.*$/gm;
const VAR_RE = /^\s*VAR\s+(\w+)\s*=/gm;

/**
 * Compiles one ink file. The engine's whitelisted functions are declared for the
 * author automatically, so files only need EXTERNAL lines if they want Inky to see them.
 */
export function compileInkFile(file: string, source: string): InkFileResult {
  const declared = [...source.matchAll(EXTERNAL_RE)].map((m) => m[1]);
  const unknownExternals = declared.filter((n) => !(n in INK_EXTERNALS));
  const stripped = source.replace(EXTERNAL_RE, (line, name: string) => (name in INK_EXTERNALS ? `// ${line.trim()} (declared by the engine)` : line));
  const header = Object.entries(INK_EXTERNALS).map(([name, def]) => `EXTERNAL ${name}(${def.params.join(', ')})`).join('\n');
  // Keep line numbers stable for error messages: the header goes on one line per external,
  // so we report author line numbers by subtracting the header length.
  const headerLines = header.split('\n').length;
  const compiler = new Compiler(`${header}\n${stripped}`);
  const vars = [...source.matchAll(VAR_RE)].map((m) => m[1]);
  const fix = (msg: string) => msg.replace(/line (\d+)/, (_, n: string) => `line ${Number(n) - headerLines}`);
  try {
    const story = compiler.Compile();
    const json = story.ToJson() ?? null;
    const knots = [...story.mainContentContainer.namedContent.keys()].filter((k) => k !== 'global decl');
    return { file, json, errors: compiler.errors.map(fix), warnings: compiler.warnings.map(fix), knots, unknownExternals, vars };
  } catch {
    return { file, json: null, errors: compiler.errors.map(fix), warnings: compiler.warnings.map(fix), knots: [], unknownExternals, vars };
  }
}

export function compileInk(sources: Record<string, string>): Record<string, InkFileResult> {
  const out: Record<string, InkFileResult> = {};
  for (const [file, src] of Object.entries(sources)) out[file] = compileInkFile(file, src);
  return out;
}
