/**
 * In-memory singleton (one record) + its route handlers — used for config-style
 * resources like SiteConfig. PATCH does a shallow top-level merge (a provided
 * section replaces that whole section).
 */

import type { z } from "zod";
import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { parseJsonBody } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";

export class InMemorySingleton<T> {
  private value: T;

  constructor(initial: T) {
    this.value = structuredClone(initial);
  }

  async get(): Promise<T> {
    return structuredClone(this.value);
  }

  async update(patch: Partial<T>): Promise<T> {
    this.value = { ...this.value, ...patch };
    return this.get();
  }
}

export function makeSingletonRoutes<T>(singleton: InMemorySingleton<T>, patchSchema: z.ZodTypeAny) {
  return {
    publicGet: (request: Request) =>
      handle(request, async (requestId) => jsonOk(await singleton.get(), requestId)),

    adminGet: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        return jsonOk(await singleton.get(), requestId);
      }),

    adminPatch: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const patch = await parseJsonBody(patchSchema, request);
        return jsonOk(await singleton.update(patch as Partial<T>), requestId);
      }),
  };
}
