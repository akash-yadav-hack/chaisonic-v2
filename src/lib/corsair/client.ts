import { corsair } from "@/server/corsair";
import { getAuthenticatedUserOrThrow } from "@/lib/auth";

/**
 * Get a tenant-specific Corsair client based on the authenticated user
 * This ensures all Corsair operations are scoped to the current user's tenant
 */
export async function getTenantCorsairClient() {
  const user = await getAuthenticatedUserOrThrow();
  return corsair.withTenant(user.id);
}

/**
 * Export the main Corsair client instance
 * Use getTenantCorsairClient() for tenant-scoped operations
 */
export { corsair };

/**
 * Corsair client factory that creates a pre-configured client for server actions
 */
export const corsairClient = {
  /**
   * Gets a tenant-specific client with the user's tenant context
   */
  get: getTenantCorsairClient,

  /**
   * Gmail API operations
   */
  gmail: {
    api: {
      messages: {
        list: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.list(params);
        },
        get: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.get(params);
        },
        send: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.send(params);
        },
        delete: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.delete(params);
        },
        trash: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.trash(params);
        },
        untrash: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.untrash(params);
        },
        modify: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.modify(params);
        },
        batchModify: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.messages.batchModify(params);
        },
      },
      drafts: {
        create: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.create(params);
        },
        get: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.get(params);
        },
        list: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.list(params);
        },
        delete: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.delete(params);
        },
        send: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.send(params);
        },
        update: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.drafts.update(params);
        },
      },
      threads: {
        list: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.list(params);
        },
        get: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.get(params);
        },
        delete: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.delete(params);
        },
        modify: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.modify(params);
        },
        trash: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.trash(params);
        },
        untrash: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.threads.untrash(params);
        },
      },
      labels: {
        list: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.labels.list(params);
        },
        get: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.labels.get(params);
        },
        create: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.labels.create(params);
        },
        update: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.labels.update(params);
        },
        delete: async (params: any) => {
          const client = await getTenantCorsairClient();
          return client.gmail.api.labels.delete(params);
        },
      },
    },
  },
};
