// Where to add the MCP server, for the "Change provider" picker on the home page: the line to copy and one
// sentence saying where it goes.
export type Provider = { id: string; name: string; say: string; text: (url: string) => string };

export const PROVIDERS: Provider[] = [
  { id: "claude-code", name: "Claude Code", say: "Add CreatorStats to Claude Code. Then just ask.", text: u => `claude mcp add --transport http creatorstats ${u}` },
  { id: "claude", name: "Claude app", say: "In Claude, open Settings, then Connectors, and add a custom connector with this address.", text: u => u },
  { id: "chatgpt", name: "ChatGPT", say: "In ChatGPT, turn on developer mode in Settings, then add a connector with this address.", text: u => u },
  { id: "codex", name: "Codex", say: "Add CreatorStats to Codex. Then just ask.", text: u => `codex mcp add creatorstats --url ${u}` },
  { id: "gemini", name: "Gemini CLI", say: "Add CreatorStats to Gemini CLI. Then just ask.", text: u => `gemini mcp add --transport http creatorstats ${u}` },
  { id: "vscode", name: "VS Code", say: "Add CreatorStats to VS Code. Then just ask in Copilot chat.", text: u => `code --add-mcp '{"name":"creatorstats","type":"http","url":"${u}"}'` },
  { id: "cursor", name: "Cursor", say: "Paste this into ~/.cursor/mcp.json. Then just ask.", text: u => `{"mcpServers":{"creatorstats":{"url":"${u}"}}}` },
];
