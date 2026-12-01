// Observed ALPHA SK-01 frames; checksum and flags remain unverified.
export function decodeWeight(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== 20 ||
      bytes[0] !== 0xac || bytes[1] !== 0x41 || bytes[2] !== 1 ||
      bytes[3] !== 0 || bytes[18] !== 0xa6) return null;
  const milligrams = bytes[4] * 65536 + bytes[5] * 256 + bytes[6];
  if (milligrams > 5000000) return null;
  return { milligrams, grams: Math.round(milligrams / 1000) };
}
