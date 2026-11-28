import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';

const [workspace, kind] = process.argv.slice(2);
if (!workspace || !isAbsolute(workspace) || (kind !== 'UI' && kind !== 'API'))
  throw new Error('Pass the absolute AITestHub source root and UI or API.');

const root = fileURLToPath(new URL('../', import.meta.url));
const localBuild = resolve(root, '.local-build');
await mkdir(localBuild, { recursive: true });
const output = await mkdtemp(resolve(localBuild, 'case-content-'));
const source = resolve(workspace, 'packages/contracts/src');
const api = kind === 'API';
const definition = resolve(source, api ? 'domain.ts' : 'ui-case-import.ts');
execFileSync(
  process.execPath,
  [
    resolve(root, 'node_modules/typescript/bin/tsc'),
    '--ignoreConfig',
    '--target',
    'ES2024',
    '--module',
    'NodeNext',
    '--strict',
    '--rootDir',
    source,
    '--outDir',
    output,
    definition,
  ],
  { cwd: workspace, stdio: 'inherit' },
);

const { apiCaseContentSchema, uiCaseContentSchema } = await import(
  pathToFileURL(resolve(output, 'domain.js')).href
);
const uiDraft = api
  ? undefined
  : (await import(pathToFileURL(resolve(output, 'ui-case-import.js')).href))
      .uiCaseDesignDraftSchema;
const schema = z.toJSONSchema(
  api ? apiCaseContentSchema : uiCaseContentSchema,
  {
    target: 'draft-2020-12',
    unrepresentable: 'throw',
    io: 'input',
    reused: 'ref',
  },
);
const sourceFiles = [
  'domain.ts',
  'base.ts',
  ...(api
    ? [
        'source-links.ts',
        'api-multipart.ts',
        'api-stage-actions.ts',
        'api-shared-scripts.ts',
      ]
    : [
        'assets.ts',
        'ui-case-import.ts',
        'requirements.ts',
        'source-links.ts',
        'api-multipart.ts',
        'api-stage-actions.ts',
        'api-shared-scripts.ts',
      ]),
];
const sourceHashes = Object.fromEntries(
  await Promise.all(
    sourceFiles.map(async (name) => [
      `packages/contracts/src/${name}`,
      createHash('sha256')
        .update(await readFile(resolve(source, name)))
        .digest('hex'),
    ]),
  ),
);
const projection = {
  component: api ? 'domain.apiCaseContentSchema' : 'domain.uiCaseContentSchema',
  sourceHashes,
  schema,
  ...(uiDraft
    ? {
        draftSchema: z.toJSONSchema(uiDraft, {
          target: 'draft-2020-12',
          unrepresentable: 'throw',
          io: 'input',
          reused: 'ref',
        }),
      }
    : {}),
};
await writeFile(
  resolve(root, `src/${kind.toLowerCase()}-content.contract.json`),
  JSON.stringify(projection, null, 2) + '\n',
);
