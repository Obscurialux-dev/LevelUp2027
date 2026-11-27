/** Client-generated ids so records can be created offline (AGENTS.md). */
export function createId(): string {
  return globalThis.crypto.randomUUID()
}
