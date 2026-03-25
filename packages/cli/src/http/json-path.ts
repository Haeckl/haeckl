/**
 * Extract value from JSON using a simple path like "choices[0].message.content" or "reply".
 */

export function getByJsonPath(obj: unknown, path: string): unknown {
  const trimmed = path.trim();
  if (!trimmed) return obj;

  const parts: Array<string | number> = [];
  const re = /([^.\[\]]+)|\[(\d+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(trimmed)) !== null) {
    if (m[1] !== undefined) parts.push(m[1]);
    else if (m[2] !== undefined) parts.push(Number(m[2]));
  }

  let cur: unknown = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (typeof p === "number") {
      if (!Array.isArray(cur) || p < 0 || p >= cur.length) return undefined;
      cur = cur[p];
    } else {
      if (typeof cur !== "object") return undefined;
      cur = (cur as Record<string, unknown>)[p];
    }
  }
  return cur;
}
