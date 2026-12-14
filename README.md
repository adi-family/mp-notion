# Notion MCP

Connect ADI agents and assistants to [Notion](https://developers.notion.com/docs/mcp) through Notion's official remote Model Context Protocol (MCP) server. Search across your workspace, read and draft pages, query databases, and keep docs up to date.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `notion` | Notion's official Streamable HTTP MCP server (`https://mcp.notion.com/mcp`) |

## What it does

- **Workspace search** — Find relevant pages, specs, and notes across your Notion workspace.
- **Pages & wikis** — Read, summarize, create, and update structured Notion documents.
- **Databases** — Query records, add entries, and update database properties.

## Install it

```sh
adi-mono marketplace install adi/notion
```

This registers the `notion` MCP server definition (`https://mcp.notion.com/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp notion
```

Verify the server definition:

```sh
adi-mono mcp show notion
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.notion.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Notion account and select the workspace to connect.

## Verify

Once connected and authenticated, try asking your agent:

> "Search my Notion workspace for recent meeting notes."

## Links

- Official MCP documentation: https://developers.notion.com/docs/mcp
