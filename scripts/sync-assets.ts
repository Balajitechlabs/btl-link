import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Syncs binary image assets from /assets into TypeScript modules under src/assets/embedded
 * so both Bun tests and Cloudflare Workers edge builds share identical assets without runtime fs access.
 *
 * Usage: bun run sync:assets
 */
const ROOT = resolve(import.meta.dir, '..');

function wrapBase64(b64: string, width = 100): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += width) {
    lines.push(`  '${b64.slice(i, i + width)}'`);
  }
  return `[\n${lines.join(',\n')},\n].join('')`;
}

function encodeAsset(relativePath: string): string {
  const fullPath = resolve(ROOT, relativePath);
  return readFileSync(fullPath).toString('base64');
}

function writeSingleAssetModule(
  targetPath: string,
  sourceFile: string,
  fnName: string,
  constName: string,
) {
  const b64 = encodeAsset(sourceFile);
  const content = `// Auto-generated from ${sourceFile}, run \`bun run sync:assets\` after replacing the image.\nimport { decodeBase64Bytes } from '../binaryCodec';\n\nconst ${constName} = ${wrapBase64(b64)};\n\nexport function ${fnName}(): Uint8Array<ArrayBuffer> {\n  return decodeBase64Bytes(${constName});\n}\n`;
  writeFileSync(resolve(ROOT, targetPath), content, 'utf-8');
}

writeSingleAssetModule(
  'src/assets/embedded/avatar.ts',
  'assets/avatar.jpg',
  'getAvatarBytes',
  'AVATAR_BASE64',
);

writeSingleAssetModule(
  'src/assets/embedded/banner.ts',
  'assets/banner.jpg',
  'getBannerBytes',
  'BANNER_BASE64',
);

writeSingleAssetModule(
  'src/assets/embedded/font.ts',
  'assets/google-sans-flex.woff2',
  'getGoogleSansFlexWoff2Bytes',
  'GOOGLE_SANS_FLEX_BASE64',
);

const favDark = encodeAsset('assets/favicon-dark.png');
const favLight = encodeAsset('assets/favicon-light.png');
const favContent = `// Auto-generated from assets/favicon-dark.png and assets/favicon-light.png, run \`bun run sync:assets\`.\nimport { decodeBase64Bytes } from '../binaryCodec';\n\nconst FAVICON_DARK_BASE64 = ${wrapBase64(favDark)};\n\nconst FAVICON_LIGHT_BASE64 = ${wrapBase64(favLight)};\n\nexport function getFaviconDarkBytes(): Uint8Array<ArrayBuffer> {\n  return decodeBase64Bytes(FAVICON_DARK_BASE64);\n}\n\nexport function getFaviconLightBytes(): Uint8Array<ArrayBuffer> {\n  return decodeBase64Bytes(FAVICON_LIGHT_BASE64);\n}\n`;
writeFileSync(resolve(ROOT, 'src/assets/embedded/favicons.ts'), favContent, 'utf-8');

console.log('Synced embedded binary assets cleanly.');
