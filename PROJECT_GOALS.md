# Chaisonic — AI-Native Superhuman Clone (Powered by Corsair)

Here is the ultimate final summary, strategic roadmap, and feature breakdown for the hackathon project.

---

## 🎯 The Vision: What We Are Building

We are building an **AI-Native Superhuman Clone** for email and calendar management. Instead of wrestling with Google’s messy, click-heavy user interfaces, we are creating a hyper-focused dashboard where users can manage their days using rapid keyboard shortcuts and an integrated AI agent.

By leveraging **Corsair** as our backend infrastructure layer, we bypass the agonizing process of building Google OAuth, refreshing access tokens, and coding complex API endpoints from scratch. Corsair handles all the plumbing so we can focus entirely on making a beautifully fast user experience.

---

## 🏗️ System Architecture & Workflow

### The Old Way vs. The Corsair Way
* **The Problem:** Traditional integration setups overcomplicate things. If you pass an AI agent 60+ generic tools at once, the LLM suffers from **"Context Poisoning"**—it gets confused by the sheer volume of options, hallucinates, and burns tokens trying to decide which action to take.
* **The Fix:** Our backend server will combine **Corsair + Claude** (or OpenAI) to selectively isolate *only* the specific tools needed for Gmail and Calendar. This keeps the AI hyper-focused, fast, and secure.

### Frontend Screen Specification
* **Auth Module:** A simple setup view containing two dedicated onboarding buttons: **[Connect GMAIL]** and **[Connect Calendar]**.
* **The Command Bar:** A clean interface designed to receive instructions like *"Tell me my todays emails"* or cross-app requests like *"Schedule a meet with hitesh@chaicode.com at 5PM and email him."*
* **The Adapters:** Behind the scenes, we use Corsair's built-in adapters (like `@corsair-dev/mcp`) to map our LLM directly to predefined Gmail and Calendar schemas without writing manual functions.

---

## 🚀 Step-by-Step Hackathon Roadmap

We will tackle development in these **four phases**:

### Phase 1: Core Plumbing & UI (The MVP)
- **Backend:** Set up a Node/TypeScript server, initialize Corsair, and load the Gmail and Google Calendar plugins (`@corsair-dev/gmail`, `@corsair-dev/googlecalendar`).
- **Frontend Auth:** Implement the onboarding screen with Google account authentication flows handled by Corsair's connection flows.
- **Data Fetching:** Build a minimal, beautiful UI list that pulls the user’s inbox data and current calendar schedule directly through Corsair's endpoints.

### Phase 2: Superhuman Speed (Keyboard Engine)
- **What to do:** True power users reject the mouse. Build keystroke listeners into the frontend using a library like `Mousetrap`.
- **Focus Shortcuts:**
  - `C` $\rightarrow$ Instantly pops open a clean modal to draft a new email.
  - `E` $\rightarrow$ Archive/Done for the selected thread.
  - `J` and `K` $\rightarrow$ Navigate up and down the inbox list seamlessly.

### Phase 3: The High-Value Wins (AI Agent & MCP)
- **What to do:** Connect an LLM (like Claude or GPT) to the **Corsair Model Context Protocol (MCP) adapter**.
- **How it works:** When a user types *"Send an invite to dev@corsair.dev for 9am next Thursday and email him,"* the app hands the prompt to the LLM. Because we are using the Corsair MCP, the AI instantly recognizes how to map that request into the exact tool calls to create the calendar block and fire off the Gmail draft simultaneously.

### Phase 4: The Edge (Webhooks & Smart Filters)
- **Realtime Webhooks:** Configure a single webhook endpoint using Corsair to stop polling Google's APIs. Every time a new email hits the account, Corsair will ping our server immediately so the UI updates in real time.
- **Cheap LLM Triage:** The second a webhook drops a new email payload onto the server, pass the text to a lightweight, inexpensive model (like `gpt-4o-mini`). Instruct the model to return a single evaluation string (e.g., `Urgent`, `Follow-up`, `Newsletter`) and use that to automatically group emails into separate, clean inbox categories.
- **Visual Advanced Search:** Create a smart search engine using Corsair's search API. Instead of forcing users to remember syntax like `has:attachment newer_than:2d`, provide clean visual toggles that generate those search filters dynamically.

---

## 🏆 Key Takeaways for Winning

1. **Don't build what Corsair already built:** Don't waste time on encryption, security tokens, or direct Google API integrations. Focus heavily on a clean, responsive frontend and a smart agent context loop.
2. **Highlight the "Cross-App" capability:** In the final presentation demo, make sure the standout moment shows the AI executing *both* an email and a calendar invite from a single sentence command. This is the exact "wow factor" judges are looking for.
