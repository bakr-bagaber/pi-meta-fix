/**
 * meta compaction fix - Muse Spark only supports tool_choice "auto"
 * Previous file-patch of pi-ai dist did NOT work because Windows pi runs
 * as compiled bun binary (pi-ai baked in). This extension runs inside
 * the binary at startup and patches fetch to strip illegal tool_choice
 * before it hits https://api.meta.ai/v1
 * Works for both providers: meta (custom openai-completions) and meta-ai (pi-meta-ai openai-responses)
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function(pi: ExtensionAPI) {
  const origFetch = globalThis.fetch as typeof fetch;
  if (!origFetch) return;

  const shouldPatch = (url: string) => url.includes("api.meta.ai");

  const stripToolChoice = (bodyStr: string): string => {
    try {
      const body = JSON.parse(bodyStr);
      let changed = false;
      // openai-completions / openai-responses use tool_choice
      if (body.tool_choice !== undefined) {
        // only "auto" is allowed by meta - delete none/required/object
        if (body.tool_choice !== "auto") {
          delete body.tool_choice;
          changed = true;
        }
      }
      // some code paths use camelCase toolChoice (defensive)
      if (body.toolChoice !== undefined && body.toolChoice !== "auto") {
        delete body.toolChoice;
        changed = true;
      }
      // tool_choice can be object like {type:"function", function:{name:"..."} } - also illegal for meta
      return changed ? JSON.stringify(body) : bodyStr;
    } catch { return bodyStr; }
  };

  const patchedFetch: typeof fetch = async (input: any, init?: any) => {
    try {
      const url = typeof input === "string" ? input : input?.url ? String(input.url) : String(input);
      if (shouldPatch(url) && init?.body && typeof init.body === "string") {
        const newBody = stripToolChoice(init.body);
        if (newBody !== init.body) {
          init = { ...init, body: newBody };
        }
      } else if (shouldPatch(url) && input instanceof Request && (input as any).body) {
        // Request object case (rare)
      }
    } catch {}
    return (origFetch as any)(input, init);
  };

  // patch both globals - pi-ai may use either
  (globalThis as any).fetch = patchedFetch;
  (global as any).fetch = patchedFetch;
  
  // also try to patch pi's internal fetch if exposed via pi context later
  // no-op if not available now - the global patch catches 99% of calls
  try { (pi as any)._patchedMetaFix = true; } catch {}
}
