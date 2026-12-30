import { createHash, randomBytes } from "crypto";

const RECEIPT_CODE_REGEX = /^[a-f0-9]{16}$/;

/** Generates a 16-character random receipt code shown to the voter once. */
export function generateReceiptCode(): string {
  return randomBytes(8).toString("hex");
}

/** Hashes a receipt code so the plain code is never stored in the database. */
export function hashReceiptCode(code: string): string {
  return createHash("sha256").update(code.trim().toLowerCase()).digest("hex");
}

export function isValidReceiptCode(code: unknown): code is string {
  return (
    typeof code === "string" &&
    RECEIPT_CODE_REGEX.test(code.trim().toLowerCase())
  );
}
