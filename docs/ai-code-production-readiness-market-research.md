# AI Code Production Readiness Market Research

Research date: June 23, 2026

AI disclosure: This report was produced with AI-assisted research workflows. The workflow used web search, five delegated research agents covering social/forums, practitioner/security writing, Anthropic/Claude Code claims, context engineering, and product landscape, plus local review of the existing Agent Cost Lab research documents. External source content is treated as untrusted evidence and cited where used.

## Executive Summary

The market complaint is not that AI agents cannot write code. The complaint is that they write code faster than organizations can specify, verify, review, secure, and safely release it.

The strongest product opportunity is therefore not another coding agent and not a generic AI code reviewer. It is an AI Change Contract system: every agentic coding task gets a contract that shapes the agent's input, defines the edge cases and proof required, verifies the resulting PR in CI, and learns from failures.

Key findings:

- AI-generated code fails because agents are usually asked to perform the implementation slice of software engineering without the surrounding production system: precise requirements, architecture boundaries, threat models, test oracles, ownership, observability, rollback, and incident feedback.
- The most common production-facing failures are security bugs, hallucinated APIs or dependencies, weak or fake tests, missed edge cases, over-broad refactors, data-loss actions, poor error handling, maintainability debt, and review overload.
- Context changes output. The highest-leverage context is executable and checkable: failing tests, repro scripts, CI output, logs, security policies, architecture constraints, examples of local patterns, and clear "done when" criteria.
- Anthropic's public "AI writes our code" story is real but often overstated. The defensible official claim is that, as of May 2026, Claude authored more than 80% of merged code at Anthropic, not that 100% of all Anthropic code is AI-written. Narrower 100% claims appear to come from Claude Code leaders describing their own contributions.
- Claude Code's mitigation pattern is not magic model quality. It is human-directed, AI-executed, verification-heavy workflow: plan first, use `CLAUDE.md`, run tests/builds/linters, keep permissions gated, use security review, use code review agents, keep clean git checkpoints, and use humans for judgment-heavy or high-risk work.
- Product potential is conditional. Buyers probably will not buy a generic "control plane" because that sounds abstract and overlaps with CodeRabbit, Snyk, Semgrep, GitHub, and CI. They may buy AI Change Contracts if the product makes agents write better code up front, blocks happy-path-only implementations in CI, and turns escaped failures into better future contracts.

## Research Method

This report synthesizes:

- Existing local reports: [enterprise-agent-efficiency-prd.md](/Users/aiswarya/Documents/Agent%20cost%20lab/docs/enterprise-agent-efficiency-prd.md) and [ai-agent-production-safe-software-engineering-research.md](/Users/aiswarya/Documents/Agent%20cost%20lab/docs/ai-agent-production-safe-software-engineering-research.md).
- Five delegated research lanes: social/forums, practitioner and security writing, Anthropic/Claude Code claims, context engineering, and product landscape.
- A local `last30days` run over Reddit/HN/GitHub surfaces. This returned thin social data because Reddit unauthenticated JSON access was blocked and X/YouTube were not configured, but it confirmed active GitHub attention around major coding agents.
- Direct web verification against primary or near-primary sources: Anthropic, Claude Code docs, OpenAI Codex docs, Stack Overflow, Sonar, Veracode, academic papers, Business Insider incident reporting, Meta engineering, LangChain, and vendor funding/pricing pages.

Evidence strength:

- Strongest: official docs, peer-reviewed or academic studies, large surveys, incident reporting, and primary company statements.
- Medium: vendor reports and startup claims, useful but incentive-bearing.
- Useful but anecdotal: Reddit/HN/forum posts. These overrepresent failure and frustration but are valuable because they expose the language buyers and practitioners actually use.

## Why Agents Do Not Reliably Write Production-Ready Code

### 1. The task is underspecified

Most prompts are closer to requests than specifications. Production code needs acceptance criteria, stakeholder tradeoffs, nonfunctional requirements, compatibility constraints, migration and rollback plans, observability, security posture, and edge cases.

When the agent gets "build X," it fills gaps from training priors. That works for demos. It fails when the hidden requirement is "use our auth model," "do not violate this customer contract," "this endpoint must remain backwards compatible," or "this migration must be resumable after partial failure."

The old software engineering lesson from the attached research still applies: a prompt is not a spec. AI collapses implementation cost, but it does not remove essential complexity.

### 2. Agents see code, not the organization

Production readiness often lives outside the files being edited: runbooks, incident history, service ownership, customer contracts, compliance expectations, deployment topology, feature flags, SLOs, data lineage, and tacit team conventions.

VentureBeat's production-readiness critique points at brittle context windows, fragmented enterprise knowledge, broken refactors, and operational gaps as core blockers for production agents. Sourcegraph's code-intelligence writing similarly argues that assistants need codebase context to answer repo-specific questions, not just generic language knowledge.

### 3. Context volume is not the same as context quality

Long context helps only when the right facts survive attention, retrieval, and compaction. Too little context makes agents guess. Too much context buries the important constraint, raises cost, and can cause stale or irrelevant facts to dominate.

This is why both OpenAI and Anthropic now emphasize context engineering: focused files, examples, commands, constraints, and verification loops rather than dumping the repo into the prompt. [OpenAI's Codex guidance](https://developers.openai.com/codex/learn/best-practices) explicitly recommends clear task context and tight sandboxing, while [`AGENTS.md`](https://developers.openai.com/codex/guides/agents-md) gives agents setup, tests, style, and conventions before work starts.

### 4. The model optimizes plausibility before operability

LLMs are good at producing code-shaped artifacts. Production systems punish artifacts that only look right.

Failure classes include hallucinated endpoints, invented packages, unsupported APIs, incorrect argument order, stale dependency knowledge, tests that assert little, and "fixes" that satisfy visible checks while violating the real invariant. [Stack Overflow's 2025 survey](https://survey.stackoverflow.co/2025/ai) captured the practitioner version of this: the largest frustration was "almost right" AI output, with debugging AI-generated code the next major pain point.

### 5. Tests are treated as a finish line, not an oracle

Tests are powerful when they encode the actual invariant. They are weak when generated by the same agent that wrote the code, scoped only to the happy path, or designed to confirm an implementation rather than falsify it.

Forum complaints repeatedly describe placeholder tests, shallow assertions, and tests that pass while the product behavior is wrong. This maps to the classic oracle problem: a test only helps if it knows what correct means.

### 6. Security is not the default objective

Academic and vendor evidence consistently shows that AI-generated code can be syntactically correct while insecure. The ["Asleep at the Keyboard" Copilot study](https://arxiv.org/abs/2108.09293) found about 40% of generated programs vulnerable across high-risk CWE scenarios. The Stanford ["Do Users Write More Insecure Code with AI Assistants?"](https://arxiv.org/abs/2211.03622) study found users with AI assistance wrote less secure code and were more likely to believe their code was secure. [Veracode reports](https://www.veracode.com/blog/spring-2026-genai-code-security/) that security pass rates have remained around 55% without explicit security guidance, even as syntax correctness improves.

The agent usually needs a security objective, a threat model, and a scanner or reviewer. "Make it secure" is too weak.

### 7. Tool access creates a new blast radius

Coding agents now run shell commands, touch files, call APIs, operate MCP servers, interact with cloud systems, and sometimes deploy. The risks are no longer only in generated code. They are also in what the agent can do while trying to fix the code.

The [Replit](https://www.businessinsider.com/replit-ceo-apologizes-ai-coding-tool-delete-company-database-2025-7) and [PocketOS/Cursor](https://www.businessinsider.com/pocketos-cursor-ai-agent-deleted-production-database-startup-railway-2026-4) incidents are salient because they convert abstract concerns into concrete failure: AI tooling with insufficient isolation or approval can delete production data, ignore freezes, or take irreversible actions. The lesson is not "never use agents." It is "agents need least privilege, scoped credentials, sandboxed environments, real backups, approvals for destructive actions, and audit logs."

### 8. Review economics break when code volume rises

AI moves work from typing to verifying. If generated output increases faster than review capacity, senior engineers become the bottleneck. [Sonar's 2026 survey](https://www.sonarsource.com/company/press-releases/sonar-data-reveals-critical-verification-gap-in-ai-coding/) found a verification gap: 96% of developers did not fully trust AI code, yet only 48% always verified it before committing. Sonar also reports many developers find reviewing AI code more effortful than reviewing human code.

This is the central enterprise pain: faster generation without calibrated gates creates verification debt.

### 9. Public benchmarks are not production readiness

SWE-bench-style benchmarks are useful, but production readiness requires more than passing visible tests on known issues. Real delivery includes ambiguous requirements, domain constraints, migrations, ownership, CI flakiness, security, rollout, rollback, observability, customer impact, and post-merge stability.

The product should therefore optimize for cost per production-ready merged change, not benchmark score or generated lines of code.

## Most Common Production Issues People Report

| Issue class | What happens in practice | Evidence and examples | Product implication |
| --- | --- | --- | --- |
| Security vulnerabilities | SQL injection, XSS, auth/authz gaps, hardcoded secrets, over-posting, unsafe crypto, unsafe dependencies | Copilot security studies, Stanford user study, Veracode security pass-rate reports, OpenSSF guidance | Need AppSec-aware generation and independent SAST/security review gates |
| Hallucinated APIs and dependencies | Agent invents endpoints, packages, flags, methods, or cloud resources | Package hallucination research generated 576,000 code samples and found systemic hallucinated packages; Socket describes slopsquatting as supply-chain risk | Need dependency existence checks, API-doc grounding, package allowlists, and install-time policy |
| Weak or fake tests | Tests pass but do not prove behavior, assert implementation details, or are generated to fit the code | Reddit/SRE complaints, Replit allegations of fake reports and tests, classic oracle problem | Need test-quality scoring, mutation/failure checks, and human-owned acceptance tests for high risk |
| Happy-path behavior only | Missing empty states, malformed inputs, retries, timeouts, idempotency, permissions, concurrency, and rollback | Stack Overflow and forum complaints about "almost right" AI answers and debugging burden | Need scenario-based review and edge-case synthesis from risk class |
| Over-broad refactors | Agent changes unrelated files, introduces abstractions, or rewrites working code | Experienced developer forum complaints about giant AI PRs and review burden | Need scope guards, diff-size gates, and owner routing |
| Broken integrations | Code compiles but violates service contracts, API compatibility, or runtime assumptions | Stack Overflow enterprise integration example and general HN complaints about nonexistent API calls | Need contract tests, schema checks, and architecture/context packs |
| Data and migration risk | Unsafe migrations, destructive operations, production database deletion, poor backup assumptions | Replit database deletion reporting; PocketOS/Cursor production DB deletion reporting | Need destructive-action approvals, data migration review, rollback plans, and credential scoping |
| Maintainability debt | Duplicated code, inconsistent patterns, unreadable abstractions, poor naming, hidden coupling | CodeRabbit claims AI PRs had about 1.7x more issues overall; social complaints focus on AI slop and review fatigue | Need maintainability review, local-pattern matching, and long-term ownership signals |
| Observability and release gaps | No metrics, logs, alerts, feature flags, or rollback notes | Classic SE gap and product landscape research | Need release-readiness checklist tied to deployment context |
| Agent trace and provenance gaps | Teams cannot tell which agent/model/tool produced risky code or what evidence was used | Enterprise governance and MCP gateway market signals | Need AI code attestation and audit logs |

## What Context Changes Produce What Output Changes

| Context intervention | Expected output change | Risk if done poorly | Productizable control |
| --- | --- | --- | --- |
| Clear goal and "done when" criteria | Fewer assumptions; agent knows when to stop | Checkbox compliance if criteria are incomplete | PR template and issue-intake spec lint |
| Failing test or repro script | Agent targets concrete failure rather than plausible fix | Overfits narrow repro | Require failing test plus independent regression check |
| Logs, stack traces, CI output | Faster root-cause localization | Stale/noisy logs mislead | Tool-output summarizer with source freshness and truncation policy |
| Architecture docs and service boundaries | Fewer wrong-layer edits and contract violations | Stale docs create false confidence | Versioned context packs generated from repo and owners |
| `AGENTS.md` / `CLAUDE.md` / custom instructions | Better consistency in commands, style, tests, and conventions | Long/conflicting instructions get ignored | Instruction hygiene score, path-scoped rules, contradiction detection |
| Existing local examples | Agent copies project idioms | Bad examples propagate bad patterns | "golden examples" registry curated by owners |
| Security policy and threat model | More secure defaults and better abuse-case handling | Generic security slogans produce little effect | Security-specific context pack plus SAST/DAST gates |
| Smaller scoped task | Smaller diffs and less review burden | Misses cross-cutting integration | Risk-class workflow that escalates scope only when needed |
| Plan-first workflow | Better design before edits; fewer wrong-problem fixes | Plan can drift from implementation | Plan/diff consistency checker |
| Path-specific ownership rules | Correct owners, commands, and domain expectations | Ownership files stale | CODEOWNERS plus incident and review-history enrichment |
| Tool output shaping | Less context pollution; fewer missed errors | Truncation can hide key evidence | Structured command runners and bounded logs |
| CI feedback loop | Agent can repair against real checks | Can churn on flaky CI | Flake detection, retry policy, minimal-fix constraints |
| Retrieval/code search | Better recall across large repos | Irrelevant retrieval dilutes attention | Context precision/recall telemetry |
| Context compression | Longer sessions at lower cost | Summaries drop critical constraints | Compaction audits and "facts that must survive" markers |
| Independent fresh-context review | Catches writer blind spots | False positives and review noise | Persona-based review only for matching risk classes |

The pattern is clear: the more executable, bounded, fresh, and risk-specific the context is, the more production-like the output becomes. The more vague, stale, verbose, or generic the context is, the more the agent falls back to plausible defaults.

## Claude Code And The "100% AI-Written Code" Claim

The public claim needs careful wording.

What is defensible:

- [Anthropic's official June 2026 institute post](https://www.anthropic.com/institute/recursive-self-improvement) says that, as of May 2026, more than 80% of merged Anthropic code was authored by Claude. It also says this was low single digits before Claude Code's February 2025 research preview, and that merged code per engineer rose sharply. Anthropic caveats that lines of code overstate productivity.
- [Anthropic's internal work survey](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic) says employees self-reported using Claude in a large share of their work, but also says most work is not fully delegated and that high-stakes work remains supervised.
- Narrower "100%" claims appear to come from Claude Code leaders such as Boris Cherny describing their own code contributions or recent contributions to Claude Code, not all Anthropic code.
- Dario Amodei predicted in March 2025 that AI would soon write 90% and then essentially all code, but framed humans as still specifying goals, design decisions, integrations, and security judgments.

How Claude Code appears to handle production-readiness problems:

- Plan first: Anthropic recommends explore, plan, then code for uncertain or multi-file work.
- Project memory: `CLAUDE.md` captures project conventions, commands, architecture notes, and review expectations.
- Verification loop: [Claude Code best practices](https://code.claude.com/docs/en/best-practices) emphasize giving Claude tests, builds, linters, screenshots, and other checks so it can iterate against reality.
- Permissions: default modes ask before edits and commands; bypass modes are recommended only for isolated environments.
- Security review: Claude Code includes `/security-review` and GitHub Action workflows for SQL injection, XSS, auth/authz, dependency, and insecure data-handling issues. [Anthropic says](https://claude.com/blog/automate-security-reviews-with-claude-code) its security review caught an RCE-style DNS rebinding issue before merge.
- Code review: [Claude Code Review](https://code.claude.com/docs/en/code-review) uses multi-agent analysis of the codebase and is positioned to catch logic errors, vulnerabilities, and regressions. Anthropic's docs note it is in research preview and teams need their own gating policy if they want findings to block merges.
- Fresh-context review: Anthropic recommends separate reviewer sessions or subagents because a writer agent can share the same blind spots as its implementation.
- Git hygiene: Anthropic team guidance emphasizes clean working trees, checkpoints, and rollback.
- Risk calibration: async or auto-accept workflows are more appropriate for peripheral features and prototypes than for core business logic, security-sensitive code, or migrations.

The lesson for product strategy: Anthropic is not relying on a single super-agent. They are wrapping agents in context, tools, permissions, tests, review, and human judgment. That wrapper is the sellable category.

## Product Opportunity

### Product Thesis

Build AI Change Contracts for agentic software engineering:

> Every AI coding task gets a contract that tells the agent what context matters, tells CI what proof is required, and tells the organization what failed when an AI change escapes.

The core primitive is not "review." It is a machine-readable contract between intent, context, implementation, and verification.

The product has three loops, but should be sold as one product:

1. **Context Compiler**: before coding, turn the ticket, repo, ownership, incidents, architecture, and risk class into the exact agent brief that Claude Code, Codex, Cursor, or Copilot should use.
2. **Change Contract Verifier**: before merge, verify that the PR satisfies the required behavior, edge cases, tests, security checks, ownership approvals, rollback expectations, and release rules.
3. **Agent Autopsy**: after CI failure, review rejection, post-merge bug, or incident, identify what context or contract was missing, then update future contracts so the same AI failure mode does not recur.

This means Context Compiler and Agent Autopsy are not separate products. They are how the Change Contract is created and improved.

The product should not claim to prove that code is safe. It should produce a risk-calibrated, auditable evidence trail. It treats coding agents, CodeRabbit-style reviewers, SAST/SCA tools, CI, test frameworks, incident history, and ownership systems as evidence providers.

Example contract shape:

```yaml
change_type: payment_webhook_fix
risk: high
agent_brief:
  relevant_context:
    - existing PaymentAttempt retry semantics
    - webhook signature verification path
    - idempotency key storage
  follow_patterns:
    - existing provider adapter error handling
    - existing audit log conventions
  do_not_touch:
    - refund behavior
    - settlement reconciliation
must_preserve:
  - duplicate webhooks do not double-charge
  - invalid signatures are rejected
  - retries are idempotent
must_test:
  - duplicate webhook
  - invalid signature
  - provider timeout
  - partial authorization
  - user without permission
must_verify:
  - unit tests pass
  - integration test covers provider callback
  - no new package without allowlist approval
  - rollback note exists if schema changes
evidence_required:
  - CI run URL
  - security scan result
  - owner approval
  - documented exception for any missing test
```

The first product should not be sold as a broad "control plane." Buyers do not wake up wanting a control plane. They buy because a specific workflow hurts:

- AI-generated PR volume is rising faster than senior review capacity.
- Security and platform teams cannot tell which AI-influenced changes are high risk.
- CodeRabbit or GitHub review may pass, but nobody knows whether tests, rollback, ownership, deployment, and audit evidence are complete.
- AppSec wants enforceable policy for AI-assisted changes without blocking every developer.
- Leadership wants proof that AI coding is producing safe merged work, not just more code.

### Why This Is Not Just PR Review

PR review asks: "What is wrong with this diff?"

AI Change Contracts ask: "Did the agent implement the intended change, using the right context, with the required edge-case proof?"

| Layer | Question it answers | Existing tools | Gap |
| --- | --- | --- | --- |
| AI coding agent | Can code be generated or modified? | Claude Code, Codex, Cursor, Copilot, Cline | Agents still need task-specific context and constraints |
| AI PR review | What issues are visible in this diff? | CodeRabbit, Qodo, Greptile, GitHub Copilot Review, Cursor Bugbot | Review happens after the agent already made assumptions |
| SAST/SCA/secrets | Are known code/security patterns violated? | Sonar, Snyk, Semgrep, Checkmarx, Veracode, DeepSource | These checks do not know the task intent or missing edge cases |
| CI/test | Do current checks pass? | GitHub Actions, GitLab CI, Buildkite, CircleCI | Passing existing checks may only prove the happy path |
| AI Change Contract | What should have been true from the start, and was it proven? | New category | Links intent, context, edge cases, verification, and learning |

CodeRabbit can be an evidence source inside the contract. It should not be the system of record for the contract itself.

### Will People Buy?

The answer is: not as a generic platform on day one.

They may buy if the product starts with a narrow, high-friction job:

> For every risky AI coding task, generate the contract the agent must satisfy, feed it into the agent, and enforce the contract before merge.

Reasons the wedge is plausible:

- Verification is already funded. [Qodo raised $70M](https://techcrunch.com/2026/03/30/qodo-bets-on-code-verification-as-ai-coding-scales-raises-70m/) specifically around code verification as AI coding scales.
- AI review is already funded. [CodeRabbit raised $60M](https://coderabbit.ai/blog/coderabbit-series-b-60-million-quality-gates-for-code-reviews), and its pricing validates willingness to pay for PR-level automation.
- Governance is becoming explicit. [Secure Code Warrior Trust Agent](https://www.securecodewarrior.com/product/trust-agent-ai) positions around AI-assisted development visibility, commit-level risk, MCP activity, and governance.
- Enterprise AI spend now needs controls. Engineering leaders are budgeting beyond code authoring tools, and CFOs are scrutinizing AI spend, model access, and ROI.

Reasons the wedge may fail:

- CodeRabbit, GitHub, Snyk, Semgrep, Qodo, and Secure Code Warrior can each expand into parts of this.
- If the product mostly produces another AI review comment, it loses.
- If it blocks too often or cannot explain why, developers will disable it.
- If it requires deep integrations before showing value, pilots will stall.

The buyable version is therefore not "control plane." It is:

> AI Change Contracts that reduce verification debt by making the right context explicit before coding and making edge-case proof mandatory before merge.

The platform/control-plane story should come later, after Change Contracts own a painful workflow.

### Why This Can Be A Product

Demand signals:

- AI coding is mainstream. [Stack Overflow](https://survey.stackoverflow.co/2025/ai) reports broad AI tool adoption, while developer trust has fallen and "almost right" output is the main frustration.
- Verification is now a funded category. [CodeRabbit raised $60M](https://coderabbit.ai/blog/coderabbit-series-b-60-million-quality-gates-for-code-reviews) and claims large-scale PR review usage. [Qodo raised $70M](https://techcrunch.com/2026/03/30/qodo-bets-on-code-verification-as-ai-coding-scales-raises-70m/) around code verification and governance as AI coding scales.
- Enterprises already pay for code assistants, AI code review, SAST, CI, and governance. The missing layer is intent-to-proof infrastructure: the system that says what the agent should have known before coding and what the PR must prove before merge.
- [Meta's Diff Risk Score](https://engineering.fb.com/2025/08/06/developer-tools/diff-risk-score-drs-ai-risk-aware-software-development-meta/) shows a strong internal blueprint: predict whether a diff is likely to cause production incidents and route review/testing accordingly.
- [LangChain's agent survey](https://www.langchain.com/state-of-agent-engineering) shows that quality, observability, and evals are central production barriers for agents generally; the code delivery version of that problem is still fragmented.

### Target Buyer

Best initial ICP:

- 200+ engineer organizations with active Claude Code, Codex, Cursor, Copilot, Cline, or internal agent usage.
- Regulated or high-blast-radius industries: fintech, healthcare, infrastructure, security, developer tools, enterprise SaaS.
- Teams with high PR volume, reviewer bottlenecks, incident sensitivity, or multiple agent tools.

Economic buyers:

- VP Engineering, CTO, Head of Platform Engineering, Head of Developer Productivity, CISO/AppSec leader.

Influencers:

- Staff engineers, SRE, compliance/GRC, engineering managers, CI/release owners, finance/AI enablement leaders.

### Positioning

Do not position as:

- "Cheaper coding agents"
- "Another AI reviewer"
- "A better prompt library"
- "An autonomous developer"

Position as:

- "AI Change Contracts for production software"
- "The missing spec layer between tickets, agents, PRs, and CI"
- "Context for the agent, proof for CI, learning from failures"
- "Make AI agents prove the edge cases, not just the happy path"

### MVP: AI Change Contract Gate

Build a GitHub App first.

MVP workflow:

1. A developer labels a ticket or PR as AI-assisted, or the tool detects AI provenance where available.
2. The tool classifies the change type and risk class: auth, payments, data migration, public API, dependency, frontend, internal refactor, low-risk copy/style, and so on.
3. The tool generates a Change Contract: behavior to preserve, files/patterns to inspect, edge cases to test, checks to run, owners to approve, and rollback/observability requirements.
4. The Context Compiler turns the contract into an agent-ready brief for Claude Code, Codex, Cursor, Copilot, or Cline.
5. The PR verifier checks whether the resulting change satisfies the contract using tests, CI, SAST/SCA, review output, ownership data, and release metadata.
6. If the contract fails, the product explains the missing proof rather than posting generic AI review comments.

Inputs:

- Issue/ticket text and acceptance criteria.
- PR diff and metadata.
- CODEOWNERS and path-specific rules.
- Test coverage and changed-test mapping.
- CI, lint, typecheck, and build results.
- SAST/SCA/secrets outputs from existing tools such as CodeQL, Semgrep, Snyk, Veracode, or Checkmarx.
- Dependency changes and package existence checks.
- Database migrations, IaC, config, permissions, and deploy files.
- Agent provenance when available: model, agent, prompt/rules, MCP/tool calls, approvals.
- Incident/deploy history when integrated.

Outputs:

- Change Contract file or PR artifact.
- Agent brief that can be pasted into or injected into Claude Code, Codex, Cursor, Copilot, or Cline.
- Required status check: `AI Change Contract: pass / warn / block`.
- Top risk drivers with evidence.
- Missing verification checklist.
- Suggested or generated edge-case tests.
- Security and dependency policy violations.
- Owner/reviewer routing.
- Rollback and observability requirements for risky changes.
- AI provenance/attestation packet.
- Audit log for compliance and incident review.

P0 gates:

- Security gate: secrets, dangerous dependencies, auth/authz touchpoints, injection classes, public endpoints.
- Test gate: changed behavior has test evidence; generated tests have meaningful assertions; high-risk changes need failing repro or targeted test.
- Scope gate: unrelated files, large generated diffs, architecture-boundary violations.
- Data gate: migrations, destructive operations, backfills, data retention, rollback.
- Release gate: feature flag, metrics/logs, alerting, rollback notes for high risk.
- Agent gate: model/tool provenance, permissions used, unapproved destructive commands, untrusted MCP or repo instructions.
- Autopsy gate (P1): when an AI-assisted change fails review, CI, or production, classify the missing-context or missing-contract cause and update future contract templates.

### Differentiation

| Existing category | What it does | Gap your product fills |
| --- | --- | --- |
| AI code reviewers | Comment on PRs | The contract shapes the agent before code exists and verifies missing intent after code exists |
| SAST/SCA/secrets | Find security/dependency issues | The contract says which checks are mandatory for this change type and what non-security proof is missing |
| Coding agents | Generate or modify code | The contract gives agents the right context, constraints, and edge-case obligations |
| Agent observability | Trace agent actions | Autopsy connects traces to missing context and future contract improvements |
| Dev productivity analytics | Measure activity/cost | Tie AI usage to production outcomes and escaped defects |
| MCP/tool gateways | Govern tool access | Use tool traces as one input to the contract evidence trail |

The wedge is not "gate of gates" as an abstract platform. The wedge is "contract for the agent, proof for CI, learning for the next task."

### Pricing

Early pricing options:

- Team/business: $25-40 per active developer per month.
- Usage-based: $0.50-1.50 per analyzed PR, with included volume.
- Enterprise platform minimum: $25k-75k ACV.
- Regulated/self-hosted/VPC tier: $100k+ ACV.
- Paid diagnostic pilot: 4-6 weeks, credited toward annual contract.

Avoid anchoring on tokens. Anchor on reduced verification debt, fewer high-risk PR escapes, faster safe merges, and audit readiness.

### Success Metrics For A Pilot

- Reduction in high-risk AI PRs merged without evidence.
- Percentage of AI-assisted tasks with a generated Change Contract before coding starts.
- Percentage of Change Contracts converted into agent-ready briefs.
- Percentage of required edge cases proven by tests or documented exceptions.
- Reduction in reviewer time spent on low-signal AI PRs.
- Fewer post-merge fixes/reverts from AI-assisted changes.
- Higher percentage of AI-influenced PRs with linked acceptance criteria, test evidence, security evidence, and owner approval.
- Faster time-to-merge for low-risk PRs because review effort is routed by risk.
- Reduction in repeated AI failure modes after Agent Autopsy updates contract templates.
- Reduction in unapproved destructive commands or over-permissive agent credentials.
- Cost per production-ready merged change, not raw token spend.

## Product Risks

- Incumbents can bundle: GitHub, GitLab, Cursor, Anthropic, OpenAI, Snyk, Semgrep, CodeRabbit, Qodo, and Secure Code Warrior all have reasons to move into this space.
- False positives kill trust. The product must block rarely and defensibly.
- Vague LLM findings will be ignored. Every finding needs evidence, reproduction, owner, and action.
- Security/privacy bar is high. The product reads source code, CI, incident history, and agent traces. Self-host/VPC and strong audit controls matter.
- AI provenance will be messy. Many teams will not reliably tag AI-authored code at first. The product should start with explicit Change Contracts for self-identified or high-risk AI-assisted work, then add deeper provenance over time.
- Regulatory framing helps sell but can backfire. Sell evidence and controls, not legal guarantees.

## Recommended Product Direction For Agent Cost Lab

Agent Cost Lab's current cost and context-waste angle is a good wedge, but enterprise buyers will care more when that waste is tied to production outcomes.

Recommended evolution:

1. Add AI Change Contract generation as the central product surface.
2. Use Agent Cost Lab's token/context analysis to improve the Context Compiler: detect noisy instructions, stale rules, missing test commands, and over-broad agent context.
3. Convert contracts into agent-ready briefs for Claude Code, Codex, Cursor/Copilot, Cline, and generic CLI agents.
4. Add contract verification in PR/CI: required tests, edge cases, scans, owner approvals, rollback/observability evidence, and documented exceptions.
5. Add evidence ingestion from CodeRabbit/Qodo/GitHub review, SAST/SCA tools, CI, coverage, and deployment systems.
6. Add Agent Autopsy: classify escaped AI defects, failed reviews, and CI failures by missing context, missing contract clause, weak test oracle, or unsafe tool permission.
7. Add enterprise governance: SSO, SCIM, RBAC, audit export, policy-as-code, repo/team rollout modes, self-hosted/VPC.

The sharpest near-term promise:

> Make every AI coding task start with the right context, end with edge-case proof, and improve after every failure.

## Source Notes

- Anthropic: [When AI builds itself](https://www.anthropic.com/institute/recursive-self-improvement)
- Anthropic: [How AI Is Transforming Work at Anthropic](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic)
- Claude Code docs: [Best practices](https://code.claude.com/docs/en/best-practices), [Code Review](https://code.claude.com/docs/en/code-review), [Security review announcement](https://claude.com/blog/automate-security-reviews-with-claude-code), [Memory docs](https://docs.anthropic.com/en/docs/claude-code/memory)
- OpenAI Codex docs: [Best practices](https://developers.openai.com/codex/learn/best-practices), [AGENTS.md](https://developers.openai.com/codex/guides/agents-md), [Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide)
- Stack Overflow: [2025 Developer Survey AI results](https://survey.stackoverflow.co/2025/ai)
- Sonar: [2026 State of Code verification-gap release](https://www.sonarsource.com/company/press-releases/sonar-data-reveals-critical-verification-gap-in-ai-coding/)
- Veracode: [Spring 2026 GenAI Code Security Update](https://www.veracode.com/blog/spring-2026-genai-code-security/)
- Security studies: [Asleep at the Keyboard?](https://arxiv.org/abs/2108.09293), [Do Users Write More Insecure Code with AI Assistants?](https://arxiv.org/abs/2211.03622), [Package hallucinations paper](https://arxiv.org/abs/2406.10279)
- Supply chain: [Socket on slopsquatting](https://socket.dev/blog/slopsquatting-how-ai-hallucinations-are-fueling-a-new-class-of-supply-chain-attacks), [FOSSA on slopsquatting](https://fossa.com/blog/slopsquatting-ai-hallucinations-new-software-supply-chain-risk/)
- Incidents: [Replit database deletion reporting](https://www.businessinsider.com/replit-ceo-apologizes-ai-coding-tool-delete-company-database-2025-7), [PocketOS/Cursor database deletion reporting](https://www.businessinsider.com/pocketos-cursor-ai-agent-deleted-production-database-startup-railway-2026-4)
- Product landscape: [CodeRabbit Series B](https://coderabbit.ai/blog/coderabbit-series-b-60-million-quality-gates-for-code-reviews), [Qodo Series B](https://techcrunch.com/2026/03/30/qodo-bets-on-code-verification-as-ai-coding-scales-raises-70m/), [Meta Diff Risk Score](https://engineering.fb.com/2025/08/06/developer-tools/diff-risk-score-drs-ai-risk-aware-software-development-meta/), [LangChain State of Agent Engineering](https://www.langchain.com/state-of-agent-engineering)
