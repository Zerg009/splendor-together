import { z } from "zod";

/**
 * The wire contract. Everything a client sends is parsed through these schemas before the
 * server ever calls into the engine — an untrusted payload must never reach `applyAction`
 * as a trusted `Action`. Shapes are kept in lockstep with `@splendor/engine`'s types by the
 * compile-time assertions at the bottom of this file: if the engine's `Action` union changes
 * and this schema does not, the protocol package fails to typecheck.
 */

export const GemColorSchema = z.enum(["diamond", "sapphire", "emerald", "ruby", "onyx"]);
export const TokenColorSchema = z.enum(["diamond", "sapphire", "emerald", "ruby", "onyx", "gold"]);
export const TierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const nonNegInt = z.number().int().nonnegative();

export const GemCountSchema = z.object({
  diamond: nonNegInt,
  sapphire: nonNegInt,
  emerald: nonNegInt,
  ruby: nonNegInt,
  onyx: nonNegInt,
});

export const TokenCountSchema = z.object({
  diamond: nonNegInt,
  sapphire: nonNegInt,
  emerald: nonNegInt,
  ruby: nonNegInt,
  onyx: nonNegInt,
  gold: nonNegInt,
});

const cardId = z.string().min(1).max(64);
const nobleId = z.string().min(1).max(64);
const boardIndex = z.number().int().min(0).max(31);

export const CardSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("visible"), tier: TierSchema, index: boardIndex }),
  z.object({ kind: z.literal("deck"), tier: TierSchema }),
]);

export const PurchaseSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("visible"), tier: TierSchema, index: boardIndex }),
  z.object({ kind: z.literal("reserved"), cardId }),
]);

const distinctColors = z
  .array(GemColorSchema)
  .min(1)
  .max(3)
  .refine((colors) => new Set(colors).size === colors.length, "colours must be distinct");

export const ActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("takeDifferent"), colors: distinctColors }),
  z.object({ type: z.literal("takeTwo"), color: GemColorSchema }),
  z.object({ type: z.literal("reserve"), source: CardSourceSchema }),
  z.object({ type: z.literal("purchase"), source: PurchaseSourceSchema, payment: TokenCountSchema }),
  z.object({ type: z.literal("discardTokens"), tokens: TokenCountSchema }),
  z.object({ type: z.literal("chooseNoble"), nobleId }),
  z.object({ type: z.literal("pass") }),
]);

export type WireAction = z.infer<typeof ActionSchema>;

// ---------------------------------------------------------------------------
// client -> server
// ---------------------------------------------------------------------------

const playerName = z.string().trim().min(1).max(24);
const roomCode = z.string().trim().min(4).max(8);
/** A client-chosen bound, not security: the server independently rate-limits the socket. */
const chatText = z.string().min(1).max(500);
const emoteId = z.string().min(1).max(16);

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("createRoom"), name: playerName, playerCount: z.union([z.literal(2), z.literal(3), z.literal(4)]) }),
  z.object({ type: z.literal("joinRoom"), roomCode, name: playerName }),
  z.object({ type: z.literal("setReady"), ready: z.boolean() }),
  z.object({ type: z.literal("startGame") }),
  z.object({ type: z.literal("gameAction"), actionSeq: nonNegInt, action: ActionSchema }),
  z.object({ type: z.literal("chat"), text: chatText }),
  z.object({ type: z.literal("emote"), emote: emoteId }),
  z.object({ type: z.literal("rejoin"), roomCode, sessionToken: z.string().min(1).max(512) }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

// ---------------------------------------------------------------------------
// server -> client
// ---------------------------------------------------------------------------

/**
 * The server never parses its own output, so these schemas exist for the client's benefit
 * (defend against protocol drift between a stale client and a redeployed server) rather than
 * as a security boundary. Payloads whose shape is already guaranteed by TypeScript across the
 * shared workspace (`PlayerView`, `RoomState` — see redact.ts / room.ts) are typed precisely
 * but validated here only at the envelope level, to avoid re-deriving a second, divergent
 * description of a shape the type checker already pins down end to end.
 */

export const SeatInfoSchema = z.object({
  seat: nonNegInt,
  name: z.string(),
  ready: z.boolean(),
  connected: z.boolean(),
  isHost: z.boolean(),
});

export const RoomStateSchema = z.object({
  roomCode: z.string(),
  maxPlayers: z.number().int(),
  phase: z.enum(["lobby", "inGame"]),
  seats: z.array(SeatInfoSchema),
});

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("roomState"), room: RoomStateSchema }),
  // `view` carries the PlayerView shape from redact.ts; validated by the type system, not re-schema'd here.
  z.object({ type: z.literal("playerView"), view: z.custom<unknown>(() => true) }),
  z.object({ type: z.literal("actionRejected"), actionSeq: nonNegInt, code: z.string(), message: z.string() }),
  z.object({ type: z.literal("chatMessage"), seat: nonNegInt.nullable(), name: z.string(), text: z.string(), at: z.number() }),
  z.object({ type: z.literal("emoteMessage"), seat: nonNegInt, emote: z.string(), at: z.number() }),
  z.object({ type: z.literal("joined"), seat: nonNegInt, sessionToken: z.string(), roomCode: z.string(), nextActionSeq: nonNegInt }),
  z.object({ type: z.literal("error"), code: z.string(), message: z.string() }),
]);

export type ServerMessageEnvelope = z.infer<typeof ServerMessageSchema>;

// ---------------------------------------------------------------------------
// compile-time parity: ActionSchema must accept exactly @splendor/engine's Action shape.
// If this block stops compiling, the schema above has drifted from the engine type.
// ---------------------------------------------------------------------------

import type { Action as EngineAction } from "@splendor/engine";

/**
 * Array mutability differs between the two (the engine's `Action` is deeply `readonly`,
 * zod infers mutable arrays) without that being a real shape difference, so the parity
 * check compares both sides through this to ignore mutability and catch only genuine
 * field/union drift.
 */
type DeepReadonly<T> = T extends (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

// A value typed as the engine's Action must be assignable to the schema's inferred type...
function _assertEngineActionIsWireAction(a: EngineAction): DeepReadonly<WireAction> {
  return a;
}
// ...and vice versa, so neither side can silently gain or lose a field.
function _assertWireActionIsEngineAction(a: DeepReadonly<WireAction>): EngineAction {
  return a;
}
void _assertEngineActionIsWireAction;
void _assertWireActionIsEngineAction;
