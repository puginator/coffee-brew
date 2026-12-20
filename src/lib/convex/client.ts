"use client";

import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { appConfig, isConvexConfigured } from "@/lib/config";

let browserClient: ConvexHttpClient | null = null;
let tokenProvider: (() => Promise<string | null>) | null = null;

export function getBrowserConvexClient(): ConvexHttpClient | null {
  if (!isConvexConfigured) {
    return null;
  }

  if (!browserClient) {
    browserClient = new ConvexHttpClient(appConfig.convexUrl!);
  }

  return browserClient;
}

export function setConvexTokenProvider(provider: (() => Promise<string | null>) | null): void {
  tokenProvider = provider;
}

async function refreshClientAuth(): Promise<void> {
  const client = getBrowserConvexClient();
  if (!client) {
    return;
  }

  if (!tokenProvider) {
    client.clearAuth();
    return;
  }

  try {
    const token = await tokenProvider();
    if (token) {
      client.setAuth(token);
    } else {
      client.clearAuth();
    }
  } catch {
    client.clearAuth();
  }
}

export async function convexQuery<T>(name: string, args: Record<string, unknown> = {}): Promise<T | null> {
  const client = getBrowserConvexClient();
  if (!client) {
    return null;
  }

  try {
    await refreshClientAuth();
    return (await client.query(name as never, args as never)) as T;
  } catch {
    return null;
  }
}

// Throws an Error whose message is safe to show the user.
export async function convexMutationOrThrow<T>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const client = getBrowserConvexClient();
  if (!client) {
    throw new Error("The server isn't configured.");
  }

  try {
    await refreshClientAuth();
    return (await client.mutation(name as never, args as never)) as T;
  } catch (error) {
    if (error instanceof ConvexError && typeof error.data === "string") {
      throw new Error(error.data);
    }
    throw new Error("Couldn't reach the server. Your changes weren't saved.");
  }
}

export async function convexMutation<T>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T | null> {
  try {
    return await convexMutationOrThrow<T>(name, args);
  } catch {
    return null;
  }
}
