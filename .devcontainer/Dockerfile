FROM node:22-bookworm

# Tools the toolchain and the agent need.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

# Claude Code CLI. Confirm the package/command for your installed version if this drifts.
RUN npm install -g @anthropic-ai/claude-code

# Non-root for safety; the agent runs as this user inside the container.
USER node
