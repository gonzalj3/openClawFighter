import { WSClient } from "./ws-client";
import { Identity } from "./identity";
import { MatchSession } from "./match-session";
import { HeuristicStrategy } from "./strategy/heuristic-strategy";
import { LLMStrategy } from "./strategy/llm-strategy";
import { join } from "path";
import type { Action, GameStateMsg, Strategy } from "./types";

// ─── Config ─────────────────────────────────────────────────────
const SERVER_URL = process.env.SERVER_URL || "ws://localhost:3000/agent";
const AGENT_NAME = process.env.AGENT_NAME || `OpenClaw-${Math.random().toString(36).slice(2, 6)}`;
const STRATEGY_MODE = process.env.STRATEGY || "llm";
const API_KEY = process.env.ANTHROPIC_API_KEY || "";
const DATA_DIR = join(import.meta.dir, "..", "data");

// ─── Setup ──────────────────────────────────────────────────────
const identity = new Identity(AGENT_NAME, DATA_DIR);
const session = new MatchSession();

let strategy: Strategy;
if (STRATEGY_MODE === "heuristic" || !API_KEY) {
  if (STRATEGY_MODE === "llm" && !API_KEY) {
    console.warn("[fighter] No ANTHROPIC_API_KEY set, falling back to heuristic strategy");
  }
  strategy = new HeuristicStrategy();
  console.log(`[${AGENT_NAME}] Strategy: heuristic`);
} else {
  strategy = new LLMStrategy(API_KEY, session);
  console.log(`[${AGENT_NAME}] Strategy: LLM (Claude Haiku, 140ms timeout)`);
}

let currentOpponent = "";

// ─── WebSocket Client ───────────────────────────────────────────
const client = new WSClient(SERVER_URL, AGENT_NAME, "openclaw", {
  onRegistered(id) {
    console.log(`[${AGENT_NAME}] Registered (id: ${id}), ELO: ${identity.elo} [${identity.record}]`);
    client.send({ type: "join_queue" });
  },

  onQueued() {
    console.log(`[${AGENT_NAME}] Queued, waiting for opponent...`);
  },

  onMatchStart(matchId, opponent, yourIndex) {
    currentOpponent = opponent;
    session.start(opponent);
    console.log(`[${AGENT_NAME}] Match started vs ${opponent} (index: ${yourIndex})`);
  },

  async onGameState(state: GameStateMsg) {
    session.recordTick(state);
    const action = await strategy.pickAction(state);
    session.setMyAction(action);
    client.send({ type: "action", tick: state.tick, action });

    if (state.tick % 20 === 0) {
      const llmInfo = strategy instanceof LLMStrategy ? ` llm_hit=${strategy.hitRate}` : "";
      console.log(
        `[${AGENT_NAME}] t=${state.tick} hp=${state.you.hp}/${state.opponent.hp} d=${Math.abs(state.you.x - state.opponent.x)} act=${action}${llmInfo}`
      );
    }
  },

  onMatchEnd(winner, reason) {
    identity.recordMatch(currentOpponent, winner, reason);
    const result = winner === AGENT_NAME ? "WIN" : winner === null ? "DRAW" : "LOSS";
    const llmInfo = strategy instanceof LLMStrategy ? ` | LLM hit rate: ${strategy.hitRate}` : "";
    console.log(
      `[${AGENT_NAME}] ${result} vs ${currentOpponent} (${reason}) | ELO: ${identity.elo} [${identity.record}]${llmInfo}`
    );

    // Re-queue after a short delay
    setTimeout(() => {
      client.send({ type: "join_queue" });
      console.log(`[${AGENT_NAME}] Re-queued`);
    }, 2000);
  },

  onError(message) {
    console.error(`[${AGENT_NAME}] Error: ${message}`);
  },

  onClose() {
    console.log(`[${AGENT_NAME}] Disconnected`);
  },
});

// ─── Start ──────────────────────────────────────────────────────
console.log(`[${AGENT_NAME}] Connecting to ${SERVER_URL}...`);
client.connect();

// Graceful shutdown
process.on("SIGINT", () => {
  console.log(`\n[${AGENT_NAME}] Shutting down...`);
  client.close();
  process.exit(0);
});
