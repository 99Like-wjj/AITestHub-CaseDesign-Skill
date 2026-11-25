import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';

const [workspace] = process.argv.slice(2);
assert(
  workspace && isAbsolute(workspace),
  'Pass an absolute AITestHub build root.',
);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const catalogPath = 'tooling/local-client/dist/contracts/current.json';
const catalogBytes = await readFile(resolve(workspace, catalogPath));
const catalog = JSON.parse(catalogBytes.toString('utf8'));
assert.equal(catalog.schemaVersion, 'ath.local-sdk-contract.v1');
assert.equal(catalog.protocolVersion, '2026-07-28');

const consumed = {
  ath_reviews: [
    'opinions',
    'pending-suggestions',
    'optimization-notes',
    'preview-approve',
    'approve',
  ],
  ath_operation_status: ['get'],
};
function branches(schema) {
  return Array.isArray(schema.anyOf)
    ? schema.anyOf.flatMap(branches)
    : [schema];
}
const tools = Object.entries(consumed).map(([name, operations]) => {
  const official = catalog.tools.find(
    (tool) => tool.name === name,
  )?.inputSchema;
  assert(official, 'Missing tool ' + name);
  assert(
    !official.$defs,
    'The selected operation export requires inline schemas',
  );
  const anyOf = branches(official).filter((branch) =>
    operations.includes(branch.properties?.op?.const),
  );
  for (const op of operations)
    assert(
      anyOf.some((branch) => branch.properties?.op?.const === op),
      name + '/' + op,
    );
  return { name, inputSchema: { $schema: official.$schema, anyOf } };
});
const provenance = {
  protocolVersion: catalog.protocolVersion,
  structuralValidationOnly: true,
  serverRemainsBusinessAuthority: true,
  files: { 'current.json': sha(catalogBytes) },
  sourceHashes: Object.fromEntries(
    await Promise.all(
      ['assets.ts', 'mcp.ts', 'ui-reviews.ts'].map(async (file) => {
        const path = 'packages/contracts/src/' + file;
        return [path, sha(await readFile(resolve(workspace, path)))];
      }),
    ),
  ),
};
await writeFile(
  new URL('../src/published-contracts.json', import.meta.url),
  JSON.stringify({ provenance, tools }, null, 2) + '\n',
);
console.log(JSON.stringify({ tools: consumed, ...provenance }));
