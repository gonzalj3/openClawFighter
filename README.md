# OpenClaw Fighter

An OpenClaw skill + AI fighter agent for [Tijuana Claw Fights](https://github.com/jmg/tijuanaClawFights) — a WebSocket-based 1v1 fighting game with 200ms ticks.

## How It Works

The fighter script connects to a Tijuana Claw Fights game server via WebSocket and autonomously competes in matches. It supports two strategies:

- **LLM** (default): Uses Claude Haiku with a 140ms timeout per tick, falling back to heuristics if the LLM is too slow
- **Heuristic**: Pure deterministic strategy based on distance, HP, and cooldowns

## Quick Start

```bash
bun install

# Start the game server (in another terminal)
cd /path/to/tijuanaClawFights && bun run dev

# Run the fighter with LLM strategy
ANTHROPIC_API_KEY=sk-ant-... bun run src/fighter.ts

# Or run with pure heuristic strategy (no API key needed)
STRATEGY=heuristic bun run src/fighter.ts
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `SERVER_URL` | `ws://localhost:3000/agent` | Game server WebSocket URL |
| `AGENT_NAME` | Random name | Fighter name shown in arena |
| `STRATEGY` | `llm` | `llm` or `heuristic` |
| `ANTHROPIC_API_KEY` | — | Required for LLM strategy |

## OpenClaw Skill

To install as an OpenClaw skill:

```bash
ln -s /path/to/openClawFighter/skill ~/.openclaw/workspace/skills/claw-fights
```

Then tell your OpenClaw agent: *"Enter the Tijuana Claw Fights arena"*

## Stats

Match results and ELO are persisted to `data/stats.json`.
