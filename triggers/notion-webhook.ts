import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[notion-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[notion-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

// Notion sends an initial unsigned delivery containing `verification_token` when you create
// a webhook subscription. Copy this token into Notion's verification dialog and store it in
// NOTION_WEBHOOK_SECRET so subsequent deliveries are HMAC-SHA256 verified.
if (typeof payload.verification_token === "string" && !payload.type) {
  console.log(
    `[notion-webhook] received verification_token — paste this into Notion's webhook UI and store it via \`adi-mono secrets set ${trigger.extra("webhook_secret_env", "NOTION_WEBHOOK_SECRET")!}\`: ${payload.verification_token}`,
  );
  process.exit(0);
}

const secretVar = trigger.extra("webhook_secret_env", "NOTION_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const signature = headers["x-notion-signature"];

if (webhookSecret) {
  if (!signature?.trim()) {
    console.error("[notion-webhook] missing X-Notion-Signature header");
    process.exit(1);
  }
  if (
    !trigger.verifyHmac({
      secret: webhookSecret,
      signature,
      payload: rawBytes,
      algorithm: "sha256",
      prefix: "sha256=",
    })
  ) {
    console.error("[notion-webhook] invalid X-Notion-Signature");
    process.exit(1);
  }
} else {
  console.warn(
    `[notion-webhook] ${secretVar} is not set — skipping X-Notion-Signature verification`,
  );
}

const rawType = typeof payload.type === "string" ? payload.type.toLowerCase() : "event";
const eventType = rawType.replace(/[^a-z0-9._-]+/g, "_") || "event";
const entity = payload.entity ?? {};
const entityType: string = entity.type ?? "";
const entityId: string = entity.id ?? "";
const workspaceName: string = payload.workspace_name ?? "";
const workspaceId: string = payload.workspace_id ?? "";
const authors = Array.isArray(payload.authors)
  ? payload.authors.map((a: any) => a?.id).filter(Boolean)
  : [];

console.log(
  `[notion-webhook] ${eventType}${entityType && entityId ? ` ${entityType}:${entityId}` : ""}${workspaceName ? ` (${workspaceName})` : ""}`,
);

const summary = {
  id: payload.id ?? "",
  type: eventType,
  ...(entityType ? { entity_type: entityType } : {}),
  ...(entityId ? { entity_id: entityId } : {}),
  ...(workspaceId ? { workspace_id: workspaceId } : {}),
  ...(workspaceName ? { workspace_name: workspaceName } : {}),
  ...(authors.length ? { authors } : {}),
  ...(payload.timestamp ? { timestamp: payload.timestamp } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `notion.${eventType}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[notion-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "page.created,comment.created")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

const category = eventType.split(".")[0];
if (agent && (!allowedEvents || allowedEvents.has(eventType) || allowedEvents.has(category))) {
  const lines = [
    `Notion event: ${eventType}`,
    entityType && entityId ? `Entity: ${entityType} (${entityId})` : "",
    workspaceName ? `Workspace: ${workspaceName}` : "",
    payload.timestamp ? `Timestamp: ${payload.timestamp}` : "",
    "",
    "Use the notion MCP server to fetch the referenced page, database, or comment content and summarize the change or recommended follow-up.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[notion-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
