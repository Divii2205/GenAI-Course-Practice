/**
 * Helpers for working with the agent's message history:
 * final-answer extraction, tool-execution tracing and source-URL verification.
 */

/** Returns the text of the final AI message, or "" if the run did not end with an answer. */
export function getFinalText(messages) {
  const last = Array.isArray(messages) ? messages.at(-1) : undefined;
  if (!last || last.type !== "ai" || (last.tool_calls?.length ?? 0) > 0) return "";
  const text = typeof last.text === "string" ? last.text : typeof last.content === "string" ? last.content : "";
  return text.trim();
}

/** Lists every tool call the model requested together with the tool's result. */
export function collectToolActivity(messages) {
  const requested = new Map();
  const activity = [];
  for (const message of messages ?? []) {
    if (message.type === "ai") {
      for (const call of message.tool_calls ?? []) requested.set(call.id, call);
    } else if (message.type === "tool") {
      const call = requested.get(message.tool_call_id);
      activity.push({
        name: message.name ?? call?.name ?? "unknown",
        args: call?.args ?? {},
        status: message.status ?? "success",
        content: typeof message.content === "string" ? message.content : JSON.stringify(message.content),
      });
    }
  }
  return activity;
}

/** Interprets a tavily_search tool result. */
export function parseSearchResult(content) {
  try {
    const data = JSON.parse(content);
    if (data?.error) return { ok: false, error: String(data.error), urls: [] };
    const results = Array.isArray(data?.results) ? data.results : [];
    const urls = results.map((r) => r?.url).filter((u) => typeof u === "string" && u.length > 0);
    return urls.length > 0 ? { ok: true, urls } : { ok: false, error: "No results returned.", urls: [] };
  } catch {
    return { ok: false, error: String(content).slice(0, 200), urls: [] };
  }
}

/** Summarises search activity: which searches ran, which succeeded and which URLs were retrieved. */
export function summarizeSearches(activity, toolName = "tavily_search") {
  const searches = activity
    .filter((a) => a.name === toolName)
    .map((a) => ({ query: a.args?.query, ...(a.status === "error" ? { ok: false, error: a.content, urls: [] } : parseSearchResult(a.content)) }));
  const retrievedUrls = [...new Set(searches.flatMap((s) => s.urls))];
  return { searches, successful: searches.filter((s) => s.ok).length, retrievedUrls };
}

/** Prints a compact trace of tool execution to the terminal (never sent to clients). */
export function logToolActivity(tag, activity) {
  if (activity.length === 0) {
    console.log(`[${tag}] No tools were called.`);
    return;
  }
  activity.forEach((a, i) => {
    let outcome = a.status;
    if (a.name === "tavily_search") {
      const r = a.status === "error" ? { ok: false, error: a.content } : parseSearchResult(a.content);
      outcome = r.ok ? `success, ${r.urls.length} result(s)` : `failed: ${String(r.error).slice(0, 120)}`;
    }
    console.log(`[${tag}] tool #${i + 1} ${a.name} args=${JSON.stringify(a.args)} -> ${outcome}`);
  });
}

const URL_PATTERN = /https?:\/\/[^\s<>"'`\])]+/g;
const normalizeUrl = (url) => url.replace(/[.,;:!?*_]+$/, "").replace(/\/+$/, "").toLowerCase();

/**
 * Removes URLs that were not actually retrieved by the search tool, so the client
 * never receives a fabricated link. Returns the cleaned text and the removed URLs.
 */
export function removeUnverifiedUrls(text, retrievedUrls) {
  const allowed = new Set(retrievedUrls.map(normalizeUrl));
  const removed = [];
  const cleaned = text.replace(URL_PATTERN, (match) => {
    const trailing = match.match(/[.,;:!?*_]+$/)?.[0] ?? "";
    if (allowed.has(normalizeUrl(match))) return match;
    removed.push(match.slice(0, match.length - trailing.length));
    return `[unverified link removed]${trailing}`;
  });
  return { text: cleaned, removed };
}
