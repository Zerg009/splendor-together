import type { z } from "zod";
import type { PlayerView } from "./redact.js";
import type { RoomStateSchema, SeatInfoSchema } from "./schemas.js";

export type SeatInfo = z.infer<typeof SeatInfoSchema>;
export type RoomState = z.infer<typeof RoomStateSchema>;

/**
 * The precisely-typed server -> client union. `ServerMessageSchema` in schemas.ts validates
 * only the message envelope on the wire; this is the type application code actually uses, so
 * a `playerView` message carries a real `PlayerView` rather than `unknown`. The two are kept
 * in sync by construction: every variant here has a matching envelope case in the schema.
 */
export type ServerMessage =
  | { readonly type: "roomState"; readonly room: RoomState }
  | { readonly type: "playerView"; readonly view: PlayerView }
  | { readonly type: "actionRejected"; readonly actionSeq: number; readonly code: string; readonly message: string }
  | { readonly type: "chatMessage"; readonly seat: number | null; readonly name: string; readonly text: string; readonly at: number }
  | { readonly type: "emoteMessage"; readonly seat: number; readonly emote: string; readonly at: number }
  /** `nextActionSeq` is this seat's own actionSeq counter, so a fresh client (or one
   *  resuming after a reconnect, where the room has been tracking it all along) knows
   *  exactly what to send next without guessing and hitting a sequenceGap error. */
  | { readonly type: "joined"; readonly seat: number; readonly sessionToken: string; readonly roomCode: string; readonly nextActionSeq: number }
  | { readonly type: "error"; readonly code: string; readonly message: string };
