/** Helpers for reading the agent's message history. */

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

/** Prints a compact trace of the agent run to the terminal (never sent to clients). */
export function logToolActivity(tag, activity) {
  if (activity.length === 0) {
    console.log(`[${tag}] Answered without calling a tool.`);
    return;
  }
  console.log(`[${tag}] ${activity.length} tool call(s): ${activity.map((a) => `${a.name}(${JSON.stringify(a.args)}) -> ${a.status}`).join(", ")}`);
}
