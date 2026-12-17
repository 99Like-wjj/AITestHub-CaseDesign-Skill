import { z } from 'zod';
import snapshot from './published-contracts.json' with { type: 'json' };
import currentApi from './api-content.contract.json' with { type: 'json' };
import currentUi from './ui-content.contract.json' with { type: 'json' };
import currentAsset from './current-asset.contract.json' with { type: 'json' };
import { CaseDesignError } from './ports.js';

// Copied by the hash-checking development importer, never fetched at runtime.
const tools = new Map<string, unknown>(
  snapshot.tools.map((t) => [t.name, t.inputSchema]),
);
const validators = new Map<string, z.ZodType[]>();
const wrapperSchema = z.strictObject({
  $schema: z.string().optional(),
  type: z.literal('object').optional(),
  anyOf: z.array(z.unknown()),
  $defs: z.record(z.string(), z.unknown()).optional(),
});
function namespaceReferences(value: unknown, prefix: string): unknown {
  if (Array.isArray(value))
    return value.map((item) => namespaceReferences(item, prefix));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, part]) => [
      key,
      key === '$ref' && typeof part === 'string' && part.startsWith('#/$defs/')
        ? `#/$defs/${prefix}${part.slice('#/$defs/'.length)}`
        : namespaceReferences(part, prefix),
    ]),
  );
}
function namespaceContentContract(raw: unknown, prefix: string) {
  const contract = z.record(z.string(), z.unknown()).parse(raw);
  const definitions = z
    .record(z.string(), z.unknown())
    .parse(contract.$defs ?? {});
  const defs = Object.fromEntries(
    Object.entries(definitions).map(([key, value]) => [
      `${prefix}${key}`,
      namespaceReferences(value, prefix),
    ]),
  );
  const leaf = namespaceReferences(
    Object.fromEntries(
      Object.entries(contract).filter(
        ([key]) => key !== '$schema' && key !== '$defs',
      ),
    ),
    prefix,
  );
  return { leaf, defs };
}
const uiContent = namespaceContentContract(
  currentUi.schema,
  'currentUiContent_',
);
const caseContentMarker = z.object({
  properties: z.object({
    kind: z.object({ const: z.enum(['UI', 'API']) }),
    scenarioId: z.object({}),
    testPoint: z.object({}),
  }),
});
function currentCaseLeaves(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(currentCaseLeaves);
  if (!value || typeof value !== 'object') return value;
  const marker = caseContentMarker.safeParse(value);
  if (marker.success && marker.data.properties.kind.const === 'UI')
    return uiContent.leaf;
  return Object.fromEntries(
    Object.entries(value).map(([key, part]) => [key, currentCaseLeaves(part)]),
  );
}
function currentSchema(raw: unknown) {
  const projected = z
    .record(z.string(), z.unknown())
    .parse(currentCaseLeaves(raw));
  const defs = z.record(z.string(), z.unknown()).parse(projected.$defs ?? {});
  return z.fromJSONSchema({
    ...projected,
    $defs: { ...defs, ...uiContent.defs },
  } as Parameters<typeof z.fromJSONSchema>[0]);
}
function branchesFor(raw: unknown, op: string): Record<string, unknown>[] {
  const branch = z.record(z.string(), z.unknown()).parse(raw);
  const discriminator = z
    .object({ properties: z.object({ op: z.object({ const: z.string() }) }) })
    .safeParse(raw);
  if (discriminator.success)
    return discriminator.data.properties.op.const === op ? [branch] : [];
  const wrapper = wrapperSchema.parse(raw);
  return wrapper.anyOf.flatMap((value) => branchesFor(value, op));
}
const numberLookupInput = z.fromJSONSchema(
  z
    .record(z.string(), z.unknown())
    .parse(currentAsset.numberLookup.inputSchema),
);
const numberLookupOutput = z.fromJSONSchema(
  z
    .record(z.string(), z.unknown())
    .parse(currentAsset.numberLookup.outputSchema),
);
const importReceipt = z.fromJSONSchema(
  z.record(z.string(), z.unknown()).parse(currentAsset.importReceipt),
);
export function assertPublishedNumberResult(raw: unknown) {
  numberLookupOutput.parse(raw);
}
export function assertPublishedImportReceipt(raw: unknown) {
  importReceipt.parse(raw);
}
const asset = z.fromJSONSchema(
  currentAsset.schema as Parameters<typeof z.fromJSONSchema>[0],
);
export const contractProvenance = Object.freeze(snapshot.provenance);
export function assertPublishedInput(
  name: string,
  args: Record<string, unknown>,
): void {
  if (name === currentAsset.numberLookup.name) {
    numberLookupInput.parse(args);
    return;
  }
  if (name === 'ath_assets') {
    const candidate = z
      .object({
        input: z
          .object({
            kind: z.string().optional(),
            content: z.object({ kind: z.string().optional() }).optional(),
          })
          .optional(),
      })
      .safeParse(args);
    const input = candidate.success ? candidate.data.input : undefined;
    if (input?.kind === 'API' || input?.content?.kind === 'API')
      throw new CaseDesignError(
        'UNSUPPORTED_DRAFT',
        '项目级 API 资产通过接口回归 Skill 的原生工具交接。',
      );
  }
  const raw =
    name === 'ath_assets' ? currentAsset.toolInputSchema : tools.get(name);
  if (!raw)
    throw new CaseDesignError(
      'UNSUPPORTED_TOOL',
      '本业务包没有该已发布结构契约。',
    );
  const op = z.object({ op: z.string() }).parse(args).op,
    cacheKey = `${name}/${op}`;
  let schemas = validators.get(cacheKey);
  if (!schemas) {
    const root = z.record(z.string(), z.unknown()).parse(raw),
      branches = branchesFor(raw, op);
    if (!branches.length)
      throw new CaseDesignError(
        'UNSUPPORTED_TOOL_OPERATION',
        '发布契约没有此精确op。',
      );
    schemas = branches.map((branch) =>
      currentSchema({
        ...branch,
        ...(root.$defs ? { $defs: root.$defs } : {}),
      }),
    );
    validators.set(cacheKey, schemas);
  }
  // Exact op selection avoids observed whole-root anyOf+$defs conversion loosening.
  // Only check validity; never submit transformed/stripped parse output.
  if (schemas.some((schema) => schema.safeParse(args).success)) return;
  schemas[0]!.parse(args);
}
const authoredDraft = z.fromJSONSchema(
  currentUi.draftSchema as Parameters<typeof z.fromJSONSchema>[0],
);
export function assertPublishedUiDraft(value: unknown) {
  authoredDraft.parse(value);
}

export function assertPublishedAsset(value: unknown): void {
  asset.parse(value);
}

export interface ApiCaseContent {
  kind: 'API';
  scenarioId: string | null;
  title: string;
  testPoint: string;
  preconditions: string[];
  expected: string;
  basisRefs: unknown[];
  dslVersion: 'ath.api-case.v2';
  variables: Record<string, unknown>;
  dataRows?: { id: string; name: string; values: Record<string, unknown> }[];
  preparations?: {
    caseId: string;
    revisionId: string;
    parameters: Record<string, unknown>;
  }[];
  steps: {
    stepId: string;
    extractors: { name: string; sensitive?: boolean; [key: string]: unknown }[];
    [key: string]: unknown;
  }[];
  flow: unknown[];
  cleanup: {
    mode: string;
    steps?: { cleanupStepId: string; [key: string]: unknown }[];
  };
  [key: string]: unknown;
}
const publishedApi = z.fromJSONSchema(
  currentApi.schema as Parameters<typeof z.fromJSONSchema>[0],
);
const flowEnvelope = z.object({
  dslVersion: z.literal('ath.api-case.v2'),
  flow: z.array(z.unknown()).min(1).max(100),
});
const flowBranches = z.object({
  stageSource: z.never().optional(),
  sharedScriptSource: z.never().optional(),
  sourceCase: z.never().optional(),
  children: z.array(z.unknown()).max(100).optional(),
  whenTrue: z.array(z.unknown()).max(100).optional(),
  whenFalse: z.array(z.unknown()).max(100).optional(),
});
function fitsNativeFlowBudget(value: unknown): boolean {
  const envelope = flowEnvelope.safeParse(value);
  if (!envelope.success) return false;
  const pending = envelope.data.flow.map((node) => ({ node, depth: 1 }));
  let count = 0;
  while (pending.length) {
    const item = pending.pop();
    if (!item || ++count > 200 || item.depth > 8) return false;
    const branches = flowBranches.safeParse(item.node);
    if (!branches.success) return false;
    for (const branch of Object.values(branches.data))
      for (const node of branch ?? [])
        pending.push({ node, depth: item.depth + 1 });
  }
  return true;
}
// Validation only: preserve the user's complete content, without defaults or stripping.
export const providedApiContentSchema = z.custom<ApiCaseContent>(
  (value) => {
    if (!fitsNativeFlowBudget(value) || !publishedApi.safeParse(value).success)
      return false;
    const body = value as ApiCaseContent;
    const steps = body.steps.map((s) => s.stepId);
    const cleanup = (body.cleanup.steps ?? []).map((s) => s.cleanupStepId);
    const rows = body.dataRows ?? [];
    return (
      new Set(steps).size === steps.length &&
      new Set(cleanup).size === cleanup.length &&
      new Set(rows.map((row) => row.id)).size === rows.length &&
      rows.every(
        (row) => row.name.trim().length > 0 && row.name.trim().length <= 120,
      )
    );
  },
  { error: '用户提供的API内容不符合固定官方结构或步骤身份规则；未补造字段。' },
);
