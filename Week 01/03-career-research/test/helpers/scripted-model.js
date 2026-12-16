// A minimal chat model that replays scripted AI messages, so the real createAgent
// loop (model -> tool -> model) can be tested without any API key or network.
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { AIMessage } from "@langchain/core/messages";

export class ScriptedChatModel extends BaseChatModel {
  constructor(responses) {
    super({});
    this.responses = responses;
    this.index = 0;
    this.received = [];
  }

  _llmType() {
    return "scripted";
  }

  bindTools() {
    return this;
  }

  async _generate(messages) {
    this.received.push(messages);
    const next = this.responses[Math.min(this.index++, this.responses.length - 1)];
    if (next instanceof Error) throw next;
    const message = typeof next === "string" ? new AIMessage(next) : next;
    return { generations: [{ message, text: message.text }] };
  }
}

export const toolCall = (name, args, id = `call_${Math.random().toString(36).slice(2, 8)}`) =>
  new AIMessage({ content: "", tool_calls: [{ id, name, args }] });
