import { Hash } from "@chainsafe/as-sha256";

export function generateHash(data: string): string {
  const hash = new Hash();
  const bytes = Uint8Array.wrap(String.UTF8.encode(data));
  hash.update(bytes);
  const result = hash.digest();

  // Convert bytes to hex string
  const hexChars = "0123456789abcdef";
  let hex = "";
  for (let i = 0; i < result.length; i++) {
    const b = result[i];
    hex += hexChars.charAt((b >> 4) & 0x0f);
    hex += hexChars.charAt(b & 0x0f);
  }
  return hex;
}

export function generateHardwareID(
  screenWidth: i32,
  screenHeight: i32,
  colorDepth: i32,
  hardwareConcurrency: i32,
  platform: string,
  language: string,
  timezone: string
): string {
  const components = [
    screenWidth.toString(),
    screenHeight.toString(),
    colorDepth.toString(),
    hardwareConcurrency.toString(),
    platform,
    language,
    timezone
  ];

  const stableData = components.join("||");
  return generateHash(stableData);
}

export function formatUUID(hex: string): string {
  if (hex.length < 32) return hex;
  return hex.substring(0, 8) + "-" +
    hex.substring(8, 12) + "-" +
    hex.substring(12, 16) + "-" +
    hex.substring(16, 20) + "-" +
    hex.substring(20, 32);
}
