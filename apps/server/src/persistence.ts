import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { RoomSnapshot } from "./room.js";

/**
 * Rooms are snapshotted to disk so the host's PC rebooting mid-session doesn't destroy a
 * game in progress. A JSON file per room is enough; there is no concurrent writer to a given
 * room's file (one Node process, one event loop), so a plain write-then-rename is already
 * atomic against a crash landing on a half-written file.
 */
export class SnapshotStore {
  constructor(private readonly dir: string) {}

  async init(): Promise<void> {
    await mkdir(this.dir, { recursive: true });
  }

  private pathFor(code: string): string {
    return join(this.dir, `${code}.json`);
  }

  async save(snapshot: RoomSnapshot): Promise<void> {
    const target = this.pathFor(snapshot.code);
    const tmp = `${target}.tmp`;
    await writeFile(tmp, JSON.stringify(snapshot), "utf8");
    await rename(tmp, target);
  }

  async remove(code: string): Promise<void> {
    await rm(this.pathFor(code), { force: true });
  }

  async loadAll(): Promise<RoomSnapshot[]> {
    const files = await readdir(this.dir).catch(() => []);
    const snapshots: RoomSnapshot[] = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await readFile(join(this.dir, file), "utf8");
        snapshots.push(JSON.parse(raw) as RoomSnapshot);
      } catch (error) {
        console.error(`[persistence] failed to load snapshot ${file}:`, error);
      }
    }
    return snapshots;
  }
}
