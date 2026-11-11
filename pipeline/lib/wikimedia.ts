// Polite access to Wikimedia APIs: identifying User-Agent, one request at a time, small pause.

const USER_AGENT = "Derive/0.1 (https://github.com/duartevital/Derive)";
const PAUSE_MS = 300;

let last = 0;

export async function wikimediaGet(url: string, params: Record<string, string>): Promise<any> {
  const wait = last + PAUSE_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();

  const query = new URLSearchParams({ format: "json", ...params });
  const res = await fetch(`${url}?${query}`, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${url} returned ${res.status} ${res.statusText}`);
  return res.json();
}

export const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
export const WIKIPEDIA_API = "https://en.wikipedia.org/w/api.php";
