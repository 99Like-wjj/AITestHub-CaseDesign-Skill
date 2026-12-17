import { z } from 'zod';
import { parseDraft, uuidSchema, type Draft } from './schemas.js';
import { CaseDesignError, type ResultPort, type ToolPort } from './ports.js';
import {
  assertPublishedImportReceipt,
  assertPublishedInput,
  assertPublishedNumberResult,
} from './published-contracts.js';
import type { Entry, Outbox } from './workflow.js';

type CaseStatus = Entry['state'] | 'notSelected' | 'rejected' | 'deferred';
type Source = {
  draft: Draft;
  packageIndex: number;
  draftOrdinal: number;
  title: string;
  status: CaseStatus;
  assetId?: string;
  caseNumber?: string;
  revisionNo?: number;
  requirementId?: string;
  reason?: string;
};

export type CaseChecklistRow = {
  packageIndex: number;
  draftOrdinal: number;
  draftLabel: string;
  title: string;
  status: CaseStatus;
  caseNumber?: string;
  projectNumber?: string;
  requirementNumber?: string;
  reference?: string;
  revisionNo?: number;
  reason?: string;
  lookupStatus?: 'failed' | 'unavailable' | 'received';
  numberStatus: 'pending' | 'confirmed' | 'noReceipt';
};
const code = z.string().regex(/^UI-\d{3,}$/);
const numberResult = z.object({
  numbers: z.array(
    z.object({ id: uuidSchema, code: z.string(), reference: z.string() }),
  ),
});
const selector = {
  packageIndex: z.number().int().nonnegative(),
  sceneLocalId: z.string(),
  caseLocalId: z.string(),
};
const receipt = z.object({
  items: z.array(
    z.discriminatedUnion('status', [
      z.object({
        ...selector,
        status: z.literal('accepted'),
        assetId: uuidSchema,
        caseNumber: code.optional(),
      }),
      z.object({
        ...selector,
        status: z.literal('rejected'),
        reason: z.string(),
      }),
    ]),
  ),
});
function mismatch(): never {
  throw new CaseDesignError(
    'RECEIPT_MISMATCH',
    '用例回执与原草稿不符，请核对原提交记录。',
  );
}
function uiDraft(raw: unknown) {
  const draft = parseDraft(raw);
  if (draft.kind !== 'UI')
    throw new CaseDesignError(
      'UNSUPPORTED_DRAFT',
      '正式 UI 用例清单只接受 UI 草稿。',
    );
  return draft;
}
const printable = (text: string) =>
  text.replace(
    /ATHC1-[a-f0-9]{32}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/gi,
    '[标识已隐藏]',
  );
const draftLabel = (ordinal: number) =>
  '草稿序号 ' + String(ordinal).padStart(3, '0');
export function previewUiCases(raw: unknown) {
  return uiDraft(raw).cases.map((item, index) => {
    if (item.kind !== 'UI') mismatch();
    return { draftLabel: draftLabel(index + 1), title: printable(item.title) };
  });
}

async function checklist(
  rows: Source[],
  tools: ToolPort,
  results: ResultPort,
): Promise<CaseChecklistRow[]> {
  const ids = new Set<string>();
  for (const row of rows) {
    if (!row.assetId) continue;
    ids.add(row.assetId);
    ids.add(row.draft.projectId);
    const requirement = row.requirementId ?? row.draft.requirementId;
    if (requirement) ids.add(requirement);
  }
  const unavailable = new Set<string>();
  const lookup = new Map<string, { code: string; reference: string }>();
  const order = [...ids];
  for (let start = 0; start < order.length; start += 2000) {
    const references = order.slice(start, start + 2000);
    const args = { references };
    assertPublishedInput('ath_business_numbers', args);
    results.assertSafe(args);
    let result: unknown;
    try {
      result = results.read(await tools.callTool('ath_business_numbers', args));
    } catch {
      // A failed read must never convert an accepted write to unknown or redispatch it.
      for (const id of references) unavailable.add(id);
      continue;
    }
    results.assertSafe(result);
    assertPublishedNumberResult(result);
    const requested = new Set(references);
    for (const item of numberResult.parse(result).numbers) {
      if (!requested.has(item.id) || lookup.has(item.id)) mismatch();
      lookup.set(item.id, item);
    }
  }
  return rows.map((row) => {
    const id = row.assetId;
    const official = id ? lookup.get(id) : undefined;
    const project = lookup.get(row.draft.projectId)?.code;
    const requirement = lookup.get(
      row.requirementId ?? row.draft.requirementId ?? '',
    )?.code;
    if (project && !/^PRJ-\d{8}-\d{4,}$/.test(project)) mismatch();
    if (requirement && !/^REQ-\d{8}-\d{4,}$/.test(requirement)) mismatch();
    if (
      official &&
      (!code.safeParse(official.code).success ||
        !/^REQ-\d{8}-\d{4,}-UI-\d{3,}$/.test(official.reference) ||
        !official.reference.endsWith('-' + official.code) ||
        (requirement &&
          official.reference !== requirement + '-' + official.code) ||
        (row.caseNumber && row.caseNumber !== official.code))
    )
      mismatch();
    const number = row.caseNumber ?? official?.code;
    return {
      packageIndex: row.packageIndex,
      draftOrdinal: row.draftOrdinal,
      draftLabel: draftLabel(row.draftOrdinal),
      title: printable(row.title),
      status: row.status,
      ...(row.reason ? { reason: printable(row.reason) } : {}),
      ...(id
        ? {
            lookupStatus: official
              ? 'received'
              : unavailable.has(id)
                ? 'failed'
                : 'unavailable',
          }
        : {}),
      ...(row.revisionNo ? { revisionNo: row.revisionNo } : {}),
      ...(number ? { caseNumber: number } : {}),
      ...(project ? { projectNumber: project } : {}),
      ...(requirement ? { requirementNumber: requirement } : {}),
      ...(official ? { reference: official.reference } : {}),
      numberStatus: number ? 'confirmed' : id ? 'pending' : 'noReceipt',
    };
  });
}

export async function outboxChecklist(
  box: Outbox,
  tools: ToolPort,
  results: ResultPort,
) {
  const entries = new Map(
    box.entries.filter((e) => e.action === 'case').map((e) => [e.localId, e]),
  );
  const rows: Source[] = [];
  box.draft.cases.forEach((item, index) => {
    if (item.kind !== 'UI') return;
    const entry = entries.get(item.localId);
    const asset = entry?.state === 'completed' ? entry.receipt : undefined;
    if (
      asset &&
      (asset.projectId !== box.draft.projectId ||
        asset.kind !== 'UI' ||
        asset.targetType !== 'case' ||
        (item.existing && item.existing.id !== asset.id))
    )
      mismatch();
    rows.push({
      draft: box.draft,
      packageIndex: 0,
      draftOrdinal: index + 1,
      title: item.title,
      status: entry?.state ?? 'deferred',
      ...(asset ? { assetId: asset.id, revisionNo: asset.revisionNo } : {}),
      ...(asset?.requirementBasis?.requirementId
        ? { requirementId: asset.requirementBasis.requirementId }
        : {}),
    });
  });
  return checklist(rows, tools, results);
}

/** Input is the verified response for the original command, never a new submission. */
export async function importChecklist(
  rawDrafts: readonly unknown[],
  rawReceipt: unknown,
  tools: ToolPort,
  results: ResultPort,
) {
  results.assertSafe(rawDrafts);
  results.assertSafe(rawReceipt);
  const drafts = rawDrafts.map(uiDraft);
  if (
    !drafts.length ||
    drafts.some(
      (d) =>
        d.projectId !== drafts[0]?.projectId ||
        !d.requirementId ||
        d.requirementId !== drafts[0]?.requirementId,
    )
  )
    mismatch();
  assertPublishedImportReceipt(rawReceipt);
  const selected = receipt.parse(rawReceipt);
  const byKey = new Map<string, (typeof selected.items)[number]>();
  for (const row of selected.items) {
    const key = row.packageIndex + '/' + row.caseLocalId;
    if (byKey.has(key)) mismatch();
    byKey.set(key, row);
  }
  const rows: Source[] = [];
  drafts.forEach((draft, packageIndex) =>
    draft.cases.forEach((item, index) => {
      if (item.kind !== 'UI') mismatch();
      const key = packageIndex + '/' + item.localId;
      const selectedRow = byKey.get(key);
      byKey.delete(key);
      if (selectedRow && selectedRow.sceneLocalId !== item.scenarioLocalId)
        mismatch();
      if (
        selectedRow?.status === 'accepted' &&
        item.existing &&
        item.existing.id !== selectedRow.assetId
      )
        mismatch();
      rows.push({
        draft,
        packageIndex,
        draftOrdinal: index + 1,
        title: item.title,
        status: !selectedRow
          ? 'notSelected'
          : selectedRow.status === 'accepted'
            ? 'completed'
            : 'rejected',
        ...(selectedRow?.status === 'accepted'
          ? {
              assetId: selectedRow.assetId,
              ...(selectedRow.caseNumber
                ? { caseNumber: selectedRow.caseNumber }
                : {}),
            }
          : {}),
        ...(selectedRow?.status === 'rejected'
          ? { reason: selectedRow.reason }
          : {}),
      });
    }),
  );
  if (byKey.size) mismatch();
  return checklist(rows, tools, results);
}
