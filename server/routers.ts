import { getSessionCookieName, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure } from "./_core/trpc";
import { consumeJinaSearch, getJinaDailyUsage } from "./db";

interface JinaSearchEntry {
  title?: unknown;
  url?: unknown;
  content?: unknown;
  description?: unknown;
  snippet?: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function getEntries(payload: unknown): JinaSearchEntry[] {
  if (Array.isArray(payload)) return payload as JinaSearchEntry[];
  const record = asRecord(payload);
  if (!record) return [];
  if (Array.isArray(record.data)) return record.data as JinaSearchEntry[];
  if (Array.isArray(record.results)) return record.results as JinaSearchEntry[];
  return [];
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function textValue(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, maxLength)
    : "";
}

const SEARCH_RATE_WINDOW_MS = 60_000;
const SEARCH_RATE_LIMIT = 10;
const searchRequestsByIp = new Map<
  string,
  { startedAt: number; count: number }
>();

function enforceSearchRateLimit(ip: string): void {
  const now = Date.now();
  if (searchRequestsByIp.size > 2_000) {
    for (const [key, value] of searchRequestsByIp) {
      if (now - value.startedAt >= SEARCH_RATE_WINDOW_MS) {
        searchRequestsByIp.delete(key);
      }
    }
  }
  const current = searchRequestsByIp.get(ip);
  if (!current || now - current.startedAt >= SEARCH_RATE_WINDOW_MS) {
    searchRequestsByIp.set(ip, { startedAt: now, count: 1 });
    return;
  }
  if (current.count >= SEARCH_RATE_LIMIT) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message:
        "Hai raggiunto il limite temporaneo di ricerche. Riprova tra un minuto.",
    });
  }
  current.count += 1;
}

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return {
        success: true,
      } as const;
    }),
  }),

  webSearch: router({
    usage: protectedProcedure.query(async ({ ctx }) => {
      try {
        return await getJinaDailyUsage(ctx.user.id);
      } catch {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "La quota di ricerca non è al momento disponibile.",
        });
      }
    }),
    search: protectedProcedure
      .input(z.object({ question: z.string().min(1).max(1000) }))
      .mutation(async ({ input, ctx }) => {
        enforceSearchRateLimit(
          ctx.req.ip || ctx.req.socket.remoteAddress || "unknown",
        );
        const apiKey = process.env.JINA_API_KEY?.trim();
        if (!apiKey) {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "La ricerca web non è configurata sul server.",
          });
        }

        let quota;
        try {
          quota = await consumeJinaSearch(ctx.user.id);
        } catch {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "La quota di ricerca non è al momento disponibile.",
          });
        }
        if (!quota.allowed) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message:
              "Hai esaurito le 20 ricerche web di oggi. La quota si rinnova a mezzanotte, ora italiana.",
          });
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 25_000);
        let response: Response;
        let payload: unknown;
        try {
          response = await fetch(
            `https://s.jina.ai/?q=${encodeURIComponent(input.question)}`,
            {
              headers: {
                Authorization: `Bearer ${apiKey}`,
                Accept: "application/json",
                "X-Token-Budget": "1200",
              },
              signal: controller.signal,
            },
          );
          if (response.ok) {
            try {
              payload = await response.json();
            } catch {
              throw new TRPCError({
                code: "BAD_GATEWAY",
                message:
                  "Il servizio di ricerca ha restituito una risposta non valida.",
              });
            }
          }
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message:
              "Il server non riesce a raggiungere il servizio di ricerca Jina. Riprova più tardi.",
          });
        } finally {
          clearTimeout(timeout);
        }

        if (response.status === 401 || response.status === 403) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message:
              "Il servizio di ricerca web non ha autorizzato la richiesta.",
          });
        }
        if (response.status === 429) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message:
              "La ricerca web è temporaneamente limitata. Riprova tra poco.",
          });
        }
        if (!response.ok) {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message:
              "Il servizio di ricerca web ha restituito un errore. Riprova più tardi.",
          });
        }

        const results = getEntries(payload)
          .map((entry) => {
            const url = safeUrl(entry.url);
            const title = textValue(entry.title, 160) || "Risultato web";
            const content =
              textValue(entry.content, 1200) ||
              textValue(entry.description, 1200) ||
              textValue(entry.snippet, 1200);
            return url && content ? { title, url, content } : null;
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
          .slice(0, 5);

        if (!results.length) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message:
              "La ricerca non ha trovato pagine utilizzabili. Prova con un’altra domanda.",
          });
        }

        return { query: input.question, results, usage: quota };
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
