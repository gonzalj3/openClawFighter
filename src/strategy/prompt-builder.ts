import type { GameStateMsg } from "../types";
import type { MatchSession } from "../match-session";

export const SYSTEM_PROMPT = `You are a fighting game AI in Tijuana Claw Fights. You control a fighter in a 1v1 arena.

## Arena
- Width: 0-10, two fighters
- Tick rate: 200ms, 300 ticks per match (60s)

## Actions (pick exactly ONE per tick)
- punch: 10 dmg, no cooldown, range ≤2
- kick: 15 dmg, 2-tick cooldown, range ≤2
- special: 25 dmg, 5-tick cooldown, range ≤2
- block: negates incoming attack, 2-tick cooldown
- jump: dodges attacks + moves 1 away from opponent
- move_left / move_right: move 1 unit

## Combat Rules
- Attacks hit if distance ≤ 2 and target isn't jumping
- Block negates all damage from that tick
- Jump dodges AND repositions 1 away
- Both fighters act simultaneously

## Strategy Tips
- Close distance before attacking (move toward opponent when dist > 2)
- Use special when off cooldown for max damage
- Block or jump when you expect an attack
- Track opponent patterns to predict and counter

Respond with ONLY the action name. No explanation.`;

export function buildUserPrompt(state: GameStateMsg, session: MatchSession): string {
  const { you, opponent, tick, timeRemaining } = state;
  const dist = Math.abs(you.x - opponent.x);

  const cds = Object.entries(you.cooldowns)
    .map(([k, v]) => `${k}:${v}`)
    .join(",") || "none";

  const oppCds = Object.entries(opponent.cooldowns)
    .map(([k, v]) => `${k}:${v}`)
    .join(",") || "none";

  const oppFav = session.oppFavorite();
  const history = session.recentHistory(4);

  return `T${tick} ${timeRemaining}s left
Me: hp=${you.hp} x=${you.x} cd=[${cds}]
Opp: hp=${opponent.hp} x=${opponent.x} cd=[${oppCds}] last=${opponent.lastAction ?? "-"}
Dist: ${dist}${oppFav ? ` OppFav: ${oppFav}` : ""}
${history}
Action?`;
}
