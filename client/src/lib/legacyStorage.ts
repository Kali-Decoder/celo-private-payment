const OLD_PREFIX = "redsand.";
const NEW_PREFIX = "envelope.";

/**
 * Move data saved under the project's old name to the new keys.
 * Payment notes hold the only copy of their secrets, so an old key is removed
 * only after its value is saved, and existing new data is never overwritten.
 */
export function migrateLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    const oldKeys = Object.keys(localStorage).filter((k) => k.startsWith(OLD_PREFIX));
    for (const oldKey of oldKeys) {
      const newKey = NEW_PREFIX + oldKey.slice(OLD_PREFIX.length);
      const value = localStorage.getItem(oldKey);
      if (value === null || localStorage.getItem(newKey) !== null) continue;
      localStorage.setItem(newKey, value.replaceAll('"redsandPublicKey"', '"envelopePublicKey"'));
      localStorage.removeItem(oldKey);
    }
  } catch (err) {
    console.warn("Could not migrate saved data:", err);
  }
}
