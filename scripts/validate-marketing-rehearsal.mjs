import { lstat, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  assertProfilePrivateRehearsalDirectory,
  canonicalHash,
  hashPublicationUnit,
  hashText,
  validateBlockedRehearsal,
  validatePrivateMarketingStorage,
  validateQueueFile,
} from './marketing-operations.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!argument.startsWith('--')) continue;
    const key = argument.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) values[key] = true;
    else {
      values[key] = next;
      index += 1;
    }
  }
  return values;
}

async function ownerOnlyFile(path) {
  const metadata = await lstat(path);
  if (metadata.isSymbolicLink() || !metadata.isFile()) {
    throw new Error(`Rehearsal artifact must be a regular file, not a symbolic link: ${path}`);
  }
  return (metadata.mode & 0o777) === 0o600;
}

export async function validateMarketingRehearsal({ directory, profileHome }) {
  const safeDirectory = await assertProfilePrivateRehearsalDirectory({
    directory,
    profileHome,
  });
  const files = [
    'rehearsal.json',
    'blocker-report.json',
    'rehearsal.md',
    'telegram-preview.txt',
    'manifest.json',
  ];
  const fileModes = await Promise.all(
    files.map(async (name) => ({
      name,
      ownerOnly: await ownerOnlyFile(resolve(safeDirectory, name)),
    })),
  );
  const rehearsalPath = resolve(safeDirectory, 'rehearsal.json');
  const manifestPath = resolve(safeDirectory, 'manifest.json');
  const gatePath = resolve(profileHome, 'marketing', 'live-publishing-gate.json');
  const stalePreviewPath = resolve(
    repoRoot,
    'tests/fixtures/stale-campaign.md',
  );

  const [rehearsal, manifest, gate, storage, stalePreview] = await Promise.all([
    readFile(rehearsalPath, 'utf8').then(JSON.parse),
    readFile(manifestPath, 'utf8').then(JSON.parse),
    readFile(gatePath, 'utf8').then(JSON.parse),
    validatePrivateMarketingStorage({ profileHome }),
    validateQueueFile(stalePreviewPath),
  ]);
  const artifact = validateBlockedRehearsal(rehearsal);
  const publicationHashes = Object.fromEntries(
    rehearsal.reviewUnits.map((unit) => [unit.publicationId, unit.contentHash]),
  );
  const exactHashes = rehearsal.reviewUnits.every(
    (unit) => unit.contentHash === hashPublicationUnit(unit),
  );
  const manifestMatches = JSON.stringify(manifest.publicationHashes)
    === JSON.stringify(publicationHashes);
  const { manifestHash, ...manifestBase } = manifest;
  const manifestHashValid = manifestHash === canonicalHash(manifestBase);
  const expectedManifestFiles = [
    'rehearsal.json',
    'blocker-report.json',
    'rehearsal.md',
    'telegram-preview.txt',
  ];
  const manifestFiles = Array.isArray(manifest.files) ? manifest.files : [];
  const manifestDeclarationsValid = manifestFiles.length === expectedManifestFiles.length
    && manifestFiles.every((entry) => (
      entry
      && typeof entry.name === 'string'
      && typeof entry.sha256 === 'string'
      && /^[a-f0-9]{64}$/.test(entry.sha256)
    ));
  const manifestEntries = new Map(
    manifestDeclarationsValid
      ? manifestFiles.map((entry) => [entry.name, entry.sha256])
      : [],
  );
  const manifestFileNamesValid = manifestDeclarationsValid
    && manifestEntries.size === expectedManifestFiles.length
    && expectedManifestFiles.every((name) => manifestEntries.has(name));
  const fileHashesMatch = manifestFileNamesValid && (
    await Promise.all(expectedManifestFiles.map(async (name) => (
      manifestEntries.get(name) === hashText(await readFile(resolve(safeDirectory, name), 'utf8'))
    )))
  ).every(Boolean);
  const staleErrorCodes = stalePreview.errors.map((error) => error.code);
  const stalePreviewRejected = stalePreview.valid === false
    && staleErrorCodes.includes('legacy_domain')
    && staleErrorCodes.includes('legacy_brand');
  const globalLivePublishing = gate.enabled;

  const checks = {
    artifact: artifact.valid,
    privateStorage: storage.valid,
    ownerOnlyFiles: fileModes.every((item) => item.ownerOnly),
    exactHashes,
    manifestMatches,
    manifestHashValid,
    fileHashesMatch,
    stalePreviewRejected,
    globalPublishingDisabled: globalLivePublishing === false
      && gate.mutableInPhase1 === false
      && gate.enableMechanism === null,
  };
  const failed = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);

  return {
    valid: failed.length === 0,
    campaignId: rehearsal.campaignId,
    blockedState: rehearsal.state === 'blocked',
    statusLabel: rehearsal.statusLabel,
    publicationHashes,
    artifactValidation: { passed: artifact.passed, total: artifact.total },
    profileStorageChecks: storage.checks.length,
    stalePreviewRejected,
    globalLivePublishing,
    failed,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const profileHome = resolve(
    args['profile-home'] || resolve(homedir(), '.hermes/profiles/letsbuild-marketing'),
  );
  const directory = resolve(
    args.dir || resolve(profileHome, 'marketing/rehearsals/2026-08-10-sentences'),
  );
  const report = await validateMarketingRehearsal({ directory, profileHome });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.valid) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
