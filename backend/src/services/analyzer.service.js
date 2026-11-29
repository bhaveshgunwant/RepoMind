import { getFileContent } from './github.service.js';

const PRIORITY_FILES = [
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'Cargo.toml',
  'go.mod',
  'pom.xml',
  'build.gradle',
  'composer.json',
  'Gemfile',
  'README.md',
  'readme.md',
  'docker-compose.yml',
  'Dockerfile',
  '.env.example',
  'tsconfig.json',
  'vite.config.js',
  'vite.config.ts',
  'next.config.js',
  'next.config.mjs',
];

const SOURCE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.py', '.go', '.rs', '.java', '.kt',
  '.rb', '.php', '.cs', '.cpp', '.c', '.h', '.vue', '.svelte', '.sql', '.md', '.json', '.yml', '.yaml',
]);

const IGNORED_PREFIXES = [
  'node_modules/',
  'dist/',
  'build/',
  '.git/',
  'vendor/',
  '__pycache__/',
  '.next/',
  'coverage/',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
];

const MAX_KEY_FILES = 22;
const MAX_FILE_CHARS = 7500;
const MAX_FILE_BYTES = 120_000;

function isIgnored(filePath) {
  return IGNORED_PREFIXES.some((prefix) => filePath.startsWith(prefix) || filePath.includes(`/${prefix}`));
}

function getExtension(filePath) {
  const idx = filePath.lastIndexOf('.');
  return idx === -1 ? '' : filePath.slice(idx).toLowerCase();
}

function scoreFile(item) {
  const lower = item.path.toLowerCase();
  const base = item.path.split('/').pop();

  if (PRIORITY_FILES.includes(base) || PRIORITY_FILES.includes(lower)) {
    return 100 - item.path.split('/').length * 2;
  }

  let score = 0;
  if (/^(src|app|backend|frontend|server|client|api|lib|core|routes|controllers|services|models|components|pages)\//i.test(item.path)) {
    score += 40;
  }
  if (/(index|main|app|server|routes|router|config|schema|model)\./i.test(base)) {
    score += 30;
  }
  if (item.path.split('/').length <= 3) {
    score += 15;
  }
  if (item.size > 200 && item.size < 35000) {
    score += 10;
  }
  return score;
}

function parseDependenciesFromFiles(keyFiles) {
  const runtime = new Set();
  const dev = new Set();
  const other = new Set();

  for (const file of keyFiles) {
    const base = file.path.split('/').pop();
    if (base === 'package.json') {
      try {
        const pkg = JSON.parse(file.content);
        Object.keys(pkg.dependencies || {}).forEach((d) => runtime.add(d));
        Object.keys(pkg.devDependencies || {}).forEach((d) => dev.add(d));
      } catch {
        // ignore malformed package.json
      }
    } else if (base === 'requirements.txt') {
      file.content
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'))
        .forEach((l) => runtime.add(l.split(/[=<>!~]/)[0].trim()));
    } else if (base === 'go.mod') {
      const matches = file.content.matchAll(/^\s*([^\s/]+\/[^\s]+)\s+v/gm);
      for (const m of matches) runtime.add(m[1]);
    }
  }

  return {
    runtime: Array.from(runtime).slice(0, 40),
    dev: Array.from(dev).slice(0, 30),
    other: Array.from(other).slice(0, 20),
  };
}

function detectTechStack(metadata, filePaths, dependencies) {
  const stack = new Set();
  if (metadata.language && metadata.language !== 'Unknown') {
    stack.add(metadata.language);
  }

  const allDeps = new Set([...dependencies.runtime, ...dependencies.dev].map((d) => d.toLowerCase()));
  const depChecks = [
    ['react', 'React'],
    ['next', 'Next.js'],
    ['vue', 'Vue.js'],
    ['svelte', 'Svelte'],
    ['express', 'Express.js'],
    ['fastify', 'Fastify'],
    ['nestjs', 'NestJS'],
    ['@nestjs/core', 'NestJS'],
    ['mongoose', 'MongoDB / Mongoose'],
    ['mongodb', 'MongoDB'],
    ['prisma', 'Prisma'],
    ['pg', 'PostgreSQL'],
    ['tailwindcss', 'Tailwind CSS'],
    ['vite', 'Vite'],
    ['typescript', 'TypeScript'],
    ['fastapi', 'FastAPI'],
    ['django', 'Django'],
    ['flask', 'Flask'],
    ['@google/genai', 'Google Gemini API'],
    ['openai', 'OpenAI API'],
  ];

  for (const [pkg, label] of depChecks) {
    if (allDeps.has(pkg)) stack.add(label);
  }

  if (filePaths.some((p) => p.endsWith('Dockerfile') || p.endsWith('docker-compose.yml'))) {
    stack.add('Docker');
  }
  if (filePaths.some((p) => p.endsWith('.ts') || p.endsWith('.tsx'))) {
    stack.add('TypeScript');
  }
  if (filePaths.some((p) => p.endsWith('.py'))) {
    stack.add('Python');
  }

  return Array.from(stack);
}

export async function collectAndStructureRepo({ owner, repo, branch, metadata, tree, token }) {
  const blobs = tree.items.filter(
    (item) =>
      item.type === 'blob' &&
      !isIgnored(item.path) &&
      item.size <= MAX_FILE_BYTES &&
      (SOURCE_EXTENSIONS.has(getExtension(item.path)) || PRIORITY_FILES.includes(item.path.split('/').pop()))
  );

  const directories = tree.items.filter((item) => item.type === 'tree' && !isIgnored(item.path));
  const topLevelEntries = Array.from(
    new Set(tree.items.map((item) => item.path.split('/')[0]).filter(Boolean))
  ).slice(0, 40);

  const ranked = [...blobs].sort((a, b) => scoreFile(b) - scoreFile(a)).slice(0, MAX_KEY_FILES);

  const keyFiles = [];
  await Promise.all(
    ranked.map(async (item) => {
      try {
        const content = await getFileContent(owner, repo, item.path, branch, token);
        if (content) {
          keyFiles.push({
            path: item.path,
            size: item.size,
            language: getExtension(item.path).replace('.', '') || 'text',
            content:
              content.length > MAX_FILE_CHARS
                ? `${content.slice(0, MAX_FILE_CHARS)}\n\n... [truncated]`
                : content,
          });
        }
      } catch {
        // skip unreadable individual files
      }
    })
  );

  // Preserve deterministic order
  keyFiles.sort((a, b) => a.path.localeCompare(b.path));

  const filePaths = tree.items
    .filter((i) => i.type === 'blob' && !isIgnored(i.path))
    .map((i) => i.path)
    .slice(0, 350);

  const dependencies = parseDependenciesFromFiles(keyFiles);
  const techStack = detectTechStack(metadata, filePaths, dependencies);

  return {
    treeSummary: {
      totalFiles: blobs.length,
      totalDirectories: directories.length,
      topLevelEntries,
      filePaths,
    },
    dependencies,
    techStack,
    keyFiles,
  };
}

export function buildRepoContextPrompt(analysis) {
  const { owner, repo, branch, metadata, techStack, dependencies, treeSummary, architectureSummary, keyFiles } =
    analysis;

  const filesSection = keyFiles
    .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
    .join('\n\n');

  return [
    `Repository: ${owner}/${repo} (Branch: ${branch})`,
    `Description: ${metadata?.description || 'N/A'}`,
    `Primary Language: ${metadata?.language || 'Unknown'}`,
    `Detected Tech Stack: ${(techStack || []).join(', ') || 'Unknown'}`,
    `Runtime Dependencies: ${(dependencies?.runtime || []).join(', ') || 'None detected'}`,
    `Dev Dependencies: ${(dependencies?.dev || []).join(', ') || 'None detected'}`,
    architectureSummary?.purpose ? `Purpose: ${architectureSummary.purpose}` : '',
    architectureSummary?.architecture ? `Architecture: ${architectureSummary.architecture}` : '',
    `Top-Level Entries: ${(treeSummary?.topLevelEntries || []).join(', ')}`,
    `Sample File Paths (${treeSummary?.filePaths?.length || 0} shown):\n${(treeSummary?.filePaths || []).slice(0, 150).join('\n')}`,
    `\nKey Source & Config Files:\n${filesSection}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
