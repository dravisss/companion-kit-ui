# Adapter setup

From the repository root, install the workspace and example dependencies, then run the offline tests.

```sh
pnpm install --frozen-lockfile || exit 1
for recipe in ai-sdk mastra copilotkit livekit
do
  npm --prefix "recipes/$recipe" ci --ignore-scripts --no-audit --no-fund || exit 1
done
pnpm test:recipes
```

For LiveKit, generate a short-lived token on your server and scope it to the room. Never put the API secret in the browser. The offline tests do not need a real microphone or a room. See [the adapter guide](recipes/adapters.md).
