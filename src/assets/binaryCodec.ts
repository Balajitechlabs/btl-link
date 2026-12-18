/**
 * Decodes a Base64-encoded binary asset string into a mutable ArrayBuffer-backed Uint8Array
 * compatible with Cloudflare Workers HTTP Response bodies.
 */
export function decodeBase64Bytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
