// Remembers the last-used username to prefill the login form. Not a
// credential, so this is fine to persist locally (see ARCHITECTURE.md).

const STORAGE_KEY = "savedUsername";

export async function getSavedUsername(): Promise<string | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return typeof stored[STORAGE_KEY] === "string" ? stored[STORAGE_KEY] : null;
}

export async function saveUsername(username: string): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: username });
}
