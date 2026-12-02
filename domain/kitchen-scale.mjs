// Experimental ALPHA SK-01 protocol, validated against captured frames.
export function decodeScaleFrame(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== 20 ||
      bytes[0] !== 0xac || bytes[1] !== 0x41 || bytes[2] !== 1 ||
      bytes[3] !== 0 || bytes[18] !== 0xa6) return null;
  // Only the observed frame layout is supported.
  if (bytes.slice(7, 18).some(value => value !== 0)) return null;
  const checksum = (0xa7 + bytes[4] + bytes[5] + bytes[6]) & 0xff;
  if (bytes[19] !== checksum) return null;
  const milligrams = bytes[4] * 65536 + bytes[5] * 256 + bytes[6];
  if (milligrams > 5000000) return null;
  return { milligrams, grams: Math.round(milligrams / 1000) };
}
