import { beforeEach, describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  failFor: null as string | null,
}));

vi.mock("@/lib/config", () => ({ isConvexConfigured: true }));
vi.mock("@/lib/convex/client", () => ({
  convexMutationOrThrow: async (_name: string, args: Record<string, unknown>) => {
    if (args.clientId === server.failFor) throw new Error("offline");
    server.rows.push({ ...args, id: `server-${args.clientId}` });
  },
  convexQuery: async () => server.rows,
}));

import { listBrewLogs } from "@/lib/brewLog";

const KEY = "coffee-brew-log";
const localIds = () =>
  (JSON.parse(localStorage.getItem(KEY) ?? "[]") as { id: string }[]).map((entry) => entry.id);

beforeEach(() => {
  server.rows = [];
  server.failFor = null;
  localStorage.setItem(
    KEY,
    JSON.stringify([
      { id: "b", brewedAt: "2026-02-02" },
      { id: "a", brewedAt: "2026-01-01" },
    ]),
  );
});

describe("signing in with a local log", () => {
  it("uploads each brew once, even when two views load together", async () => {
    const [first] = await Promise.all([listBrewLogs(true), listBrewLogs(true)]);
    expect(first.map((entry) => entry.id)).toEqual(["server-b", "server-a"]);
    expect(server.rows).toHaveLength(2);
    expect(localIds()).toEqual([]);
  });

  it("keeps and still shows a brew that fails to upload", async () => {
    server.failFor = "b";
    const list = await listBrewLogs(true);
    expect(list.map((entry) => entry.id)).toEqual(["b", "server-a"]);
    expect(localIds()).toEqual(["b"]);
  });

  it("leaves the local log alone when signed out", async () => {
    expect(await listBrewLogs(false)).toHaveLength(2);
    expect(server.rows).toHaveLength(0);
  });
});
