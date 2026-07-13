# Agent Cost Lab PRD

Date: 2026-07-10

## Summary

Agent Cost Lab should become a local-first cost, context, and readiness lab for AI coding-agent work. The product should explain where agent spend and review burden come from, tie that spend to concrete delivery outcomes, and generate an AI Change Contract that helps humans decide whether agent-authored work is ready to merge.

The recommended direction is not "another coding agent" and not a generic LLM observability dashboard. The wedge is cost per production-ready change: tokens, context bloat, tool/MCP overhead, retries, compaction waste, review cycles, CI evidence, and governance decisions in one local evidence trail.

## Research

### Research Method And Coverage

This research pass combined direct browser/search work, local GitHub queries, official product docs, Product Hunt pages, X search through the user's open Chrome tab, and parallel subagent research. The goal was to understand the latest public work around AI coding-agent cost control, context bloat, PR readiness, governance, and production evidence.

Subagent coverage:

| Slice | Result |
| --- | --- |
| GitHub and open source | Signed off at >= 95% confidence on high-signal public repositories and issues. |
| Product Hunt | Signed off at >= 95% confidence on AI coding cost, MCP, observability, governance, and PR-gate launches. |
| X and social | Signed off at >= 95% confidence for public X/social narrative, with exact engagement limited by X access. |
| Enterprise and commercial products | Signed off at >= 95% confidence on pricing, implementation patterns, and MCP gateway competitors. |
| Reddit, HN, and public community | Replacement researcher signed off at 96% confidence on public/indexed community sources. |

Confidence here means coverage confidence for the public-source search slice as of July 10, 2026. It does not mean pricing, rankings, engagement counts, or product claims are permanently true.

Known limitations:

- Exact X engagement counts were often unavailable without authenticated X/API access. Public oEmbed and search snippets recovered dates, authors, and text for many posts.
- Reddit public HTML often hid upvote/comment counts. Counts are included only where visible from public indexed sources.
- Private Slack, Discord, and closed communities were excluded.
- Some Product Hunt pages expose launch rank/followers but not all vote/review details.
- A third-party reference to `governance.everylayer.io` was not independently verified and should not be treated as confirmed prior art.
- Market, pricing, traction, and social-count claims are time-sensitive. Treat them as directional evidence from the July 10, 2026 research pass and refresh them before fundraising, pricing, or competitive-positioning decisions.

### Core Market Pattern

Public evidence points to a fast-forming category around governing AI-generated software delivery. The market is splitting into four overlapping layers:

1. Coding agents: Claude Code, Codex, Cursor, OpenCode, Cline, Goose, Aider, Gemini CLI, SWE-agent, OpenHands.
2. Cost and observability: Langfuse, Arize Phoenix/AX, Helicone, Portkey, Braintrust, AgentOps, ccusage, codeburn, Claude usage monitors.
3. Review and readiness: CodeRabbit, Qodo, Greptile, Graphite, GitHub Copilot code review, Cloudflare's internal AI review system, Factory Agent Readiness, Stage.
4. Governance and MCP control planes: Docker MCP Gateway, Cloudflare MCP portals, Kong MCP Gateway, TrueFoundry, IBM ContextForge, Stacklok ToolHive, Lasso, Lunar MCPX, Enkrypt, Agentic Community MCP Gateway, Microsoft agent-governance-toolkit.

The gap is that these layers rarely join cost, context, and production evidence into one local, developer-friendly artifact. Teams can see tokens in one tool, PR comments in another, CI in another, MCP policy elsewhere, and vendor usage meters elsewhere. Agent Cost Lab can own the connective tissue: "What did this agent work cost, why did it cost that, what evidence did it produce, and is the change ready?"

### Community Evidence

Public community sources consistently describe the same pains: hidden token drain, context bloat, unpredictable usage limits, AI PR review overload, and lack of production governance.

| Source | Evidence | Product Implication |
| --- | --- | --- |
| [HN: Show HN: Claude Code Usage Monitor](https://news.ycombinator.com/item?id=44317012) | 245 points and 135 comments. Users built local trackers because Claude Code limits were hard to predict; examples included very large token burn and API-equivalent cost estimates. | Local usage ledger, burn-rate forecasting, plan presets, and session/worktree dashboards. |
| [HN: Anthropic tightens usage limits for Claude Code without telling users](https://news.ycombinator.com/item?id=44598254) | 407 points and 257 comments. Sudden limit changes created dependency risk and work interruptions. | Historical effective-cap tracking and "vendor limit changed" anomaly reports. |
| [Reddit: Claude Max just slashed my limits by about 10x](https://www.reddit.com/r/ClaudeCode/comments/1si6gll/claude_max_just_slashed_my_limits_by_10x_and_i/?utm_source=openai) | Public indexed result describes effective caps dropping from roughly 135M to 22M tokens, with older estimates around 240M+. | Baseline each user's effective allowance and separate workload changes from vendor-meter changes. |
| [Reddit: Users hitting usage limits way faster than expected](https://www.reddit.com/r/ClaudeCode/comments/1sbggsf/users_hitting_usage_limits_way_faster_than/?utm_source=openai) | Users suspect compaction, retries, or background loops are draining quota. | Detect repeated compactions, retry loops, idle overhead, and tool loops as separate waste categories. |
| [Cursor Forum: Understanding LLM Token Usage](https://forum.cursor.com/t/understanding-llm-token-usage/120673) | Users ask how input, output, cache read/write, MCPs, rules, long chats, tool calls, and model switching affect cost. | Normalize cost by token class, cache status, context source, model, and tool-call waterfall. |
| [Cursor Forum: Why is a simple edit eating 100,000+ tokens?](https://forum.cursor.com/t/why-is-a-simple-edit-eating-100-000-tokens-let-s-talk-about-this/120025/89) | Related thread showed 107 replies and 11,189 views. The pain is that small edits can become large agent runs. | "Why expensive?" breakdown by step count, replayed context, MCP payloads, and tool output. |
| [Cursor Forum: Cursor Auto Mode excessive token usage](https://forum.cursor.com/t/cursor-auto-mode-excessive-token-usage/123899/29) | Related thread reported one request dropping from about 360k to 33k tokens after context/rule removal. | Context diff profiler before a run: rules, attached files, model choice, and MCPs. |
| [OpenCode issue #253](https://github.com/opencode-ai/opencode/issues/253) | Small project reported a jump from about 20k to 150k tokens in one run. | Preflight anomaly warnings when context expansion exceeds task size. |
| [OpenCode README](https://github.com/opencode-ai/opencode) | Auto-compact at 95% of context window treats context exhaustion as first-class UX. | Measure compaction quality and waste, not just context fullness. |
| [OpenAI Codex issue #23068](https://github.com/openai/codex/issues/23068) | User reported simple prompts draining 8% to 12% of allowance each even with optional features disabled. | Expected-vs-actual drain regression detector by task, model, app version, and enabled features. |
| [OpenAI Codex issue #28823](https://github.com/openai/codex/issues/28823) | Local telemetry and vendor meter appeared inconsistent; historical windows behaved differently. | Independent local audit and vendor-meter reconciliation. |
| [OpenAI Codex issue #23192](https://github.com/openai/codex/issues/23192) | Usage limits desynced between web analytics and macOS app. | One local source-of-truth usage report with evidence snapshots. |
| [OpenAI Codex issue #19585](https://github.com/openai/codex/issues/19585) | Pro user reported weekly allowance depleted in about two days, with failed/slow compaction forcing restarts. | Track cost per completed task and cost lost to compaction/restarts. |
| [OpenAI Codex issue #27242](https://github.com/openai/codex/issues/27242) | User reported the same paid plan felt less useful after model/app changes. | Task-efficiency trendline: tokens per accepted change, test pass, PR, or milestone. |
| [MCP issue #2808](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/2808) | Tool schemas impose a first-turn tax before user work starts; public measurement shows heavy tools around 1,000 tokens each. | MCP schema budget auditor, ranked by server/tool and suggested lazy loading/minification. |
| [MCP issue #1308](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1308) | Large tool lists can fill a major share of a context window. | Show active tool inventory context tax and warn when tools crowd out repo/task context. |
| [MCP proposal #1576](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1576) | Too many tools increase token use and reduce selection accuracy. | Treat tool count and schema length as both cost risk and reliability risk. |
| [HN: Show HN: Stage](https://news.ycombinator.com/item?id=47796818) | 130 points and 111 comments. AI increases PR volume and reviewers want narrative context, test proof, and development trace. | Generate PR readiness packets with intent, risk areas, tests, trace, and review checklist. |
| [Reddit: The real bottleneck in AI coding is not writing code anymore](https://www.reddit.com/r/opensource/comments/1ld7g5m/the_real_bottleneck_in_ai_coding_isnt_writing/) | Maintainers face queue pressure and skepticism toward AI-generated PRs. | Queue triage, PR size/risk scoring, and reviewer-load forecast. |
| [Reddit: Reviewing 2000 line AI Slop Pull Request](https://www.reddit.com/r/ExperiencedDevs/comments/1osyyci/reviewing_2000_line_ai_slop_pull_request/) | Reviewers describe repeated mistakes and unreasonable review burden. | Hard PR gates for size, touched files, repeated feedback, required tests, and owner explanation. |
| [tldraw issue #7695](https://github.com/tldraw/tldraw/issues/7695) | Maintainers temporarily auto-closed external PRs due to weak context/follow-up in AI-generated submissions. | Model maintainer review cost and contributor trust signals, not just token cost. |
| [HN: tldraw pauses external contributions due to AI slop](https://news.ycombinator.com/item?id=46641042) | 192 points and 107 comments. Community recognized review/understanding as scarce work. | Position around throughput imbalance: AI makes PR creation cheap, review remains expensive. |
| [Node.js DCO debate blog](https://adventures.nodeland.dev/archive/who-is-responsible-for-ai-generated-code/) | A large Claude Code-assisted Node PR triggered responsibility, disclosure, and DCO debate. | Add AI-assistance disclosure, human-understanding sign-off, provenance checklist. |
| [Reddit r/node petition thread](https://www.reddit.com/r/node/comments/1rx8jsq/a_petition_to_disallow_acceptance_of_llm_assisted/) | Discussion centers on objective gates: size, scope, tests, and security. | Enforce measurable gates instead of only tagging AI-authored changes. |
| [HN: AI assistance when contributing to the Linux kernel](https://news.ycombinator.com/item?id=47721953) | 527 points and 436 comments. Norms are emerging around human responsibility and licensing. | Policy templates for disclosure, sign-off, license/provenance checks, and reviewer evidence. |
| [HN: Vectimus](https://news.ycombinator.com/item?id=47525283) | Local Cedar policy enforcement for coding agents; product claims many policies and signed receipts. | Local policy engine, approval gates, and signed tool-call receipts. |
| [HN: Reg.Run](https://news.ycombinator.com/item?id=46838022) | Authorization layer for agents with allow/deny and human approvals. | Approval workflows for safe, denied, and ambiguous actions. |
| [Microsoft agent-governance-toolkit](https://github.com/microsoft/agent-governance-toolkit) | Public open-source toolkit with thousands of stars, indicating agent governance is becoming packaged infrastructure. | Cost Lab can credibly include governance and audit modules alongside cost measurement. |

### X And Social Evidence

The X slice showed that practitioners are framing the same pain points as production-readiness and harness-engineering problems, not just token-accounting problems.

| Source | Evidence | Product Implication |
| --- | --- | --- |
| [Dominic Elm on AI PR wait time](https://x.com/elmd_/status/2033454836822286393) | Public post dated 2026-03-16 claimed agentic PRs wait longer for review. | Track review latency and reviewer burden for agent-authored work. |
| [Dominic Elm on context-file cost](https://x.com/elmd_/status/2025976479276806294) | Public post dated 2026-02-23 linked context files to higher agent cost. | Context files need measured ROI, not blind inclusion. |
| [Pedro Pinera on a 13k-line AI PR](https://x.com/pepicrft/status/2013521135757832423) | Public post dated 2026-01-20 about an OCaml project rejecting a large AI-generated PR. | Size/scope gates and human-understanding proof are adoption blockers. |
| [Martin Fowler sharing context engineering](https://x.com/martinfowler/status/2019436508399403385) | Public post dated 2026-02-05 amplified context engineering for coding agents. | The product vocabulary should align with context engineering, not prompt hacks. |
| [Dexter Horthy on harness engineering](https://x.com/dexhorthy/status/1985699548153467120) | Public post dated 2025-11-04 frames commands, hooks, skills, subagents, and MCPs as harness engineering. | Cost Lab can be the measurement and contract layer for the harness. |
| [Vercel on dynamic MCP risks](https://x.com/vercel/status/1968416108018548766) and [Malte Ubl on boundaries](https://x.com/cramforce/status/1968418813193650438) | Public posts dated 2025-09-17 around dynamic tools and prompt-injection risk. | MCP inventory should include cost, permissions, and risk. |
| [Factory on Agent Readiness](https://x.com/FactoryAI/status/2014036230850355632) | Public post dated 2026-01-21; Factory also published readiness docs. | Readiness levels are a strong category signal; Cost Lab can produce repo/team readiness reports. |
| [AI Builder Club on token waste](https://x.com/aibuilderclub_/status/2071944477954957745) | Public post dated 2026-06-30 around waste from tool outputs/logs/files. | Waste detectors should prioritize tool output and context replay. |
| [Checkmarx on MCP risks](https://x.com/Checkmarx/status/1993773730963558597), [JFrog on MCP risk](https://x.com/jfrog/status/2027026288087642309), and [OWASP MCP Tool Poisoning](https://owasp.org/www-community/attacks/MCP_Tool_Poisoning) | Security vendors and OWASP are treating MCP as a live risk surface. | Bill of Tools should combine token tax, permissions, and supply-chain/security posture. |
| [Polsia StageCheck](https://x.com/polsia/status/2069069981304987764) | Public post dated 2026-06-22 around production-readiness harnesses for PRs. | Change readiness artifacts are an active adjacent category. |

### GitHub And Open-Source Evidence

Open-source activity is very dense around coding agents and observability, but thinner around evidence-based merge readiness and cost-per-accepted-change.

| Project | Public Signal | Implementation Pattern | Relevance |
| --- | --- | --- | --- |
| [OpenCode](https://github.com/opencode-ai/opencode) | Very high GitHub traction, active 2026 releases. | Terminal coding agent with context compaction and tool orchestration. | A target log/source integration and a signal that local agent workflows are mainstream. |
| [OpenAI Codex](https://github.com/openai/codex) | Very high GitHub traction, active releases, many usage-limit issues. | Local terminal coding agent with sessions, model/tool use, and account usage surfaces. | Important target for token-blame and vendor-meter reconciliation. |
| [Cline](https://github.com/cline/cline) | High traction. | IDE coding agent with plan/act, file edits, shell, MCP, hooks, and worktree-like workflows. | Context/tool cost should include IDE agents, not only terminal agents. |
| [Block Goose](https://github.com/block/goose) | High traction. | Rust agent with MCP/ACP integrations. | Adds another MCP-heavy target for Bill of Tools. |
| [Aider](https://github.com/Aider-AI/aider) | High traction. | Git-oriented AI pair programmer. | Useful for cost-per-commit and diff quality comparisons. |
| [OpenHands](https://github.com/All-Hands-AI/OpenHands) | High traction. | Agent runtime that can operate across local, Docker, VM, or cloud contexts. | A mature source for agent task/run concepts. |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | High GitHub traction. | Command-line agent for Gemini-based workflows. | Should be a future import target if logs are accessible. |
| [SWE-agent](https://github.com/SWE-agent/SWE-agent) | High traction in benchmark/agent workflows. | Agent loops around software tasks and environments. | Useful reference for task outcome attribution. |
| [LiteLLM](https://github.com/BerriAI/litellm) | Very high traction. | Provider proxy with virtual keys, spend tracking, guardrails, load balancing, admin dashboard, MCP gateway. | Directly adjacent to model spend management; Cost Lab should integrate or export to it, not duplicate generic proxying first. |
| [ccusage](https://github.com/ryoppippi/ccusage) | High traction in Claude Code usage monitoring. | Local CLI for Claude/Codex/OpenCode/Goose/Gemini usage reports, cache support, JSON export. | Sets bar for raw usage accounting. Cost Lab must add context attribution, PR outcomes, and governance. |
| [codeburn](https://github.com/ContextLab/codeburn) | Thousands of stars. | Cost tracking across many AI coding tools by model/project/task. | Another evidence that cross-tool cost tracking is a real category. |
| [Langfuse](https://github.com/langfuse/langfuse) | Very high GitHub traction. | Open-source LLM observability, evals, prompts, traces, token/cost tracking. | Generic observability incumbent; integrate or export traces. |
| [Phoenix](https://github.com/Arize-ai/phoenix) | High traction. | AI observability/evaluation with spans/traces and cost tracking. | Generic observability incumbent. |
| [AgentOps](https://github.com/AgentOps-AI/agentops) | High traction. | Agent observability and analytics. | Adjacent but not coding-PR-specific. |
| [OpenLIT](https://github.com/openlit/openlit) | Meaningful traction. | OpenTelemetry-native LLM/agent observability. | Cost Lab can emit OTel-compatible evidence later. |
| [Repomix](https://github.com/yamadashy/repomix) | High traction. | Packs repositories into AI-friendly context with token counts, secret scanning, tree-sitter support. | Prior art for static context pack/token accounting. |
| [PR-Agent](https://github.com/qodo-ai/pr-agent) | Very high traction. | Open-source PR reviewer with adaptive token-aware patch fitting, dynamic context, ticket context, metadata, multiple models, compression, self-reflection. | Strong implementation reference for PR context fitting and review commands. |
| [Vercel OpenReview](https://github.com/vercel-labs/openreview) | Meaningful traction. | Self-hosted AI code review bot. | Evidence that self-hosted PR review is desired. |
| [Kodus AI](https://github.com/kodustech/kodus-ai) | Meaningful traction. | Model-agnostic review, custom rules, BYOK, zero LLM markup, dashboards, technical-debt/delivery metrics. | Direct adjacency: review plus cost and governance. |
| [sourcery-ai/sourcery](https://github.com/sourcery-ai/sourcery) | Active AI code review project. | Review assistant integrated with development workflows. | Competitor around review quality, less focused on cost provenance. |
| [HexmosTech/git-lrc](https://github.com/HexmosTech/git-lrc) | Meaningful traction. | Local review at commit time. | Supports pre-PR local readiness checks. |
| [Docker MCP Gateway](https://github.com/docker/mcp-gateway) | Active and growing. | Manages MCP server lifecycle, unified interface, auth, secrets, discovery, OAuth, catalog, monitoring/tracing, tool allowlists. | Bill of Tools should interoperate with MCP gateways. |
| [Agentic Community MCP Gateway](https://github.com/agentic-community/mcp-gateway-registry) | Active and growing. | Governed registry/control plane, auth integrations, virtual MCP servers, audit, OTel, fail-closed admission scanning. | Strong open-source reference for enterprise MCP governance. |
| [Microsoft MCP Gateway](https://github.com/microsoft/mcp-gateway) | Public gateway project. | Reverse proxy/routing for MCP in Kubernetes. | MCP routing/gateway is becoming infrastructure, not novelty. |
| [Lunar](https://github.com/TheLunarCompany/lunar) | Active open-source gateway. | Agent-native API/MCP gateway with governance/security/audit. | Adjacent policy layer. |
| [Enkrypt secure MCP gateway](https://github.com/enkryptai/secure-mcp-gateway) | Focused security gateway. | Inline MCP client/server gateway with guardrails, allow/deny/approval modes, audit evidence. | Useful reference for future enforcement mode. |
| [Snyk Agent Scan](https://github.com/snyk/agent-scan) | Security-focused scanner. | Scans agents/MCP/skills for prompt injection, tool poisoning, tool shadowing, toxic flows, skills malware, secret handling. | Bill of Tools should surface security and policy risk, not just token cost. |
| [Agents.md](https://github.com/agentsmd/agents.md) | High traction. | Open format for guiding coding agents. | Instruction files are a key startup-context source to audit. |

### Product Hunt And Launch Evidence

Product Hunt shows multiple small and mid-sized products trying to own cost, MCP bloat, agent runtime governance, and PR readiness.

| Product | Links | Positioning And Implementation | Public Signal | Implication |
| --- | --- | --- | --- | --- |
| Edgee / Claude Code Compressor | [Product Hunt](https://www.producthunt.com/) and [site](https://edgee.ai/) | Gateway for cheaper/faster coding agents; compresses prompts/tool results, routes/fallbacks providers, usage by repo/PR; claims cost reduction and low latency. | Product Hunt launch signal found by subagent. | Direct cost-compression competitor. Cost Lab should focus on diagnosis/outcomes, not just compression. |
| Claudoscope | Product Hunt and local session viewer references | Reads local Claude Code JSONL-style session data, shows costs/sessions, scans secrets, local-first positioning. | Product Hunt signal. | Local log ingestion is table stakes. |
| Context Mode Insight | Product Hunt | Pattern detection over agent events with role-specific views for CTO/EM/IC/CISO/FinOps/DevOps/SecOps. | Product Hunt signal. | Role-specific reporting matters for adoption. |
| [CodeRabbit](https://www.coderabbit.ai/) | Product Hunt and official site | AI PR review with custom rules, dashboards, MCP connections, linked repo analysis, CLI/Slack agent workflows. | Strong commercial traction. | Cost Lab must avoid being "another reviewer"; instead produce cost/evidence contracts and integrate review outputs. |
| [Graphite](https://graphite.dev/) | Product Hunt and official site | Stacked PR workflow, merge queue, PR inbox, AI PR titles/descriptions, reviewer assignment, Diamond/Agent. | Strong commercial traction. | Review throughput tools are adjacent; Cost Lab should feed risk/cost/readiness signals into PR workflows. |
| [Qodo](https://www.qodo.ai/) | Product Hunt and official site | Code integrity/governance, PR-Agent heritage, multi-agent review, rules, context, dashboards, credits. | High Product Hunt and commercial signal. | Direct enterprise adjacent product; differentiate via local cost lab and Change Contract. |
| [Bito](https://bito.ai/) | Product Hunt and official site | Dynamic knowledge graph from repos, tickets, docs, commits, observability; MCP/Git reviews. | Positive Product Hunt reviews. | Knowledge graphs are a context-engineering path; Cost Lab can start with cheaper static/context attribution. |
| Ellipsis | Product Hunt | GitHub app reviews PRs and can generate tested fixes from comments. | Positive Product Hunt signal. | Closing review comments is valuable, but Cost Lab should measure whether fixes are economical and evidenced. |
| Continue Mission Control | Product Hunt and Continue ecosystem | Source-controlled AI checks in `.continue/checks/`, enforceable in CI/status checks. | Product Hunt launch signal. | Strong prior art for checks-as-code and CI gates. |
| PandaProbe Cloud | Product Hunt | Agent tracing/evals/monitoring. | Product Hunt signal. | Generic agent observability is crowded. |
| [Tokenwise](https://tokenwisehq.com/) | [Product Hunt](https://www.producthunt.com/products/tokenwise) | OpenAI-compatible proxy with real-time cost/latency/errors/quality, model swaps, caching, prompt trims, budget rollback, and LLM-as-judge checks. | 149 points, #12 day rank, 186 followers. | Direct AI spend/FinOps comparator; Cost Lab should be coding-agent-specific. |
| [Runtime](https://www.runtm.com/) | [Product Hunt](https://www.producthunt.com/products/runtime) | Sandboxed coding agents from Slack, Linear, CLI, API, browser; skills, secrets, spend limits, allowlists, approval gates, per-agent/team/user cost, self-hosting. | 312 points, #5 day rank, 917 followers. | Strong agent-ops competitor; Cost Lab should remain lighter and fit existing agents. |
| [Toolport / Conduit](https://toolport.app/) | [Product Hunt](https://www.producthunt.com/products/conduit-12) and [GitHub](https://github.com/tsouth89/toolport) | Local MCP gateway exposing a small set of meta-tools instead of every MCP schema; OS keychain, tool integrity checks, per-tool governance, budgets, audit trails. | Teams launch 8 points; earlier Conduit launch 140 points/20 comments. | MCP bloat is a real buying theme; Cost Lab should quantify tool-definition tax. |
| [Strata by Klavis](https://www.klavis.ai/blog/introducing-strata-one-mcp-server-for-thousands-of-tools) | [Product Hunt](https://www.producthunt.com/products/strata-2) | One MCP server for thousands of tools using progressive discovery: intent, integration, category, action, execute. Blog claims benchmark gains versus direct MCP servers. | 659 points, #1 day, #4 week, 1.1k followers. | Progressive discovery is prior art; combine it with financial and quality gates. |
| [Koan](https://k-an.vercel.app/) | [Product Hunt](https://www.producthunt.com/products/koan-agentic-observability-platform) | Lightweight agent observability with live event stream, reasoning/tool/error views, BYOK, JSON/CSV export, session sharing. | 66 points, #73 day, 31 followers. | Observability alone is easy to enter; Cost Lab needs stronger coding outcome loops. |
| [Raindrop](https://www.raindrop.ai/) | [Product Hunt](https://www.producthunt.com/products/raindrop) | Agent monitoring/observability with issue alerts, traces, classifiers, Slack/web triage, experiments, MCP auto-fix loops, local workshop, SOC2, PII redaction. | 563 followers, positive reviews. | Serious agent observability incumbent; Cost Lab should specialize in coding-agent spend and PR evidence. |
| [Context Gateway](https://github.com/Compresr-ai/Context-Gateway) | [Product Hunt](https://www.producthunt.com/products/context-gateway) | Claude Code/Codex/OpenClaw context compression proxy; compresses tool output and supports spend limits. | 228 points, #4 day, 274 followers. | Direct context-cost product; Cost Lab should diagnose, attribute, and gate, not only compress. |
| [AgentRail](https://agentrail.app/) | [Product Hunt](https://www.producthunt.com/products/agentrail) | Local control plane for coding agents to close tickets through GitHub/Linear/CircleCI, routing, CI summaries, PR comment severity, scoped auth. | 88 points, #31 day, 80 followers. | Direct PR lifecycle adjacency; Cost Lab can score whether agent work is ready and economical. |

### Enterprise And Commercial Evidence

The enterprise category is moving toward "agentic SDLC governance" with pricing, compliance, audit, and policy controls.

| Product | Pricing / Traction | Implementation Pattern | Relevance |
| --- | --- | --- | --- |
| [Cloudflare AI code review](https://blog.cloudflare.com/ai-code-review/) | Published internal metrics: 131,246 review runs, 48,095 merge requests, 5,169 repos, median $0.98/review, average $1.19, P99 $4.45. | Built on OpenCode SDK. A coordinator spawns specialized reviewers, streams JSONL, records token usage, retries structured outputs, applies risk tiers, and shares MR context to avoid duplicating context across agents. | Best public implementation reference for scalable AI code review cost control. |
| [OpenAI Harness engineering](https://openai.com/index/harness-engineering/) | Public case study from a large codebase and high PR volume. | Human QA became bottleneck; uses app booting per worktree, Chrome DevTools Protocol, DOM snapshots, screenshots, navigation, and local observability. | Strong support for evidence gathering and agent-to-agent review, with human QA as the constraint. |
| [Factory Agent Readiness](https://factory.ai/news/agent-readiness) and [docs](https://docs.factory.ai/web/agent-readiness/overview) | Public readiness report across multiple pillars and maturity levels. | Scores repositories against agent-readiness levels. | Readiness scoring is validated as a category. |
| [GitHub Copilot code review docs](https://docs.github.com/en/copilot/concepts/agents/code-review) | Code review consumes AI credits and GitHub Actions minutes; budget controls can block reviews; model switching is not supported for code review. | GitHub-native code review agent with Actions-powered context/tool use. | Teams will need cost forecasting around AI credits plus CI minutes. |
| [CodeRabbit pricing](https://www.coderabbit.ai/pricing) | Pro $24/user/month annual, Pro Plus $48/user/month annual, Enterprise custom; Slack agent charged by active runtime; public claims include millions of PRs/week and large developer/team adoption. | AI PR review, custom checks, MCP connections, linked repo analysis, dashboards, CLI bridge to coding agents, learnings API, security agent, post-merge actions. | Strong review incumbent; Cost Lab should integrate outputs and focus on cost/readiness evidence. |
| [Qodo pricing](https://www.qodo.ai/pricing/) | Public pricing includes Pro Team around $30/user/month and enterprise governance features; public marketplace/GitHub signals are large. | Multi-agent code review, context-aware rules, IDE/PR/CLI workflows, dashboards, self-learning, BYOK, audit logs, single-tenant/on-prem options. | Direct enterprise governance adjacency. |
| [Greptile](https://www.greptile.com/) | Publicly positioned as codebase-aware AI PR review/tests with commercial enterprise offerings. | Whole-repo graph, custom rules, GitHub/GitLab, self-host/BYO LLM, SOC2. | Another review incumbent. |
| [Graphite](https://graphite.dev/) | Commercial stacked PR and review workflow with AI features. | Stacked PRs, merge queue, PR inbox, reviewer assignment, AI review/chat/evaluation. | Cost Lab can complement by feeding PR readiness and cost signals. |
| [Snyk Agent Scan](https://github.com/snyk/agent-scan) and Snyk AI security positioning | Public OSS scanner plus commercial AI security fabric. | Scans agents, MCP configs, and skills for prompt injection, tool poisoning, tool shadowing, toxic flows, skills malware, and secret handling. | Bill of Tools should include security posture. |
| [Semgrep MCP](https://semgrep.dev/) | Semgrep positions deterministic rules plus AI reasoning and MCP workflows. | Policy can monitor/comment/block, with MCP access to security findings. | Security findings should be part of Change Contract evidence. |
| [Checkmarx MCP risk research](https://checkmarx.com/zero-post/11-emerging-ai-security-risks-with-mcp-model-context-protocol/) | Public security research on MCP risks. | Focus on prompt injection, tool poisoning, supply-chain, and runtime controls. | Strengthens governance and tool-risk requirements. |
| [Veracode Fix](https://www.veracode.com/) | Commercial secure-code remediation product. | Patches vulnerabilities from findings across multiple languages. | Security fixes need evidence and human sign-off. |
| Secure Code Warrior Trust Agent:AI | Public launch signal in 2026. | Commit-level AI model/MCP activity, risk thresholds, log/warn/block PR. | Direct evidence for AI activity disclosure and PR-level risk policy. |
| [Langfuse pricing](https://langfuse.com/pricing) | Core $29/month, Pro $199/month, Enterprise $2,499/month, usage units and overages. | Traces, observations, scores, token/cost tracking, prompt management, annotation queues, OTel, LiteLLM logging. | Generic LLM observability incumbent. |
| [Arize AX pricing](https://arize.com/pricing/) | Free tier, Pro $50/month, enterprise custom; span and retention limits. | Spans/traces, cost per span, aggregate trace cost, evals and experiments. | Generic AI observability incumbent. |
| [Portkey pricing](https://portkey.ai/pricing) | Free developer tier, Production $49/month, Enterprise custom. | OpenAI-compatible gateway, logs, budgets, rate limits, retention, data plane options, private deployments. | Generic LLM gateway/FinOps incumbent. |
| [HumanLayer](https://www.humanlayer.com/) | Starter free, Pro $100/user/month, Enterprise custom. | AI IDE/software-factory layer with tasks, artifacts, worktrees, multi-agent sessions, cloud/local daemons, collaboration, audit. | Agent runtime/control-plane competitor. |

### MCP Gateway And Tool-Governance Evidence

MCP/tool governance is a major adjacent category. It matters to Agent Cost Lab because tool schemas and tool outputs are both cost drivers and risk drivers.

| Product | Implementation Pattern | Relevance |
| --- | --- | --- |
| [Kong Enterprise MCP Gateway](https://konghq.com/blog/product-releases/enterprise-mcp-gateway) | Converts Kong-managed REST APIs into remote MCP servers; OAuth, proxying, metrics for tool usage and context size. | Enterprise API teams will govern tools centrally. |
| [Cloudflare MCP server portals](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/) and [enterprise MCP architecture](https://blog.cloudflare.com/enterprise-mcp/) | Authenticated portals return only authorized tools. Code Mode collapses many tools into search/execute, reducing context tokens. | Tool authorization and context minimization are converging. |
| [TrueFoundry MCP Gateway](https://www.truefoundry.com/docs/ai-gateway/mcp/mcp-overview) | Centralized MCP access, OAuth, credential vaulting, virtual MCP servers, guardrails, metrics, audit trail. | Cost Lab can consume gateway inventory and metrics. |
| [IBM ContextForge](https://github.com/IBM/mcp-context-forge) | Federates MCP, A2A, REST/gRPC into one endpoint; plugins, compression, OTel tracing. | Strong open-source reference for unified agent gateway. |
| [Docker MCP Catalog and Toolkit](https://www.docker.com/products/mcp-catalog-and-toolkit/) | Containerized MCP catalog, setup/auth/security, gateway unifies exposed servers, secret isolation. | Tool supply chain and local security matter. |
| [Stacklok ToolHive](https://docs.stacklok.com/toolhive/) | Container runtime, registry, virtual MCP gateway, Kubernetes operator, OIDC, OTel/Prometheus, permissions, rate limits. | Enterprise MCP operations pattern. |
| [Lasso MCP Gateway](https://www.lasso.security/use-cases/mcp-security) | Security-first MCP proxy with guardrails, discovery, risk scoring, DLP, RBAC, SIEM audit. | Tool risk can be surfaced inside Bill of Tools. |
| [Lunar MCPX](https://www.lunar.dev/product/ai-gateway) | Agent-native MCP/API gateway with governance, security, auditability. | Adjacent governance infrastructure. |
| [Enkrypt AI MCP Gateway](https://www.enkryptai.com/product/mcp-gateway) | Inline MCP client/server gateway with guardrails, caching, policy modes, tenant/role/environment-scoped rules. | Future Cost Lab enforcement mode can integrate rather than rebuild. |
| [Agentic Community MCP Gateway](https://agentic-community.github.io/mcp-gateway-registry/) | Registry/control plane, auth integrations, semantic search, virtual MCP servers, egress auth, audit, OTel. | Strong open-source enterprise pattern. |

### Implementation Patterns Observed

The best public implementations share several patterns:

- Risk-tiered execution: Cloudflare routes trivial/lite/full reviews differently, with more agents and deeper analysis only for higher-risk diffs.
- Specialized reviewer agents: Cloudflare uses multiple focused reviewers plus a coordinator, rather than one large generic prompt.
- Shared context stores: Cloudflare avoids duplicating the same MR context across agents, reducing cost.
- Structured outputs and retries: AI review results are returned in machine-readable formats, with retry paths when output is malformed or too long.
- Token telemetry from event streams: JSONL/trace streams expose token usage and timing at each step.
- Progressive tool discovery: Strata, Cloudflare Code Mode, Toolport, and MCP proposals reduce schema bloat by exposing fewer tools up front.
- Budget controls and stop-losses: Tokenwise, Runtime, Portkey, GitHub budget controls, and usage monitors all point toward explicit cost limits.
- PR readiness artifacts: Stage, Factory, Cloudflare, GitHub, and OpenAI harness work all converge on evidence packets and readiness checks.
- Local-first trust: Claude/Codex usage monitors, Claudoscope, ccusage, and codeburn show strong appetite for local log analysis without uploading code.
- Governance receipts: Vectimus, Reg.Run, Enkrypt, Lasso, Secure Code Warrior, and Microsoft governance tooling point toward signed/auditable decisions.

### Competitive Gaps

Agent Cost Lab can win by filling these gaps:

- Cost accounting is not enough: ccusage/codeburn count usage, but do not fully explain why cost happened or whether it produced accepted work.
- AI review is not enough: CodeRabbit/Qodo/Greptile review code, but they do not own the full local cost/context/proof ledger across agents.
- Generic observability is too broad: Langfuse/Arize/Portkey observe traces and costs, but they do not speak naturally in PRs, CI, review cycles, AGENTS files, MCP schema tax, and merge readiness.
- MCP gateways are infrastructure, not diagnosis: gateways can hide or authorize tools, but teams still need to know which tools waste context, cause retries, or create review risk.
- Readiness reports are emerging but separated from spend: Factory/Stage/Cloudflare show readiness patterns, but Agent Cost Lab can connect readiness to cost per useful outcome.

## Product Direction

### Product Thesis

Agent Cost Lab is the local-first evidence layer for AI-coded delivery. It answers:

1. What did this agent work cost?
2. Why did it cost that?
3. What context, tools, and retries drove the spend?
4. What evidence did the agent produce?
5. Is the change ready for review or merge?
6. Which policies, approvals, or budget gates were triggered?

The flagship artifact should be an AI Change Contract: a machine-readable and human-readable report attached to a branch, PR, or task. In the MVP it is a local branch-readiness artifact, not a hosted PR reviewer: it combines cost ledger, context ledger, tool ledger, local git/test evidence, explicit missing-evidence warnings, and risk/readiness status. Live PR comments, GitHub checks, review-thread ingestion, and CI metadata collection are P1+ integration work.

### Glossary

| Term | Meaning In This PRD | Data Field |
| --- | --- | --- |
| Agent session | A local coding-agent run or transcript segment parsed from supported logs. | `UsageEvent`, `SessionSummary` |
| Cost driver | A ranked reason the session consumed more tokens, time, or money than expected. | `drivers`, `costSummary.drivers` |
| Startup context tax | Estimated tokens loaded before task-specific work begins. | `startupContextTax`, `contextSummary` |
| Bill of Tools | Local inventory of configured or observed tools/MCP servers, including cost and risk confidence. | `toolInventory`, `toolSummary` |
| AI Change Contract | Local markdown/JSON artifact for the current branch or task. | `ChangeContract` |
| Readiness status | Local policy result for whether the branch has enough evidence for human review. It is not a merge approval. | `readiness.status` |
| Accepted change | A task or branch the human team accepts after review. MVP can record this only when supplied by the user; automatic merge/outcome tracking is later work. | `outcome.accepted`, P1+ |
| Production-ready change | A change with enough cost, context, test, security, and review evidence to be considered for production. MVP approximates this with readiness status and evidence gaps. | `readiness`, `evidence` |

### Target Users

| Persona | Need |
| --- | --- |
| Senior engineers using Claude Code/Codex/Cursor/OpenCode | Understand why sessions are expensive, avoid quota surprises, and ship agent work with credible evidence. |
| Engineering managers | See cost per useful outcome, review bottlenecks, repeated failure modes, and team-level readiness. |
| Platform/DevEx teams | Set defaults for context, tools, MCPs, budgets, and PR gates without banning agents. |
| Security and compliance teams | Audit tool use, AI assistance disclosure, secret exposure risk, MCP inventory, and approval history. |
| Finance/FinOps | Attribute AI spend to repos, teams, branches, PRs, and completed outcomes instead of raw vendor invoices. |

MVP beachhead: senior engineers and DevEx owners reviewing agent-authored local branches before opening or updating a PR. Engineering manager, security, compliance, and FinOps use cases should consume exported artifacts later; they should not drive the MVP interface beyond policy defaults, privacy guarantees, and report schema stability.

### Positioning

Short positioning:

Agent Cost Lab shows the true cost and readiness of AI-written code before it hits review.

Long positioning:

Agent Cost Lab is a local-first CLI and evidence layer for teams using coding agents. It ingests local agent logs, repo context, tool/MCP inventories, local git signals, and user-supplied evidence to explain cost drivers and generate AI Change Contracts for review-ready branches. CI, review, and hosted PR publishing are explicit P1+ integrations.

## Requirements

### P0: Local Cost And Context Ledger

The first product milestone should make cost explainable without requiring cloud upload.

Requirements:

- Ingest local usage/session logs where available for Claude Code, Codex, OpenCode, and other accessible JSONL/log formats.
- Normalize sessions into a common schema: model, provider, timestamps, project, branch, working directory, prompt steps, tool calls, token classes, cache read/write, output tokens, retries, errors, and compactions.
- Attribute usage to repo, branch, task, PR, and command when inferable.
- Show per-session and per-task cost summaries in CLI and markdown.
- Separate raw token spend from waste categories:
  - repeated file reads
  - large shell output
  - MCP schema/tool-list overhead
  - verbose tool outputs
  - edit retries
  - failed/abandoned sessions
  - compaction/restart overhead
  - idle or background drift when detectable
- Accept optional local vendor-meter snapshot files for reconciliation notes. The MVP must not call vendor APIs or scrape account pages; live vendor reconciliation is P1+.
- Keep all analysis local by default.

### P0: Context Startup Audit

The current `audit` direction should evolve into a context-startup profiler.

Requirements:

- Detect startup-context sources: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, `.continue`, MCP configs, skills/hooks, repo maps, and always-included docs.
- Estimate or measure token weight for each source.
- Flag context that is stale, duplicated, too broad, or not tied to current repo workflows.
- Show "context tax before first useful token" for a repo.
- Recommend concrete reductions: split rules by task, compress repeated guidance, disable unused MCPs, move large docs behind retrieval, or create task-specific briefs.

### P0: Bill Of Tools

MCP and tool use should become a first-class cost and risk surface.

Requirements:

- Inventory enabled MCP servers, configured tools, observed tool calls, embedded schemas, descriptions, permissions, and last-used timestamps where discoverable.
- Attach visibility confidence to every inventory row: `config_only`, `embedded_schema`, `session_observed`, `gateway_export`, or `unknown`.
- Estimate schema/token tax per server and per tool when schemas are present; otherwise emit `schemaUnavailable` warnings instead of inventing precision.
- Detect tool-list explosion and warn when schema size crowds out code/task context.
- Track tool calls during sessions and attribute cost to tool outputs and follow-up context replay.
- Mark sensitive tools: shell, file write, network, browser, secrets, deploy, package publishing, SCM mutation.
- Record tool risk fields for origin, transport, remote/local execution, credential reference, declared scopes, mutating vs read-only behavior, egress capability, allowlist status, package/provenance signal, and prompt-injection/tool-poisoning indicators when visible.
- Export a Bill of Tools as markdown and JSON.

### P0: AI Change Contract

This should be the primary artifact that makes the product feel new.

Requirements:

- Generate a local markdown/JSON contract for a branch, task, or PR.
- Include:
  - intent summary
  - changed files and risk areas
  - linked session(s)
  - cost summary and cost drivers
  - context summary and major context sources
  - tool/MCP summary
  - tests run and results from explicit local evidence
  - CI status only from user-supplied files in MVP, otherwise `unknown`
  - review status only from user-supplied files in MVP, otherwise `unknown`
  - required human sign-offs
  - readiness status: pass, warn, or block
- Support policy rules in repo config, for example:
  - warn if tests not run by default; configurable to block
  - warn if agent cost exceeds estimate by 2x
  - warn if MCP schema tax exceeds threshold
  - warn if security-sensitive files changed without security evidence by default; configurable to block
  - warn if PR exceeds file/LOC threshold
  - require human disclosure for AI-assisted change
- Be usable before PR creation. PR attachment/check output is P1+.

### P1: PR And CI Integration

After local contracts work, integrate with delivery systems. These integrations must be explicit opt-ins, never automatic side effects of local analysis.

Requirements:

- Detect GitHub PR metadata only when `--github=read` or config `github.mode="read"` is set.
- Ingest GitHub Actions status, failed jobs, and test artifacts only in GitHub read mode or from user-supplied local files.
- Summarize review comments and unresolved threads in GitHub read mode.
- Produce a PR readiness markdown comment or GitHub check summary only when `--github=write` or config `github.mode="write"` is set.
- Support risk tiers inspired by Cloudflare:
  - trivial: docs/small changes, minimal evidence
  - lite: normal code changes, focused evidence
  - full: broad, security, infra, auth, data, or high-cost changes
- Let teams configure which checks are warnings vs blockers.

### P1: Budget Gates And Preflight Estimates

Requirements:

- Estimate task/session cost before running based on repo context, enabled tools, selected model, and similar historical tasks.
- Warn when a prompt is likely to exceed a configured budget.
- Show expected context tax before any agent call.
- Support "stop-loss" guidance for long-running sessions: ask user to compact, split task, disable tools, or switch model.
- Track effective usage windows for plans where visible and flag suspicious drift.

### P1: Agent Autopsy

Requirements:

- Analyze failed or abandoned sessions and classify the likely reason:
  - missing context
  - too much context
  - wrong tool
  - tool permission failure
  - bad edit loop
  - failing tests
  - unclear acceptance criteria
  - model/routing mismatch
  - vendor limit/usage issue
- Recommend one next action per failure.
- Track repeated failure modes by repo/team.

### P1: Context Compiler

Requirements:

- Generate task-specific briefs from repo instructions, changed files, ticket text, ownership, test commands, and prior contracts.
- Prefer small, explicit briefs over loading the whole repo instruction surface.
- Explain what was included and excluded.
- Compare brief token cost to current default startup context.

### P2: Governance And Enforcement

This should come after the diagnostic loop is trusted.

Requirements:

- Optional local policy engine for tool approvals.
- Integrate with MCP gateways rather than rebuilding all gateway capabilities.
- Emit signed or tamper-evident receipts for sensitive tool calls.
- Support RBAC/SSO/SCIM only for enterprise packaging, not early local CLI.
- Export audit events to SIEM or OpenTelemetry-compatible collectors.

### P2: Evaluation And Model Routing

Requirements:

- Track cost and quality by task type and model.
- Recommend cheaper models only when historical quality is acceptable.
- Support golden tasks for repo-specific agent readiness.
- Compare cost per accepted change, not just cost per token.

## Non-Goals

- Do not build a new coding agent as the first product.
- Do not build a generic LLM proxy first.
- Do not compete head-on with CodeRabbit/Qodo/Greptile as a reviewer-first product.
- Do not require users to upload source code to a hosted service for core value.
- Do not promise legal compliance, security certification, or perfect AI provenance.
- Do not block developer workflows by default before the product has earned trust; built-in policies default to warn unless the user opts into blockers.

## Success Metrics

Product metrics:

- In a 10-session validation set from supported local logs, the top reported cost driver matches reviewer judgment in at least 8 sessions.
- Median time for a developer to answer "why was this session expensive?" from CLI output is under one minute in usability checks.
- 100% of generated AI Change Contracts include local test evidence, user-supplied CI/review evidence, or explicit missing-evidence warnings.
- For repos with oversized instruction/tool context, context-audit produces at least one concrete reduction recommendation and estimates the token impact.
- Users can identify the highest-tax configured MCP server or tool surface in under one minute from the context-audit report.
- P1+ teams can track cost per accepted or merged AI-assisted change over time after outcome data is supplied or integrated.

Outcome metrics:

- Lower cost per production-ready merged change.
- Fewer quota surprises and mid-task limit failures.
- Fewer large AI-generated PRs entering review without evidence.
- Fewer repeated review comments caused by missing tests/context.
- Shorter time from agent work completion to human review decision.

Measurement notes:

- MVP metrics use local fixtures, local logs, and user studies; they must not require hosted telemetry.
- "Merged" and "accepted" outcome metrics are directional until P1+ integrations or user-supplied outcome files exist.
- Dollar-cost metrics must include `priceCatalogVersion`, `effectiveDate`, and `sourceConfidence` so stale pricing is visible.

## MVP Scope

The MVP is a local CLI release with three user-visible commands. The release is not complete until `change-contract v0` exists; roadmap Milestones 1-3 below are MVP release gates, not separate post-MVP products.

| Command | Exact Usage | MVP Behavior | Formats |
| --- | --- | --- | --- |
| `agent-cost-lab token-blame` | `agent-cost-lab token-blame --input <path> [--vendor-snapshot <path>] [--format dashboard|text|table|md|markdown|csv|json|dashboard-json] [--output-dir <dir>] [--project <name>] [--model <name>] [--since <time>] [--until <time>] [--min-score <0-100>] [--top-n <n>] [--quiet] [--no-cost]` | Existing parser/analyzer/formatter command. Adds optional artifact writing, local vendor-snapshot reconciliation notes, and shared pricing confidence without breaking current stdout formats. | Existing stdout formats remain. Durable artifacts are `md` or `json`. |
| `agent-cost-lab context-audit` | `agent-cost-lab context-audit [--path <repo>] [--format md|json] [--output-dir <dir>] [--config <path>] [--include-home|--no-home] [--quiet]` | Evolves current `audit` into startup context + Bill of Tools. | `md`, `json` |
| `agent-cost-lab audit` | `agent-cost-lab audit [--path <repo>] [--json]` | Compatibility alias for `context-audit` during the MVP. It should print a deprecation note in text output but keep current scripts working. | Existing `audit` text/JSON compatibility plus new report fields where safe. |
| `agent-cost-lab change-contract` | `agent-cost-lab change-contract [--base <ref>] [--intent <text>] [--usage-input <path>] [--source-dir <path>] [--session-id <id>] [--since <time>] [--until <time>] [--test-command <cmd>] [--test-status passed|failed|unknown] [--test-result-file <path>] [--security-evidence <path>] [--ci-evidence <path>] [--review-evidence <path>] [--format md|json] [--output-dir <dir>] [--config <path>] [--github=off|read|write]` | Generates local Change Contract v0 for the current branch from git diff, optional local usage logs, explicit local evidence files, policy rules, and readiness collapse. Default `--github=off`; missing logs/evidence become warnings, not runtime failures. | `md`, `json` |

Artifact behavior:

- Stdout is always emitted unless `--quiet` suppresses non-critical prose.
- Durable artifact writing is opt-in for `token-blame` and `context-audit` via `--output-dir`; `change-contract` writes by default to `.agent-cost-lab/change-contract/` unless `--output-dir` overrides it.
- Artifact formats are `md` and `json`. Existing `token-blame` CSV/table/dashboard formats remain stdout-only.
- The artifact writer must create `.agent-cost-lab/` with private local permissions where supported, warn when the directory is not ignored by git, and never write outside the chosen output directory.
- Filename rule: `safeArtifactName(input)` lowercases, replaces path separators and unsafe characters with `-`, truncates to 80 characters, appends an 8-character hash of the original value, and appends a UTC timestamp `YYYYMMDDTHHMMSSZ`. Writes are atomic via temp file + rename and never overwrite unless `--overwrite` is explicitly added later.
- JSON outputs include written artifact paths; markdown outputs mention written artifact paths.

## LLD: Low-Level Design

This LLD is scoped to the local CLI MVP. It should extend the current JS-compatible `.ts` source layout instead of replacing it: `scripts/build.mjs` copies `src/` and renames `.ts` files to `.js`, and the project does not currently run a TypeScript compiler. New modules must therefore stay plain JavaScript syntax with ESM imports, runtime validation, and JSDoc-style contracts unless a separate decision adds `typescript`, `tsconfig`, and a real compile step.

The current boundaries should be preserved: `src/cli.ts` routes commands, `src/commands/token-blame.ts` already has parser -> analyzer -> formatter/report boundaries, and `src/commands/audit.ts` already wraps project/home scanners into a report.

### Component Map

| Component | User Surface | Primary Files | Implementation Detail | Output |
| --- | --- | --- | --- | --- |
| CLI router | `agent-cost-lab <command>` | `src/cli.ts` | Add `context-audit` and `change-contract` command branches. Keep no-command default and `audit` as compatibility paths to context audit during the MVP. Parse exact command flags from MVP Scope. Keep exit-code behavior explicit per command. | Command output plus exit code. |
| Artifact writer | Commands with durable output | `src/core/artifacts.ts` | Implement `safeArtifactName`, output-dir containment checks, gitignore warning, private directory creation, atomic temp-file writes, and md/json artifact path reporting. `change-contract` writes by default; other commands write only when `--output-dir` is set. | Local files only. |
| Shared report schema | New report families | `src/core/schema.ts` | Define runtime schema helpers for `schemaVersion`, `generatedAt`, `command`, `input`, `warnings`, `sourceConfidence`, `artifacts`, and `privacy`. `token-blame-report-v1` remains backward-compatible; additive fields are allowed, but breaking changes require `token-blame-report-v2`. New reports use `context-audit-report-v1` and `change-contract-v1`. | JSON contract for downstream tools. |
| Config loader | All MVP commands | `src/core/config.ts` | Read optional `agent-cost-lab.config.json` from repo root and merge CLI flags over config. Support budgets, model price overrides, context thresholds, policy rules, GitHub mode, test commands, sensitive paths, and output-dir defaults. Do not require config for local value. | Normalized config object. |
| Pricing catalog | `token-blame`, `change-contract` | `src/core/pricing.ts` | Move current hard-coded rates out of `src/token-blame/analyze.ts`. Include model aliases, currency, input/output/cache units, `priceCatalogVersion`, `effectiveDate`, source label/URL, stale-catalog warning threshold, config overrides, and unknown-model confidence behavior. | Cost estimates plus confidence notes. |
| Redaction | All stdout/artifacts/integrations | `src/core/redaction.ts` | Centralize redaction before renderers and artifact writer. Remove or mask raw prompts, full tool outputs, auth headers, cookies, API keys, tokens, inline credentials, and secret-like env values. | Sanitized report objects. |

### Data Contracts

Core types should be plain JSON-serializable objects because reports are written to disk and may later be posted to PRs. Raw source records may be retained in memory during parsing, but default stdout, artifacts, and GitHub outputs must use sanitized objects.

| Type | Required Fields | Notes |
| --- | --- | --- |
| `UsageEvent` | `sessionId`, `projectPath`, `modelList`, `provider`, `inputTokens`, `outputTokens`, `cacheWriteTokens`, `cacheReadTokens`, `toolResultTokens`, `totalTokens`, `startTimeMs`, `endTimeMs`, `toolCalls`, `commandSignature`, `warnings`, `sourceCapabilities`, `rawMetadata` | Extends the current normalized event from `src/token-blame/parser.ts`. `rawMetadata` is sanitized and contains source path, line number, source type, and parser confidence only; raw prompt bodies and full tool outputs are not written by default. Missing source fields produce warnings, not hard failures. |
| `SessionSummary` | `sessionId`, `projectPath`, `modelList`, `eventCount`, token totals, cost estimates, `durationMs`, `drivers`, `retrySignals`, `compactionSignals`, `toolLoopSignals`, `sourceConfidence` | Produced by `analyzeTokenUsage`. Used by both `token-blame` and `change-contract`. |
| `ContextSource` | `path`, `sourceType`, `bytes`, `estimatedTokens`, `includedByDefault`, `stalenessSignals`, `recommendations`, `contentPersisted` | Represents startup context from instruction files, rules, configs, MCP schemas, hooks, and always-included docs. `contentPersisted` is false by default; reports store paths, metadata, and redacted snippets only. |
| `ToolInventoryItem` | `serverName`, `toolName`, `visibility`, `schemaBytes`, `estimatedSchemaTokens`, `sensitiveCategories`, `toolRisk`, `lastUsedAt`, `source`, `warnings` | `visibility` is `config_only`, `embedded_schema`, `session_observed`, `gateway_export`, or `unknown`. Unknown schema or last-used data must be represented explicitly. |
| `ToolRisk` | `origin`, `transport`, `executionLocation`, `credentialRef`, `declaredScopes`, `mutatesState`, `egress`, `allowlistStatus`, `packageProvenance`, `promptInjectionSignals`, `toolPoisoningSignals` | Values are best-effort local observations with confidence. Store credential reference names only, never secret values. |
| `EvidenceItem` | `kind`, `source`, `status`, `capturedAt`, `summary`, `redactedSnippet`, `warnings` | Represents tests, CI files, review files, security evidence, local command evidence, or missing evidence. |
| `VendorMeterSnapshot` | `source`, `capturedAt`, `provider`, `accountScope`, `usageWindow`, `reportedTokens`, `reportedCost`, `reportedLimit`, `warnings` | Optional local file supplied by `--vendor-snapshot`. Used only for reconciliation notes; the MVP does not fetch vendor usage remotely. |
| `ChangeContract` | `intent`, `branch`, `baseRef`, `changedFiles`, `linkedSessions`, `costSummary`, `contextSummary`, `toolSummary`, `evidence`, `policyResults`, `readiness`, `privacy`, `artifacts` | Human-readable markdown and machine-readable JSON must be generated from the same object. |
| `PolicyResult` | `id`, `severity`, `status`, `evidence`, `message`, `configuredBy`, `exitCodeImpact` | `status` is `pass`, `warn`, `block`, or `not_applicable`. |

### Data Collection And Persistence

| Data Class | Collected From | Normalized Into | Written By Default |
| --- | --- | --- | --- |
| Usage logs | `--input`, `--usage-input`, `--source-dir`, readable local transcript directories | `UsageEvent`, `SessionSummary` | Aggregates, drivers, token/cost totals, sanitized metadata. No raw prompts or full tool outputs. |
| Vendor usage snapshots | `--vendor-snapshot` local JSON/CSV/manual-export files | `VendorMeterSnapshot`, reconciliation notes | Provider/account/window totals, discrepancy notes, and confidence warnings. No remote account access. |
| Repo context | Instruction files, rules, package scripts, known config files | `ContextSource` | Paths, byte/token estimates, findings, recommendations, redacted snippets only when needed. |
| MCP/tool config | Local MCP config files and session-observed tools | `ToolInventoryItem`, `ToolRisk` | Server/tool names, confidence, schema estimates when present, sensitive categories, warnings. No secret values. |
| Git state | Local `git` commands with bounded output | `changedFiles`, `riskFlags` | Branch/base, file paths, LOC counts, file status, risk flags. |
| Test evidence | `--test-command`, `--test-status`, `--test-result-file`, configured commands, user-supplied evidence files | `EvidenceItem` | Command names, explicit or parsed status, timestamps, summarized/redacted output. Configured commands are suggestions until paired with passing evidence. |
| CI/review evidence | User-supplied local files in MVP; GitHub read mode in P1+ | `EvidenceItem` | Status and summaries only. Live GitHub data is never collected in MVP default mode. |
| Policy config | `agent-cost-lab.config.json` and CLI flags | normalized config, `PolicyResult` | Rule IDs, severities, thresholds, and evidence. |
| Secrets/raw prompts | Local logs, env-like config values, command output | redaction events only | Never written by default; redacted markers and warning counts may be written. |

### `token-blame` Implementation

`token-blame` remains the ingestion and spend-driver foundation.

Implementation steps:

1. Keep `src/token-blame/parser.ts` as the adapter layer for local JSON, JSONL, and transcript directories.
2. Split source-specific extraction into small adapter helpers as support expands: Claude-style message wrappers, Codex-style usage records, OpenCode-style JSONL, and generic usage JSON.
3. Keep `src/token-blame/analyze.ts` responsible for session aggregation, model/cost estimation, cache behavior, retry detection, fragmented sessions, tool-output bloat, and attribution warnings.
4. Add a `driversBySession` map so `change-contract` can link branch evidence to the sessions that created it.
5. Add `src/token-blame/vendor-snapshot.ts` to parse optional local vendor-meter exports from `--vendor-snapshot`. Supported MVP shape is best-effort JSON first, CSV/manual exports second; unrecognized fields produce warnings. The output is reconciliation notes only, never authoritative billing.
6. Move pricing into `src/core/pricing.ts` with `priceCatalogVersion`, `effectiveDate`, provider/model aliases, source label/URL, stale-catalog warnings, and config overrides. If a model price is unknown, fall back to a conservative estimate and mark `sourceConfidence: low`.
7. Run the report object through `src/core/redaction.ts` before any formatter or artifact write.
8. Keep formatters in `src/token-blame/format.ts`; every formatter should consume the same report object.

Acceptance criteria:

- Existing token-blame tests keep passing.
- Parser failures degrade to warnings when at least one event is parseable.
- JSON output includes schema version, attribution warnings, and cost-confidence notes.
- `--json-full` remains available for debugging but still redacts raw prompt bodies, full tool outputs, secrets, auth headers, cookies, and inline credentials before output.
- Unknown model pricing emits a visible warning with `sourceConfidence: low`.
- `--vendor-snapshot` adds reconciliation notes with explicit confidence and window-mismatch warnings; it never calls vendor APIs.

### `context-audit` Implementation

`context-audit` evolves the current `audit` command into a startup-context profiler and Bill of Tools report.

Implementation steps:

1. Rename the command surface to `context-audit` in help text while retaining `audit` as an alias in `src/cli.ts`.
2. Keep existing project/home scan behavior in `src/audit/scanners.ts`; add token-estimation helpers that use a deterministic approximation first, with a future tokenizer hook behind an interface.
3. Create `src/context-audit/sources.ts` to collect `ContextSource` entries from `AGENTS.md`, `CLAUDE.md`, nested instruction files, `.cursor/rules`, `.continue`, package scripts, known always-loaded docs, and local agent config directories when readable.
4. Create `src/context-audit/tools.ts` to parse MCP config shapes already recognized by `scanMcp`: `mcpServers`, array `servers`, and object `servers`. MVP inventory is server/config first: create tool rows only when explicit schemas, gateway exports, or session-observed tool calls exist. For each row, estimate schema bytes/tokens when a schema is present, classify sensitive categories from command, filesystem, network, secrets, deploy, package, browser, and SCM keywords, and mark unknown fields explicitly.
5. Create `src/context-audit/analyze.ts` to calculate startup context tax, duplicate guidance, stale guidance, tool-surface warnings, and concrete reductions.
6. Create `src/context-audit/format.ts` for markdown and JSON. Markdown should show top context sources, top tool-schema tax, warnings, and recommended reductions.

Acceptance criteria:

- Running `agent-cost-lab context-audit --format json` on this repo returns `contextSources`, `toolInventory`, `startupContextTax`, `findings`, and `recommendations`.
- Running `agent-cost-lab audit` returns the same report shape and includes a deprecation note, not a failure.
- No source file contents are uploaded or sent to a network service.
- MCP configs without schemas produce `schemaUnavailable` warnings rather than fake per-tool token counts.
- Secret-looking MCP config values are redacted and represented as `credentialRef` names only.

### `change-contract` Implementation

`change-contract` is the flagship MVP artifact and should be implemented as a collector -> policy -> renderer pipeline.

Implementation steps:

1. Add `src/commands/change-contract.ts` to orchestrate collectors and renderers.
2. Add `src/change-contract/git.ts` to read branch, base ref, changed files, LOC counts, renamed/deleted files, and risk flags using local `git` commands with bounded output.
3. Add `src/change-contract/sessions.ts` to link local sessions to the current repo/branch using `--usage-input`, `--source-dir`, `--session-id`, `--since`, `--until`, parsed working directory, project path, timestamps, and optional command hints. If no logs are supplied or discovered, continue with `linkedSessions=[]` and a missing-log warning.
4. Add `src/change-contract/evidence.ts` to collect tests run from explicit CLI flags and local evidence files. Package scripts are suggestions, not proof. `--test-command` records what the user says was run; it is not passing evidence by itself. Passing test evidence requires either `--test-status passed`, a parsed passing `--test-result-file`, or another local evidence file whose status parser marks as passed. MVP accepted evidence inputs are `--test-command`, `--test-status`, `--test-result-file`, `--security-evidence`, `--ci-evidence`, and `--review-evidence`; unavailable evidence becomes a named missing-evidence warning.
5. Add `src/change-contract/github.ts` for P1+ only. In the MVP, `--github=off` is the default and no `gh` command is invoked. `--github=read` may read metadata in P1; `--github=write` may publish comments/checks in P1+ after a separate review of scopes and sanitized payloads.
6. Add `src/change-contract/policy.ts` to evaluate repo policy rules. MVP built-ins: warn if tests not run by default, warn if estimated cost exceeds configured budget, warn if MCP schema tax exceeds threshold, warn if security-sensitive files changed without security evidence by default, warn on large PR size, and require AI-assistance disclosure when configured. All built-ins can be configured to `off`, `warn`, or `block`.
7. Add `src/change-contract/readiness.ts` to collapse policy results into `pass`, `warn`, or `block`: any block -> `block`; otherwise any warn or missing evidence -> `warn`; otherwise `pass`.
8. Add `src/change-contract/format.ts` to render markdown and JSON from the same redacted `ChangeContract` object.
9. Use `src/core/artifacts.ts` to write outputs to `.agent-cost-lab/change-contract/`.

Acceptance criteria:

- A branch with no tests recorded produces a contract with readiness `warn` or `block` depending on policy, and names the missing evidence.
- A security-sensitive path change, such as auth, secrets, deploy, CI, package manager, or MCP config files, triggers a security evidence requirement.
- Markdown includes intent, changed files, linked sessions, cost drivers, context/tool summary, tests/CI evidence, policy results, and readiness.
- JSON ordering is deterministic: arrays preserve stable sort order by path/id/time, object fields use schema order, and generated timestamps can be fixed in tests.
- With default `--github=off`, no network or `gh` command is executed and CI/review status is `unknown` unless supplied by local files.

### Policy Configuration

MVP config lives in `agent-cost-lab.config.json`.

Config shape:

```json
{
  "budgets": {
    "sessionUsd": 5,
    "mcpSchemaTokens": 12000,
    "changedFilesWarn": 20,
    "changedLocWarn": 800
  },
  "github": {
    "mode": "off"
  },
  "policy": {
    "tests_required": "warn",
    "ai_disclosure_required": "off",
    "security_evidence_required": "warn",
    "budget_session_usd": "warn",
    "mcp_schema_tokens": "warn",
    "large_change": "warn"
  },
  "pricing": {
    "currency": "USD",
    "models": {
      "provider/model-name": {
        "inputPerMillion": 3,
        "outputPerMillion": 15,
        "cacheReadPerMillion": 0.3,
        "cacheWritePerMillion": 3,
        "effectiveDate": "2026-07-10",
        "source": "manual override"
      }
    }
  },
  "testCommands": ["npm test"],
  "sensitivePaths": ["auth", "secrets", ".github", "mcp", "package.json", "package-lock.json"]
}
```

Rules must be local, explainable, and overrideable. The product should not hard-block by default until the user opts into blocker policies; default local behavior should warn and explain.

Built-in policy matrix:

| Policy ID | Default | Inputs | Pass | Warn | Block |
| --- | --- | --- | --- | --- | --- |
| `tests_required` | `warn` | `--test-command`, `--test-status`, `--test-result-file`, configured `testCommands` | Test evidence exists and status is passed. | No evidence, failed evidence, `--test-command` without passed status, or only package-script suggestion. | Same condition when configured to `block`. |
| `security_evidence_required` | `warn` | changed paths, `sensitivePaths`, `--security-evidence` | Sensitive paths unchanged or security evidence supplied. | Sensitive path changed and no evidence. | Same condition when configured to `block`. |
| `budget_session_usd` | `warn` | linked session cost, `budgets.sessionUsd` | Cost is at or under budget or unknown with warning. | Cost exceeds budget or unknown model pricing lowers confidence. | Same condition when configured to `block`. |
| `mcp_schema_tokens` | `warn` | `ToolInventoryItem.estimatedSchemaTokens`, `budgets.mcpSchemaTokens` | Known schema tax is under threshold. | Known schema tax exceeds threshold or schema is unavailable for configured tools. | Same condition when configured to `block`. |
| `large_change` | `warn` | changed file count, LOC count, configured thresholds | Change is below both thresholds. | File or LOC threshold exceeded. | Same condition when configured to `block`. |
| `ai_disclosure_required` | `off` | config, `--intent`, contract metadata | Disclosure supplied or rule disabled. | Disclosure missing when configured to `warn`. | Disclosure missing when configured to `block`. |

Path matching uses repo-relative paths, exact segment matches, and simple glob suffixes such as `.github/**` and `**/secrets/**`. Threshold units are USD, estimated tokens, file count, and changed LOC. Every policy result must include `configuredBy` as `default`, `config`, or `cli`.

Readiness and exit codes:

| Command | Pass / No Findings | Warn Findings | Block Findings | Parse / Runtime Error |
| --- | --- | --- | --- | --- |
| `token-blame` | `0` | `1` when drivers are present, preserving current behavior | Not applicable in MVP | `2` |
| `context-audit` | `0` | `0` by default for compatibility with current `audit`; P1 may add `--strict` | `1` only if future strict mode opts in | `2` |
| `audit` alias | Preserve current audit behavior | Preserve current audit behavior with deprecation note | Not applicable by default | `2` |
| `change-contract` | `0` | `0` by default and readiness `warn`; CI use can opt into `--strict` later | `1` when a policy is configured to `block` and fails | `2` |

Strict-mode blockers are opt-in and must be visible in the contract. Readiness `block` does not mean the tool prevented a git action; it means the generated contract says the branch should not proceed without human override.

### Security And Privacy Implementation

- Default operation is local-only. No command makes network calls, invokes `gh`, or sends artifact contents to a remote service unless the user explicitly sets `--github=read` or `--github=write` in a later integration phase.
- `github.mode` values are `off`, `read`, and `write`. MVP default is `off`. `read` may collect sanitized metadata in P1; `write` may publish sanitized comments/checks in P1+ only.
- Do not print or persist raw prompt bodies, full tool outputs, auth headers, cookies, API keys, bearer tokens, private keys, inline credentials, or expanded env secret values in default output, verbose output, artifacts, or GitHub payloads.
- Store redacted snippets only where evidence needs context. Snippets must pass through `src/core/redaction.ts` before rendering.
- Redact values matching common token, key, cookie, and authorization header patterns before writing artifacts.
- Never expand or persist secret values from env vars, MCP configs, GitHub CLI output, test output, or logs. Store only `credentialRef` names when a config references credentials.
- Treat shell, file write, network, browser, secrets, deploy, package publishing, and SCM mutation tools as sensitive categories.
- Require `.agent-cost-lab/` to be gitignored in generated project guidance. If artifact writing is requested and the output directory is inside a git repo but not ignored, emit a high-severity warning before writing; future strict mode may block.
- Create artifact directories with private local permissions where supported. Do not follow symlinks for artifact destinations. Reject output paths that resolve outside the requested output directory.
- When optional GitHub metadata is enabled in P1+, record the source command, sanitized payload fields, timeout, and failure mode without failing the local contract unless the user configured GitHub evidence as a blocker.

### Test Plan

| Area | Tests |
| --- | --- |
| CLI routing | `audit` alias, `context-audit`, `change-contract`, help text, unknown command errors. |
| Artifact writer | Directory creation, private permissions where supported, deterministic slug/hash/timestamp names, md/json selection, atomic writes, no overwrite surprises, path traversal rejection, symlink destination rejection, gitignore warning. |
| Token ingestion | Existing fixtures plus adapter-specific fixtures for each supported log shape. |
| Vendor snapshots | Local JSON snapshot, CSV/manual export fixture, window mismatch warning, provider mismatch warning, no-network invariant. |
| Context audit | Instruction source discovery, token estimation, MCP config parsing, config-only inventory confidence, schema unavailable warnings, sensitive tool classification, malicious tool-description fixture. |
| Bill of Tools | Server-only MCP config, embedded schema config, session-observed tool call, gateway export fixture, broad allowlist warning, remote MCP warning, credentialRef redaction. |
| Change contract | Git diff risk flags, linked session matching, no-log warning, explicit `--intent`, `--base`, `--usage-input`, `--session-id`, `--test-command`, `--test-status`, `--test-result-file`, security evidence, policy pass/warn/block collapse, missing evidence rendering. |
| Policy/readiness | Default no-config warnings, strict configured blockers, sensitive path match, large change thresholds, MCP schema threshold, budget threshold, readiness pass/warn/block fixtures, exit-code matrix. |
| GitHub/network | `--github=off` executes no network and no `gh` command; `--github=read`/`write` are rejected or stubbed until P1 implementation; failure modes are warnings unless configured otherwise. |
| Privacy | Redaction fixtures for API keys, auth headers, cookies, bearer tokens, private keys, inline MCP credentials, raw prompts, full tool outputs, command stderr/stdout, verbose JSON, artifacts, and GitHub payload subsets. |

Required Given/When/Then fixtures:

- Given malformed logs with one valid event, when `token-blame` runs, then it reports the valid event and emits parse warnings.
- Given a local vendor snapshot with a different usage window than the parsed logs, when `token-blame --vendor-snapshot` runs, then it emits reconciliation notes and a window-mismatch warning without calling a remote API.
- Given a repo with no usage logs, when `change-contract` runs, then it writes `linkedSessions=[]`, readiness `warn`, and a missing-log warning.
- Given `change-contract --test-command "npm test"` without `--test-status passed` or a passing result file, when the default policy runs, then `tests_required` warns because command text alone is not proof.
- Given a branch touching `.github/workflows/deploy.yml` without security evidence, when `change-contract` runs with default config, then it warns; with `security_evidence_required=block`, then readiness is `block` and exit code is `1`.
- Given an MCP config with no schemas, when `context-audit` runs, then Bill of Tools rows are `config_only` and include `schemaUnavailable`.
- Given a transcript containing an API key and a raw prompt, when any md/json output is rendered, then neither secret nor prompt body appears.
- Given default config and `--github=off`, when `change-contract` runs, then no `gh` command is invoked and CI/review evidence is `unknown` unless supplied locally.
- Given `.agent-cost-lab/` is not ignored, when artifact writing occurs, then the report includes a gitignore warning.

### Implementation Sequence

1. Add shared config, runtime schema helpers, redaction, artifact writer, and pricing modules.
2. Refactor `token-blame` minimally to expose reusable session summaries, `driversBySession`, sanitized metadata, and cost-confidence metadata while preserving existing command behavior.
3. Add `context-audit` as the public command and preserve `audit` plus no-command default behavior as compatibility aliases.
4. Implement Bill of Tools inventory inside `context-audit` with confidence levels and explicit unknowns.
5. Implement `change-contract v0` collectors, local evidence inputs, built-in policies, readiness collapse, redaction, and formatters.
6. Add tests and fixtures for every new command, report schema, privacy invariant, artifact invariant, and policy/readiness rule.

## Suggested Roadmap

MVP spans Milestones 1-3. Do not call the MVP complete until Milestone 3 is implemented and verified. Milestones 4-5 are post-MVP expansion.

### Milestone 1: Explain The Spend

- Normalize session logs.
- Improve token-blame output.
- Add waste categories.
- Add markdown report.
- Add shared pricing confidence and redaction.

### Milestone 2: Connect Spend To Work

- Add context startup audit.
- Add Bill of Tools inventory from local configs and session-observed tools.
- Link sessions to repo, branch, and local diff where inferable.
- Add failed/abandoned session classification.
- Add cost per local branch/task draft metrics.

### Milestone 3: Generate The Local AI Change Contract V0

- Generate contract markdown/JSON.
- Include local tests, user-supplied CI/review files when provided, changed files, risk flags, and evidence gaps.
- Add repo policy config.
- Add pass/warn/block readiness.
- Keep GitHub mode `off` by default and do not publish or fetch remote metadata.

### Milestone 4: Integrate With Review Flow (Post-MVP)

- GitHub read mode for PR metadata, CI status, failed jobs, and review threads.
- GitHub write mode for PR comments/check summaries.
- Risk-tiered contract depth.
- Team dashboard export.

### Milestone 5: Govern And Optimize (Post-MVP)

- Optional policy approvals for sensitive tools.
- MCP gateway integrations.
- OpenTelemetry/export support.
- Model-routing and budget recommendations from historical outcomes.

## Risks And Open Questions

- Log availability varies widely across tools. The ingestion layer must degrade gracefully.
- Vendor usage meters may remain partially opaque; MVP reconciliation depends on user-supplied snapshots and must not claim impossible precision.
- Cost estimates require model pricing data, which changes over time; stale catalogs must warn.
- Tool/MCP schema access may require parsing multiple config formats, and many configs expose only server-level data.
- PR readiness can become noisy if policies are too strict. Defaults should start as warnings.
- Enterprise buyers may ask for hosted dashboards early, but local-first trust is a key differentiator.
- Security claims must stay evidence-based and avoid overpromising.
- Local artifacts can accidentally expose sensitive data if redaction, private permissions, and gitignore warnings regress.
- The repo currently uses JS-compatible `.ts` copied to `.js`; adding TypeScript syntax without a compiler would break builds.

## Decision

Proceed with Agent Cost Lab as a local-first cost, context, and readiness layer for AI coding agents. The strongest wedge is the AI Change Contract: a concrete artifact that turns raw token usage and scattered workflow evidence into a merge-readiness decision.
