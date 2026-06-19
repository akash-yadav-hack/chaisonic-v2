import { db } from "../db";
import { corsairAccounts, corsairIntegrations } from "../db/schema";

async function main() {
  const accounts = await db.select().from(corsairAccounts);
  console.log("Accounts:", accounts);
  const integrations = await db.select().from(corsairIntegrations);
  console.log("Integrations:", integrations);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
