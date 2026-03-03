import Anthropic from "@anthropic-ai/sdk";
import type { Action, GameStateMsg, Strategy } from "../types";
import { HeuristicStrategy } from "./heuristic-strategy";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompt-builder";
import type { MatchSession } from "../match-session";

const VALID_ACTIONS = new Set<Action>([
  "punch", "kick", "block", "move_left", "move_right", "jump", "special",
]);

const LLM_TIMEOUT_MS = 140;

export class LLMStrategy implements Strategy {
  private client: Anthropic;
  private fallback: HeuristicStrategy;
  private session: MatchSession;
  private cachedSystemBlocks: Anthropic.Messages.TextBlockParam[];

  // Stats
  llmHits = 0;
  llmMisses = 0;

  constructor(apiKey: string, session: MatchSession) {
    this.client = new Anthropic({ apiKey });
    this.fallback = new HeuristicStrategy();
    this.session = session;
    this.cachedSystemBlocks = [
      {
        type: "text" as const,
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" as const },
      },
    ];
  }

  get hitRate(): string {
    const total = this.llmHits + this.llmMisses;
    if (total === 0) return "N/A";
    return `${Math.round((this.llmHits / total) * 100)}%`;
  }

  async pickAction(state: GameStateMsg): Promise<Action> {
    const userPrompt = buildUserPrompt(state, this.session);

    const llmCall = this.client.messages
      .create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 10,
        system: this.cachedSystemBlocks,
        messages: [{ role: "user", content: userPrompt }],
      })
      .then((res) => {
        const text = (res.content[0] as Anthropic.Messages.TextBlock)?.text
          ?.trim()
          .toLowerCase();
        if (text && VALID_ACTIONS.has(text as Action)) {
          return text as Action;
        }
        return null;
      })
      .catch(() => null);

    const timeout = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), LLM_TIMEOUT_MS)
    );

    const result = await Promise.race([llmCall, timeout]);

    if (result) {
      this.llmHits++;
      return result;
    }

    this.llmMisses++;
    return this.fallback.decide(state);
  }
}
