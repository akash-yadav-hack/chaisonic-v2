<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Corsair Integration Guidelines

When writing code that uses Corsair:,

1. Run `bunx @corsair-dev/cli list` to discover available operations.
   - Example (all): `bunx @corsair-dev/cli list`
   - Example (by plugin): `bunx @corsair-dev/cli list --plugin=gmail`
   - Example (by type): `bunx @corsair-dev/cli list --type=db`

2. Run `bunx @corsair-dev/cli schema <path>` before calling any operation to inspect its exact request/response shape.
   - Example: `bunx @corsair-dev/cli schema gmail.api.threads.list`

⚠️ **CRITICAL RULES**:
- Never infer endpoint names, paths, or argument shapes from source files.
- Always use the CLI discovery commands as the source of truth.
