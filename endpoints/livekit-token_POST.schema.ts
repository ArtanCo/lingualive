import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  room: z.string().min(3).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  identity: z.string().min(3).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  displayName: z.string().min(1).max(80),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { token: string; url: string; room: string; identity: string };
export const postLivekitToken = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const response = await fetch("/_api/livekit-token", {
    method: "POST",
    body: superjson.stringify(validated),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    const err = superjson.parse<{error:string}>(await response.text());
    throw new Error(err.error);
  }
  return superjson.parse<OutputType>(await response.text());
};