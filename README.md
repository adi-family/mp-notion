# Notion

Connect ADI agents and assistants to [Notion](https://developers.notion.com/docs/mcp) through Notion's official remote Model Context Protocol (MCP) server, and react automatically to Notion workspace webhooks. Search across your workspace, read and draft pages, query databases, and keep docs up to date.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `notion` | Notion's official Streamable HTTP MCP server (`https://mcp.notion.com/mcp`) |
| trigger | `notion-webhook` | Webhook trigger (`POST /api/hooks/notion-webhook`) that verifies `X-Notion-Signature` (HMAC-SHA256), emits `notion.<type>` ADI events, and optionally launches an agent |

## What it does

- **Workspace search** — Find relevant pages, specs, and notes across your Notion workspace.
- **Pages & wikis** — Read, summarize, create, and update structured Notion documents.
- **Databases** — Query records, add entries, and update database properties.
- **Webhook automation** — Receive Notion webhooks (`page.created`, `page.content_updated`, `comment.created`, `database.*`), verify `X-Notion-Signature` (HMAC-SHA256), emit `notion.<type>` platform events, and optionally launch an ADI agent.

## Install it

```sh
adi-mono marketplace install adi/notion
```

This registers:

1. The `notion` MCP server definition (`https://mcp.notion.com/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `notion-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp notion
```

Verify both elements:

```sh
adi-mono mcp show notion
adi-mono triggers show notion-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save notion-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a webhook subscription in Notion** — In your Notion integration settings (**Webhooks → + Create a subscription**), paste your relay URL and select the event types you want. Notion sends a one-time `verification_token` payload, which `notion-webhook` prints to its trigger run log.

3. **Verify & store the token** — Paste that `verification_token` into Notion to activate the subscription, then store the same token in ADI so `notion-webhook` verifies `X-Notion-Signature`:

```sh
adi-mono secrets set NOTION_WEBHOOK_SECRET "<your-notion-verification-token>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `NOTION_WEBHOOK_SECRET` | Name of the ADI secret holding your Notion webhook `verification_token`. |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `page.created,comment.created` | Comma-separated event types or prefixes (`page`, `comment`, `database`) that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `notion.<type>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.notion.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Notion account and select the workspace to connect.

## Verify

Once connected and authenticated, try asking your agent:

> "Search my Notion workspace for recent meeting notes."

## Links

- Official MCP documentation: https://developers.notion.com/docs/mcp
- Notion Webhooks documentation: https://developers.notion.com/reference/webhooks
