import "dotenv/config";
import { createBaseMcpServer, createMcpRouter } from "@corsair-dev/mcp";
import { processWebhook } from "corsair";
import express from "express";
import { corsair } from "./corsair";

console.log("MCP_PORT:", process.env.MCP_PORT);
console.log("CORSAIR_KEK in MCP:", process.env.CORSAIR_KEK);
console.log("DATABASE_URL in MCP:", process.env.DATABASE_URL?.substring(0, 30));

const app = express();
app.use(express.json());

// Consolidated Webhooks Router Endpoint for all incoming events
app.post("/webhooks", async (req, res) => {
  try {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const tenantId = url.searchParams.get("tenantId");

    const result = await processWebhook(
      corsair,
      Object.fromEntries(
        Object.entries(req.headers).map(([k, v]) => [k, String(v)]),
      ),
      req.body,
      { tenantId: tenantId || undefined },
    );

    return res.status(200).json(result.response);
  } catch (error) {
    console.error("Critical webhook endpoint breakdown:", error);
    return res.status(500).json({ error: "Webhook sequence failed" });
  }
});

// Mount the Corsair MCP Router under /mcp
app.use(
  "/mcp",
  createMcpRouter(() => createBaseMcpServer({ corsair })),
);

const PORT = process.env.MCP_PORT || 3001;
app.listen(PORT, () => {
  console.log(
    `Corsair MCP Server and Webhook Hub is running at http://localhost:${PORT}`,
  );
});
