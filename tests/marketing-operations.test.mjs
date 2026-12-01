import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdtemp,
  readFile,
  stat,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  createBlockedSentencesRehearsal,
  fetchSentencesPublicObservation,
} from '../scripts/generate-marketing-pack.mjs';

import {
  GLOBAL_LIVE_PUBLISHING,
  admitToCampaignQueue,
  appendRedactedOperationalLog,
  buildBlockedSentencesRehearsal,
  canonicalHash,
  createIdempotencyRecord,
  createImmutableApprovalRecord,
  createPublicationId,
  createReconciliationRecord,
  handlePublishingTimeout,
  hashPublicationUnit,
  initialisePrivateMarketingStorage,
  invalidateApprovalAfterEdit,
  redactOperationalEvent,
  renderBlockedRehearsalMarkdown,
  renderTelegramPreview,
  transitionPublication,
  validateBlockedRehearsal,
  validateCampaignRecord,
  validatePrivateMarketingStorage,
  validateQueueFile,
  writeBlockedSentencesRehearsal,
  writeImmutableRecord,
} from '../scripts/marketing-operations.mjs';
import { validateMarketingRehearsal } from '../scripts/validate-marketing-rehearsal.mjs';

const catalog = JSON.parse(
  await readFile(new URL('../marketing/apps.json', import.meta.url), 'utf8'),
);

const baseUnit = {
  publicationId: 'LB-20260810-SENTENCES-X-01',
  channel: 'x',
  format: 'post',
  finalCopy: 'A bounded review draft.',
  mediaManifest: {
    format: 'text-with-alt',
    assets: [{ id: 'screen-1', altText: 'A real app screen.' }],
  },
  destination: 'https://apps.apple.com/gb/app/lets-build-sentences/id6761413051',
  appEvidence: {
    appKey: 'sentences',
    publicVersion: '1.0.7',
    observedAt: '2026-08-09',
  },
  commercialWording: 'Free starter experience with one-time Premium; no subscription and no advertising.',
  privacyWording: 'Blocked pending conflict-free, version-pinned privacy evidence.',
  commercialValidation: 'validated_shipped_terms',
  privacyValidation: 'validated_current_terms',
  spokenScript: 'Original spoken script.',
  captionTranscript: 'Original caption transcript.',
  thumbnailBrief: 'Original thumbnail brief.',
  watermark: 'NON-PUBLISHABLE SYSTEM REHEARSAL',
  sourceReferences: [
    'marketing/apps.json:32-72',
    'Apple/LetsBuildSentences/project.yml:22-23',
  ],
};

test('publication IDs and canonical hashes identify exact review content', () => {
  assert.equal(
    createPublicationId({ date: '2026-08-10', app: 'sentences', channel: 'x', sequence: 1 }),
    'LB-20260810-SENTENCES-X-01',
  );

  const hash = hashPublicationUnit(baseUnit);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(
    canonicalHash({ beta: { two: 2, one: 1 }, alpha: true }),
    canonicalHash({ alpha: true, beta: { one: 1, two: 2 } }),
  );
  assert.notEqual(hash, hashPublicationUnit({ ...baseUnit, finalCopy: 'Changed copy.' }));
});

test('canonical hash covers every publication-facing review field', () => {
  const originalHash = hashPublicationUnit(baseUnit);
  const edits = {
    format: 'thread',
    spokenScript: 'Changed spoken script.',
    captionTranscript: 'Changed caption transcript.',
    thumbnailBrief: 'Changed thumbnail brief.',
    watermark: 'Changed safety watermark.',
    commercialValidation: 'changed_commercial_validation',
    privacyValidation: 'changed_privacy_validation',
  };

  for (const [field, value] of Object.entries(edits)) {
    assert.notEqual(
      originalHash,
      hashPublicationUnit({ ...baseUnit, [field]: value }),
      `${field} must be part of the canonical content identity`,
    );
  }
});

test('conflicts force blocked state and blocked records cannot advance', () => {
  const validating = {
    ...baseUnit,
    state: 'validating',
    contentHash: hashPublicationUnit(baseUnit),
  };
  const blocked = transitionPublication(validating, 'awaiting_approval', {
    conflicts: ['public/source release mismatch'],
  });

  assert.equal(blocked.state, 'blocked');
  assert.equal(blocked.approvalAvailable, false);
  assert.deepEqual(blocked.blockers, ['public/source release mismatch']);
  assert.throws(() => transitionPublication(blocked, 'awaiting_approval'), /blocked/i);
  assert.throws(() => transitionPublication(blocked, 'scheduled_once'), /blocked/i);
  const embeddedConflict = transitionPublication({
    ...validating,
    blockerCodes: ['embedded_product_truth_conflict'],
  }, 'awaiting_approval');
  assert.equal(embeddedConflict.state, 'blocked');
  assert.equal(embeddedConflict.approvalAvailable, false);
  assert.equal(embeddedConflict.schedulingAllowed, false);
  assert.equal(GLOBAL_LIVE_PUBLISHING, false);
});

test('approval is immutable, exact-hash scoped and invalidated by an edit', () => {
  const awaitingApproval = {
    ...baseUnit,
    state: 'awaiting_approval',
    contentHash: hashPublicationUnit(baseUnit),
    approvalAvailable: true,
  };
  const approval = createImmutableApprovalRecord({
    publication: awaitingApproval,
    approvedBy: 'application-owner',
    approvedAt: '2026-08-09T20:00:00Z',
  });

  assert.equal(approval.exactContentHash, awaitingApproval.contentHash);
  assert.equal(Object.isFrozen(approval), true);
  assert.throws(() => {
    approval.exactContentHash = 'changed';
  }, TypeError);

  const approvedPublication = {
    ...awaitingApproval,
    state: 'approved_for_exact_hash',
    approvalAvailable: false,
    publicationEligible: true,
    schedulingAllowed: true,
  };

  const unchanged = invalidateApprovalAfterEdit({
    publication: approvedPublication,
    approval,
    editedPublication: { ...approvedPublication },
  });
  assert.equal(unchanged.invalidated, false);
  assert.equal(unchanged.publication.state, 'approved_for_exact_hash');

  const changed = invalidateApprovalAfterEdit({
    publication: approvedPublication,
    approval,
    editedPublication: { ...approvedPublication, finalCopy: 'Edited after approval.' },
  });
  assert.equal(changed.invalidated, true);
  assert.equal(changed.publication.state, 'draft');
  assert.equal(changed.approval, null);
});

test('approval cannot be reused across publications or resurrect a blocked item', () => {
  const awaitingApproval = {
    ...baseUnit,
    state: 'awaiting_approval',
    contentHash: hashPublicationUnit(baseUnit),
    approvalAvailable: true,
  };
  const approval = createImmutableApprovalRecord({
    publication: awaitingApproval,
    approvedBy: 'application-owner',
    approvedAt: '2026-08-09T20:00:00Z',
  });
  const approvedPublication = {
    ...awaitingApproval,
    state: 'approved_for_exact_hash',
    approvalAvailable: false,
    publicationEligible: true,
    schedulingAllowed: true,
  };

  assert.throws(
    () => invalidateApprovalAfterEdit({
      publication: approvedPublication,
      approval,
      editedPublication: {
        ...approvedPublication,
        publicationId: 'LB-20260810-SENTENCES-X-02',
      },
    }),
    /publication identity/i,
  );
  assert.throws(
    () => invalidateApprovalAfterEdit({
      publication: {
        ...approvedPublication,
        state: 'blocked',
        publicationEligible: false,
        schedulingAllowed: false,
      },
      approval,
      editedPublication: { ...approvedPublication },
    }),
    /approved_for_exact_hash/i,
  );

  for (const editedState of ['blocked', 'draft']) {
    const result = invalidateApprovalAfterEdit({
      publication: approvedPublication,
      approval,
      editedPublication: {
        ...approvedPublication,
        state: editedState,
        publicationEligible: false,
        schedulingAllowed: false,
      },
    });
    assert.equal(result.invalidated, true);
    assert.equal(result.approval, null);
    assert.equal(result.publication.state, editedState);
    assert.equal(result.publication.publicationEligible, false);
    assert.equal(result.publication.schedulingAllowed, false);
  }

  const newlyBlocked = invalidateApprovalAfterEdit({
    publication: approvedPublication,
    approval,
    editedPublication: {
      ...approvedPublication,
      blockerCodes: ['new_product_truth_conflict'],
    },
  });
  assert.equal(newlyBlocked.invalidated, true);
  assert.equal(newlyBlocked.approval, null);
  assert.equal(newlyBlocked.publication.state, 'blocked');

  assert.throws(
    () => createImmutableApprovalRecord({
      publication: {
        ...awaitingApproval,
        blockerCodes: ['unresolved_product_truth_conflict'],
      },
      approvedBy: 'application-owner',
      approvedAt: '2026-08-09T20:00:00Z',
    }),
    /blocker|conflict/i,
  );
});

test('publishing timeout requires reconciliation and never creates an automatic retry', () => {
  const publishing = {
    ...baseUnit,
    state: 'publishing',
    contentHash: hashPublicationUnit(baseUnit),
  };
  const timedOut = handlePublishingTimeout(publishing, '2026-08-09T20:05:00Z');
  const idempotency = createIdempotencyRecord(publishing);
  const reconciliation = createReconciliationRecord(timedOut, {
    reason: 'timeout_unknown_outcome',
    createdAt: '2026-08-09T20:05:00Z',
  });

  assert.equal(timedOut.state, 'reconciliation_required');
  assert.equal(timedOut.retryAllowed, false);
  assert.equal(idempotency.publicationId, publishing.publicationId);
  assert.equal(idempotency.contentHash, publishing.contentHash);
  assert.equal(reconciliation.state, 'reconciliation_required');
  assert.equal(reconciliation.retryAllowed, false);
  assert.equal(reconciliation.externalPublicationId, null);
});

test('synthetic stale preview is rejected and cannot enter the campaign queue', async () => {
  const stalePreviewPath = new URL(
    './fixtures/stale-campaign.md',
    import.meta.url,
  );
  const stalePreview = await readFile(stalePreviewPath, 'utf8');
  const fileResult = await validateQueueFile(stalePreviewPath);

  assert.equal(fileResult.valid, false);
  assert.ok(fileResult.errors.some((error) => error.code === 'legacy_domain'));
  assert.ok(fileResult.errors.some((error) => error.code === 'legacy_brand'));
  assert.throws(
    () => admitToCampaignQueue({ ...baseUnit, state: 'draft', finalCopy: stalePreview }),
    /queue admission refused/i,
  );
});

test('campaign validator rejects fabricated proof, urgency and unsupported claims', () => {
  const result = validateCampaignRecord({
    ...baseUnit,
    state: 'draft',
    finalCopy: 'Award-winning and clinically proven. Join thousands of five-star users. Act now.',
    commercialWording: 'SAFCMedia guarantees better learning.',
  });
  const codes = new Set(result.errors.map((error) => error.code));

  assert.equal(result.valid, false);
  assert.ok(codes.has('legacy_branding'));
  assert.ok(codes.has('unverified_social_proof'));
  assert.ok(codes.has('manufactured_urgency'));
  assert.ok(codes.has('unsupported_claim'));
});

test('Family Trips and Travel Plans remain separate campaign boundaries', () => {
  const familyTrips = validateCampaignRecord({
    ...baseUnit,
    appEvidence: { ...baseUnit.appEvidence, appKey: 'family-trips' },
    finalCopy: 'Use Travel Plans to organise an invited family space.',
  });
  const travelPlans = validateCampaignRecord({
    ...baseUnit,
    appEvidence: { ...baseUnit.appEvidence, appKey: 'travel-plans' },
    finalCopy: 'Family Trips includes one local trip free.',
  });

  assert.ok(familyTrips.errors.some((error) => error.code === 'product_boundary_conflict'));
  assert.ok(travelPlans.errors.some((error) => error.code === 'product_boundary_conflict'));
});

test('operational events redact identifiers, credentials and private hosts', () => {
  const redacted = redactOperationalEvent({
    event: 'validation_completed',
    accessToken: 'synthetic-access-token',
    telegramNumericIdentity: '123456789',
    privateHost: 'private-worker.invalid',
    nested: {
      authorization: 'Bearer synthetic-secret',
      safeResult: 'blocked',
    },
  });
  const serialised = JSON.stringify(redacted);

  assert.equal(redacted.event, 'validation_completed');
  assert.equal(redacted.nested.safeResult, 'blocked');
  assert.doesNotMatch(serialised, /synthetic-access-token|123456789|private-worker\.invalid|synthetic-secret/);
  assert.match(serialised, /\[REDACTED\]/);
});

const publicObservation = {
  appName: "Let's Build Sentences",
  publicVersion: '1.0.7',
  destination: 'https://apps.apple.com/gb/app/lets-build-sentences/id6761413051',
  privacyUrl: 'http://apps.leary.cloud',
  privacyUrlStatus: 'known_invalid',
  observedAt: '2026-08-09',
  sourceUrl: 'https://itunes.apple.com/lookup?id=6761413051&country=gb',
};

test('blocked Sentences rehearsal contains four exact-hash, non-publishable review units', () => {
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  const validation = validateBlockedRehearsal(rehearsal);

  assert.equal(rehearsal.state, 'blocked');
  assert.equal(rehearsal.statusLabel, 'BLOCKED — RELEASE, MEDIA AND PRIVACY CONFLICT');
  assert.equal(rehearsal.globalLivePublishing, false);
  assert.equal(rehearsal.approvalAvailable, false);
  assert.equal(rehearsal.schedulingAllowed, false);
  assert.equal(rehearsal.publicationEligible, false);
  assert.equal(rehearsal.reviewUnits.length, 4);
  assert.deepEqual(
    rehearsal.reviewUnits.map((unit) => `${unit.channel}:${unit.format}`),
    [
      'instagram:carousel',
      'instagram:reel',
      'x:post',
      'youtube:short',
    ],
  );
  assert.equal(rehearsal.blockerReport.blockers.length, 7);
  assert.equal(validation.valid, true);

  for (const unit of rehearsal.reviewUnits) {
    assert.match(unit.publicationId, /^LB-20260810-SENTENCES-[A-Z]+-\d{2}$/);
    assert.match(unit.contentHash, /^[a-f0-9]{64}$/);
    assert.equal(unit.contentHash, hashPublicationUnit(unit));
    assert.equal(unit.state, 'blocked');
    assert.equal(unit.watermark, 'NON-PUBLISHABLE SYSTEM REHEARSAL');
    assert.equal(unit.destination, publicObservation.destination);
    assert.equal(unit.publicationEligible, false);
    assert.equal(unit.schedulingAllowed, false);
    assert.equal(unit.approvalAvailable, false);
  }

  const reel = rehearsal.reviewUnits.find((unit) => unit.format === 'reel');
  const short = rehearsal.reviewUnits.find((unit) => unit.channel === 'youtube');
  assert.ok(reel.spokenScript.length > 50);
  assert.equal(reel.spokenScript, reel.captionTranscript);
  assert.ok(short.spokenScript.length > 50);
  assert.equal(short.spokenScript, short.captionTranscript);
  assert.ok(short.thumbnailBrief.includes('NON-PUBLISHABLE SYSTEM REHEARSAL'));
  assert.doesNotMatch(JSON.stringify(rehearsal), /youtube-banner/i);
  assert.doesNotMatch(JSON.stringify(rehearsal), /\bAPPROVE\b/);
});

test('blocked rehearsal renders visibly labelled review and Telegram documents', () => {
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  const markdown = renderBlockedRehearsalMarkdown(rehearsal);
  const telegram = renderTelegramPreview(rehearsal, validateBlockedRehearsal(rehearsal));

  assert.match(markdown, /^# NON-PUBLISHABLE SYSTEM REHEARSAL/m);
  assert.equal((markdown.match(/NON-PUBLISHABLE SYSTEM REHEARSAL/g) || []).length >= 5, true);
  assert.doesNotMatch(markdown, /\bAPPROVE\b/);
  assert.equal(
    telegram.startsWith(
      'NON-PUBLISHABLE SYSTEM REHEARSAL\nNO PUBLICATION OR APPROVAL IS POSSIBLE\n',
    ),
    true,
  );
  assert.match(telegram, /Global publishing remains disabled\./);
  assert.doesNotMatch(telegram, /\bAPPROVE\b|schedule this|publish this/i);
});

test('private rehearsal writes owner-only records and immutable approvals cannot be overwritten', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-marketing-test-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'rehearsal');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  const first = await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });
  const second = await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });

  assert.deepEqual(first.publicationHashes, second.publicationHashes);
  assert.equal((await stat(outDir)).mode & 0o777, 0o700);
  for (const filename of [
    'rehearsal.json',
    'blocker-report.json',
    'rehearsal.md',
    'telegram-preview.txt',
    'manifest.json',
  ]) {
    assert.equal((await stat(join(outDir, filename))).mode & 0o777, 0o600);
  }

  const approvalPath = join(profileHome, 'approval.json');
  await writeImmutableRecord(approvalPath, { recordType: 'application_approval', immutable: true });
  await assert.rejects(
    writeImmutableRecord(approvalPath, { recordType: 'application_approval', immutable: false }),
    /already exists/i,
  );
  assert.equal((await stat(approvalPath)).mode & 0o777, 0o600);
});

test('private rehearsal writer rejects out-of-profile and symlinked destinations', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-profile-path-'));
  const outside = await mkdtemp(join(tmpdir(), 'letsbuild-outside-path-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });

  await assert.rejects(
    writeBlockedSentencesRehearsal({ rehearsal, outDir: outside, profileHome }),
    /profile-private/i,
  );

  const linkedDirectory = join(profileHome, 'marketing', 'rehearsals', 'linked');
  await symlink(outside, linkedDirectory, 'dir');
  await assert.rejects(
    writeBlockedSentencesRehearsal({ rehearsal, outDir: linkedDirectory, profileHome }),
    /symbolic link|profile-private/i,
  );
});

test('rehearsal validator rejects artifacts outside its profile and symlink aliases', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-validator-profile-'));
  const otherProfileHome = await mkdtemp(join(tmpdir(), 'letsbuild-validator-other-'));
  await initialisePrivateMarketingStorage({ profileHome });
  await initialisePrivateMarketingStorage({ profileHome: otherProfileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'valid');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });

  await assert.rejects(
    validateMarketingRehearsal({ directory: outDir, profileHome: otherProfileHome }),
    /profile-private/i,
  );

  const alias = join(profileHome, 'marketing', 'rehearsals', 'alias');
  await symlink(outDir, alias, 'dir');
  await assert.rejects(
    validateMarketingRehearsal({ directory: alias, profileHome }),
    /symbolic link|profile-private/i,
  );
});

test('rehearsal validator rejects file-level symlinks even when target content and mode match', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-file-symlink-profile-'));
  const outside = await mkdtemp(join(tmpdir(), 'letsbuild-file-symlink-outside-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'file-symlink');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });
  const previewPath = join(outDir, 'telegram-preview.txt');
  const outsidePreviewPath = join(outside, 'telegram-preview.txt');
  await writeFile(outsidePreviewPath, await readFile(previewPath, 'utf8'), { mode: 0o600 });
  await unlink(previewPath);
  await symlink(outsidePreviewPath, previewPath, 'file');

  await assert.rejects(
    validateMarketingRehearsal({ directory: outDir, profileHome }),
    /symbolic link|regular file/i,
  );
});

test('rehearsal validator rejects a generated file whose manifest hash no longer matches', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-file-tamper-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'tampered-file');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });
  await writeFile(
    join(outDir, 'telegram-preview.txt'),
    'NON-PUBLISHABLE SYSTEM REHEARSAL\nTAMPERED AFTER MANIFEST CREATION\n',
  );

  const report = await validateMarketingRehearsal({ directory: outDir, profileHome });

  assert.equal(report.valid, false);
  assert.ok(report.failed.includes('fileHashesMatch'));
});

test('rehearsal validator rejects a modified manifest identity', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-manifest-tamper-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'tampered-manifest');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });
  const manifestPath = join(outDir, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  await writeFile(manifestPath, `${JSON.stringify({
    ...manifest,
    manifestHash: '0'.repeat(64),
  }, null, 2)}\n`);

  const report = await validateMarketingRehearsal({ directory: outDir, profileHome });

  assert.equal(report.valid, false);
  assert.ok(report.failed.includes('manifestHashValid'));
});

test('rehearsal validator rejects duplicate manifest file declarations', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-manifest-duplicate-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', 'duplicate-manifest-file');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });
  const manifestPath = join(outDir, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const duplicateManifestBase = {
    ...manifest,
    files: [...manifest.files, { ...manifest.files[0] }],
  };
  delete duplicateManifestBase.manifestHash;
  await writeFile(manifestPath, `${JSON.stringify({
    ...duplicateManifestBase,
    manifestHash: canonicalHash(duplicateManifestBase),
  }, null, 2)}\n`);

  const report = await validateMarketingRehearsal({ directory: outDir, profileHome });

  assert.equal(report.valid, false);
  assert.ok(report.failed.includes('fileHashesMatch'));
});

test('profile-private storage applies retention, disabled gate and redacted owner-only logs', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-profile-test-'));
  const storage = await initialisePrivateMarketingStorage({ profileHome });
  await appendRedactedOperationalLog(storage.operationalLogPath, {
    event: 'profile_validation',
    accessToken: 'synthetic-token-value',
    telegramNumericIdentity: '123456789',
    result: 'ok',
  });
  const validation = await validatePrivateMarketingStorage({ profileHome });
  const policy = JSON.parse(await readFile(storage.retentionPolicyPath, 'utf8'));
  const gate = JSON.parse(await readFile(storage.livePublishingGatePath, 'utf8'));
  const log = await readFile(storage.operationalLogPath, 'utf8');

  assert.equal(validation.valid, true);
  assert.equal(policy.approvalAndPublicationMonths, 24);
  assert.equal(policy.operationalLogDays, 90);
  assert.equal(policy.expiredSkippedOrSupersededDraftMediaDays, 30);
  assert.equal(gate.enabled, false);
  assert.equal(gate.mutableInPhase1, false);
  assert.doesNotMatch(log, /synthetic-token-value|123456789/);
  assert.match(log, /\[REDACTED\]/);
  assert.equal((await stat(storage.marketingRoot)).mode & 0o777, 0o700);
  assert.equal((await stat(storage.operationalLogPath)).mode & 0o777, 0o600);
});

test('public-safe schemas define publication, approval, blocker and operation records', async () => {
  const schemaNames = [
    'publication-record.schema.json',
    'approval-record.schema.json',
    'blocker-report.schema.json',
    'operation-records.schema.json',
  ];
  const schemas = await Promise.all(schemaNames.map(async (name) => JSON.parse(
    await readFile(new URL(`../marketing/${name}`, import.meta.url), 'utf8'),
  )));

  for (const schema of schemas) {
    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.equal(schema.type, 'object');
  }
  assert.match(schemas[0].properties.publicationId.pattern, /^\^LB-/);
  assert.ok(schemas[0].required.includes('format'));
  assert.equal(schemas[0].properties.spokenScript.type[0], 'string');
  assert.deepEqual(schemas[0].properties.state.enum, [
    'draft',
    'validating',
    'blocked',
    'awaiting_approval',
    'approved_for_exact_hash',
    'scheduled_once',
    'publishing',
    'published',
    'reconciliation_required',
    'failed',
  ]);
  assert.equal(schemas[1].properties.immutable.const, true);
  assert.equal(schemas[2].properties.state.const, 'blocked');
  assert.equal(schemas[3].oneOf.length, 2);
});

test('marketing pack generator exposes the deliberately blocked Sentences rehearsal', () => {
  const rehearsal = createBlockedSentencesRehearsal({ catalog, publicObservation });

  assert.equal(rehearsal.state, 'blocked');
  assert.equal(rehearsal.reviewUnits.length, 4);
  assert.equal(validateBlockedRehearsal(rehearsal).valid, true);
});

test('public-state fetch uses an ASCII header and records the legacy privacy link as invalid evidence', async () => {
  const requests = [];
  const fetchImpl = async (url, options = {}) => {
    requests.push({ url, options });
    if (String(url).includes('itunes.apple.com/lookup')) {
      return {
        ok: true,
        json: async () => ({
          results: [{
            trackName: "Let's Build Sentences",
            version: '1.0.7',
            trackViewUrl: publicObservation.destination,
          }],
        }),
      };
    }
    const userAgent = options.headers?.['User-Agent'] ?? '';
    if (/[^\x00-\x7f]/.test(userAgent)) throw new TypeError('Header contains non-ASCII text');
    return {
      ok: true,
      text: async () => '<a href="http://apps.leary.cloud">Privacy Policy</a>',
    };
  };

  const observation = await fetchSentencesPublicObservation({ catalog, fetchImpl });

  assert.equal(requests.length, 2);
  assert.equal(observation.publicVersion, '1.0.7');
  assert.equal(observation.privacyUrl, 'http://apps.leary.cloud');
  assert.equal(observation.privacyUrlStatus, 'known_invalid');
});

test('validation CLI checks private storage, blocked artifact and stale-preview rejection', async () => {
  const profileHome = await mkdtemp(join(tmpdir(), 'letsbuild-validation-cli-'));
  await initialisePrivateMarketingStorage({ profileHome });
  const outDir = join(profileHome, 'marketing', 'rehearsals', '2026-08-10-sentences');
  const rehearsal = buildBlockedSentencesRehearsal({ catalog, publicObservation });
  await writeBlockedSentencesRehearsal({ rehearsal, outDir, profileHome });

  const result = spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL('../scripts/validate-marketing-rehearsal.mjs', import.meta.url)),
      '--dir',
      outDir,
      '--profile-home',
      profileHome,
    ],
    { encoding: 'utf8' },
  );

  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.valid, true);
  assert.equal(report.blockedState, true);
  assert.equal(report.stalePreviewRejected, true);
  assert.equal(report.globalLivePublishing, false);
});
