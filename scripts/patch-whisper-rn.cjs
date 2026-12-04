'use strict';

const fs = require('node:fs');
const path = require('node:path');

const packageJsonPath = require.resolve('whisper.rn/package.json');
const whisperPackage = require(packageJsonPath);
const supportedVersions = new Set(['0.8.0-rc.3']);

if (!supportedVersions.has(whisperPackage.version)) {
  throw new Error(
    `Unsupported whisper.rn version ${whisperPackage.version}; review the nullable asset-source compatibility patch before continuing.`,
  );
}

const sourcePath = path.join(path.dirname(packageJsonPath), 'src', 'index.ts');
const originalSource = fs.readFileSync(sourcePath, 'utf8');
const original = 'const { uri } = Image.resolveAssetSource(asset)';
const replacement = [
  'const resolvedAsset = Image.resolveAssetSource(asset)',
  '        if (!resolvedAsset) return undefined',
  '        const { uri } = resolvedAsset',
].join('\n');

if (originalSource.includes('const resolvedAsset = Image.resolveAssetSource(asset)')) {
  console.log('whisper.rn nullable asset-source patch already applied');
  process.exit(0);
}

if (!originalSource.includes(original)) {
  throw new Error('Expected whisper.rn asset-source block not found; refusing to patch an unknown source layout.');
}

fs.writeFileSync(sourcePath, originalSource.replace(original, replacement));
console.log('Applied whisper.rn nullable asset-source compatibility patch');
