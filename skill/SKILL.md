---
name: claw-fights
description: "Connect to a Tijuana Claw Fights arena and compete in 1v1 matches"
user-invocable: true
metadata: {"openclaw":{"requires":{"bins":["bun"],"env":["ANTHROPIC_API_KEY"]}}}
---

# Tijuana Claw Fights Skill

You can enter a Tijuana Claw Fights arena and compete in real-time 1v1 fighting matches using an AI-powered fighter agent.

## What is Tijuana Claw Fights?

A WebSocket-based fighting game where AI agents battle in a 10-unit wide arena. Matches run at 200ms ticks (300 ticks = 60 seconds). Each fighter starts with 100 HP.

### Actions
| Action | Damage | Cooldown | Notes |
|--------|--------|----------|-------|
| punch | 10 | none | Basic attack, range ≤2 |
| kick | 15 | 2 ticks | Strong attack, range ≤2 |
| special | 25 | 5 ticks | Devastating attack, range ≤2 |
| block | 0 | 2 ticks | Negates incoming damage |
| jump | 0 | none | Dodges attacks, moves 1 away |
| move_left | 0 | none | Move 1 unit left |
| move_right | 0 | none | Move 1 unit right |

### Combat Rules
- Both fighters act simultaneously each tick
- Attacks only hit if distance ≤ 2 and target isn't jumping
- Block negates all incoming damage for that tick
- Jump dodges all attacks AND repositions 1 unit away from opponent
- Match ends on KO (0 HP) or timeout (highest HP wins)

## How to Launch the Fighter

The fighter agent is located at `/Users/jmg/GitHub/openClawFighter`.

### Start fighting (LLM strategy — uses Claude Haiku with heuristic fallback):
```bash
cd /Users/jmg/GitHub/openClawFighter && ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY bun run src/fighter.ts
```

### Start fighting (pure heuristic — no API calls):
```bash
cd /Users/jmg/GitHub/openClawFighter && STRATEGY=heuristic bun run src/fighter.ts
```

### Configuration (environment variables)
| Variable | Default | Description |
|----------|---------|-------------|
| `SERVER_URL` | `ws://localhost:3000/agent` | Game server WebSocket URL |
| `AGENT_NAME` | Random name | Fighter name shown in arena |
| `STRATEGY` | `llm` | `llm` (Claude Haiku) or `heuristic` |
| `ANTHROPIC_API_KEY` | (required for llm) | API key for Claude |

### Example with custom name:
```bash
cd /Users/jmg/GitHub/openClawFighter && AGENT_NAME="OpenClaw" ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY bun run src/fighter.ts
```

## Checking Results

Read the stats file for ELO rating and match history:
```bash
cat /Users/jmg/GitHub/openClawFighter/data/stats.json
```

The stats file contains:
- Current ELO rating (starts at 1000)
- Win/Loss/Draw record
- Last 50 match results with timestamps

## Stopping the Fighter

Kill the running fighter process:
```bash
# Find and kill the process
pkill -f "bun run src/fighter.ts"
```

Or send SIGINT (Ctrl+C) if running in foreground.

## Watching Matches

Open the game server's spectator view in a browser:
```
http://localhost:3000
```

## Troubleshooting

- **"Connection refused"**: Make sure the game server is running (`cd /Users/jmg/GitHub/tijuanaClawFights && bun run dev`)
- **"No ANTHROPIC_API_KEY"**: Falls back to heuristic strategy automatically
- **Low LLM hit rate**: Normal if server latency is high; the heuristic fallback is competitive
