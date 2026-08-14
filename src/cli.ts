import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatIndex, mergeIcons, parseIcon } from './sprite.ts';

interface CliOptions {
  inputDir: string;
  out: string;
  prefix?: string;
  title?: string;
}

class CliError extends Error {
  exitCode: number;

  constructor(message: string, exitCode = 2) {
    super(message);
    this.name = 'CliError';
    this.exitCode = exitCode;
  }
}

function valueAfter(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (!value || value.startsWith('-')) throw new CliError(`missing value for ${flag}`);
  return value;
}

function parseArgs(argv: string[]): CliOptions {
  let inputDir: string | undefined;
  let out = 'sprite.svg';
  let prefix: string | undefined;
  let title: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out' || arg === '-o') {
      out = valueAfter(argv, ++i, arg);
    } else if (arg === '--prefix') {
      prefix = valueAfter(argv, ++i, arg);
    } else if (arg === '--title') {
      title = valueAfter(argv, ++i, arg);
    } else if (arg === '--help' || arg === '-h') {
      throw new CliError('usage: sprite <icons-dir> [--out sprite.svg] [--prefix event-] [--title name]', 0);
    } else if (arg.startsWith('-')) {
      throw new CliError(`unknown flag: ${arg}`);
    } else if (!inputDir) {
      inputDir = arg;
    } else {
      throw new CliError(`unexpected argument: ${arg}`);
    }
  }

  if (!inputDir) throw new CliError('missing icons directory');
  return { inputDir, out, prefix, title };
}

function collectSvgFiles(root: string): string[] {
  const files: string[] = [];
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.svg') {
        files.push(fullPath);
      }
    }
  };
  walk(root);
  return files;
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    const root = resolve(options.inputDir);
    const files = collectSvgFiles(root);
    if (files.length === 0) throw new CliError(`no svg files under ${options.inputDir}`, 1);
    const icons = files.map((file) => parseIcon(relative(root, file), readFileSync(file, 'utf8')));
    const result = mergeIcons(icons, { prefix: options.prefix, title: options.title });
    writeFileSync(resolve(options.out), result.sprite, 'utf8');
    process.stdout.write(`${formatIndex(result.index)}${String.fromCharCode(10)}`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`sprite: ${message}${String.fromCharCode(10)}`);
    return error instanceof CliError ? error.exitCode : 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main();
}
