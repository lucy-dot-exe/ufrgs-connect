// User-managed allowlist of web origins permitted to read cached data via
// chrome.runtime.onMessageExternal (see ARCHITECTURE.md). The manifest's
// externally_connectable is deliberately wide open (*://*/*) — Chrome has no
// way to make that allowlist user-editable at runtime, so the real gate
// lives here, checked against the browser-verified sender.origin.

const STORAGE_KEY = "allowedOrigins";

export async function getAllowedOrigins(): Promise<string[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return Array.isArray(stored[STORAGE_KEY]) ? stored[STORAGE_KEY] : [];
}

export async function isOriginAllowed(origin: string): Promise<boolean> {
  const allowed = await getAllowedOrigins();
  return allowed.includes(origin);
}

export async function addAllowedOrigin(origin: string): Promise<string[]> {
  const allowed = await getAllowedOrigins();
  if (!allowed.includes(origin)) {
    allowed.push(origin);
    await chrome.storage.local.set({ [STORAGE_KEY]: allowed });
  }
  return allowed;
}

export async function removeAllowedOrigin(origin: string): Promise<string[]> {
  const allowed = (await getAllowedOrigins()).filter((o) => o !== origin);
  await chrome.storage.local.set({ [STORAGE_KEY]: allowed });
  return allowed;
}
