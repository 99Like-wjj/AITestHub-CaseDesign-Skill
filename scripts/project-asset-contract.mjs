import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';

const [workspace] = process.argv.slice(2);
assert(
  workspace && isAbsolute(workspace),
  'Pass the absolute AITestHub build root.',
);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const operations = [
  'get',
  'create-set',
  'create-scenario',
  'create-case',
  'revise',
  'directory',
  'directory-preview',
  'save-directory',
  'import-preview',
  'import-ui',
];

// S01 submits only UI asset drafts. Remove the API leaf from a mixed content union.
function uiContentOnly(value) {
  if (Array.isArray(value)) return value.map(uiContentOnly);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, part]) => {
      const mixedContent =
        (key === 'anyOf' || key === 'oneOf') &&
        Array.isArray(part) &&
        part.length === 2 &&
        part.some((entry) => entry?.properties?.kind?.const === 'UI') &&
        part.some((entry) => entry?.properties?.kind?.const === 'API');
      return [
        key,
        uiContentOnly(
          mixedContent
            ? part.filter((entry) => entry?.properties?.kind?.const !== 'API')
            : part,
        ),
      ];
    }),
  );
}

function reachableDefinitions(schema) {
  const { $defs: definitions = {}, ...root } = schema;
  const used = new Set();
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (typeof value.$ref === 'string') {
      const match = /^#\/\$defs\/([^/]+)$/.exec(value.$ref);
      assert(match, 'Unsupported schema reference: ' + value.$ref);
      const key = match[1].replaceAll('~1', '/').replaceAll('~0', '~');
      assert(
        Object.hasOwn(definitions, key),
        'Missing schema definition: ' + key,
      );
      if (!used.has(key)) {
        used.add(key);
        visit(definitions[key]);
      }
    }
    for (const child of Object.values(value)) visit(child);
  }
  visit(root);
  return used.size
    ? {
        ...root,
        $defs: Object.fromEntries(
          Object.entries(definitions).filter(([key]) => used.has(key)),
        ),
      }
    : root;
}

const catalogBytes = await readFile(
  resolve(workspace, 'tooling/local-client/dist/contracts/current.json'),
);
const catalog = JSON.parse(catalogBytes.toString('utf8'));
assert.equal(catalog.schemaVersion, 'ath.local-sdk-contract.v1');
const toolInput = catalog.tools.find(
  (item) => item.name === 'ath_assets',
)?.inputSchema;
assert(
  Array.isArray(toolInput?.anyOf),
  'The official catalogue must contain ath_assets operation branches.',
);
const operationName = (branch) => branch.properties?.op?.const;
const anyOf = toolInput.anyOf.filter((branch) =>
  operations.includes(operationName(branch)),
);
for (const operation of operations)
  assert(
    anyOf.some((branch) => operationName(branch) === operation),
    'Missing official asset operation: ' + operation,
  );
const toolInputSchema = reachableDefinitions(
  uiContentOnly({ ...toolInput, anyOf }),
);

const { assetSchema, setContentSchema } = await import(
  pathToFileURL(resolve(workspace, 'dist/packages/contracts/src/assets.js'))
    .href
);
const { scenarioContentSchema, uiCaseContentSchema } = await import(
  pathToFileURL(resolve(workspace, 'dist/packages/contracts/src/domain.js'))
    .href
);
const uiAsset = assetSchema.safeExtend({
  kind: z.literal('UI'),
  content: z.union([
    setContentSchema,
    scenarioContentSchema.safeExtend({ kind: z.literal('UI') }),
    uiCaseContentSchema,
  ]),
});
const schema = z.toJSONSchema(uiAsset, {
  target: 'draft-2020-12',
  unrepresentable: 'throw',
  io: 'input',
  reused: 'ref',
});
assert(
  schema.properties?.requirementBasis,
  'The build must include requirement-basis receipts.',
);
const numberInput = catalog.tools.find(
  (tool) => tool.name === 'ath_business_numbers',
)?.inputSchema;
assert(numberInput?.properties?.references, 'Missing official number query.');
const { businessNumberResultSchema } = await import(
  pathToFileURL(
    resolve(workspace, 'dist/packages/contracts/src/business-numbers.js'),
  ).href
);
const { uiCaseImportReceiptSchema } = await import(
  pathToFileURL(
    resolve(workspace, 'dist/packages/contracts/src/ui-case-import.js'),
  ).href
);
const outputOptions = {
  target: 'draft-2020-12',
  unrepresentable: 'throw',
  io: 'output',
  reused: 'ref',
};
const importReceipt = z.toJSONSchema(uiCaseImportReceiptSchema, outputOptions);
assert(
  JSON.stringify(importReceipt).includes('"caseNumber"'),
  'The platform build must include UI case numbers.',
);
const numberLookup = {
  name: 'ath_business_numbers',
  inputSchema: reachableDefinitions(numberInput),
  outputSchema: z.toJSONSchema(businessNumberResultSchema, outputOptions),
};
const sourceFiles = [
  'assets.ts',
  'domain.ts',
  'base.ts',
  'ui-case-import.ts',
  'business-numbers.ts',
];
const sourceHashes = Object.fromEntries(
  await Promise.all(
    sourceFiles.map(async (file) => [
      'packages/contracts/src/' + file,
      sha(await readFile(resolve(workspace, 'packages/contracts/src', file))),
    ]),
  ),
);
await writeFile(
  new URL('../src/current-asset.contract.json', import.meta.url),
  JSON.stringify(
    {
      component: 'assets.assetSchema',
      sourceHashes,
      catalogSha256: sha(catalogBytes),
      operations,
      schema,
      toolInputSchema,
      importReceipt,
      numberLookup,
    },
    null,
    2,
  ) + '\n',
);
