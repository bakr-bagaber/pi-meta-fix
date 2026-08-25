# pi-meta-fix

Pi extension fix for **Muse Spark** compaction failure on `api.meta.ai`.

## Problem
Muse Spark (`api.meta.ai/v1`) only supports `tool_choice: "auto"`. Pi's compaction (summarization) and some tool flows send `tool_choice: "none"`, `"required"` or named function choices, causing:

```
Compaction failed: Summarization failed: 400: only "auto" is supported for tool_choice
```

Previous file-patch of `pi-ai/dist` doesn't work for the Windows compiled `bun` binary (`pi-ai` baked in).

## Fix
This extension patches `globalThis.fetch` at startup inside the binary's runtime. Any request to `api.meta.ai` with illegal `tool_choice` is sanitized (deleted if != `auto`) before forwarding. Works for both providers:
- `meta/muse-spark-1.2-contributor` (`openai-completions`)
- `meta-ai/muse-spark-1.1` (`openai-responses` via `pi-meta-ai`)

Compaction stays on Muse Spark - no model switch needed.

## Install
```bash
pi install pi-meta-fix
# or
npm install -g pi-meta-fix
# then add to ~/.pi/agent/settings.json packages:
# { "source": "npm:pi-meta-fix" }
```

Or manual:
```json
{
  "packages": [
    "npm:pi-meta-fix"
  ]
}
```

Restart pi after install.

## Config
No config. Works out of the box. For 1M context window recommended:

```json
{
  "models": {
    "providers": {
      "meta": {
        "models": [{
          "id": "muse-spark-1.2-contributor",
          "contextWindow": 1048576,
          "maxTokens": 64000
        }]
      }
    }
  },
  "compaction": {
    "enabled": true,
    "reserveTokens": 65536,
    "keepRecentTokens": 80000
  }
}
```

## License
MIT
