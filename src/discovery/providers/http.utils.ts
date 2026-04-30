export async function safeFetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      const body = await response.text();
      // eslint-disable-next-line no-console
      console.warn("HTTP request failed", { url, status: response.status, body });
      return null;
    }
    return await response.json() as T;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn("HTTP request error", { url, error });
    return null;
  }
}
