# What Classic Software Engineering Knew That AI Coding Agent Workflows Are Missing

Date: 2026-06-23

AI disclosure: This document was produced with AI-assisted research tools. The workflow included literature search, source verification against primary or near-primary records, cross-source synthesis, and final drafting. Claims are tied to the cited sources where possible.

## Abstract

The core gap in AI coding-agent use is not that agents fail to write code. They do write code. The gap is that most agent workflows ask a stochastic generator to behave like a production engineering organization without giving it the organization: requirements discipline, architectural boundaries, design rationale, staged risk reduction, independent inspection, test oracle design, defect classification, measurement, and release feedback loops.

Classic software engineering, especially work from the 1980s and 1990s, did not assume that good engineers were good because they typed correct code. It treated good engineering as a socio-technical cycle: make intent explicit, reduce risk early, hide volatile decisions, inspect from multiple perspectives, use tests and static reading together, measure defects as process signals, and continuously improve the system that produces the code. The best engineers internalize that cycle. The best reviewers externalize it.

AI coding agents are currently used too often at the "implementation" slice of the cycle. This document argues that production-safe AI coding needs an agentic software engineering cycle, not just better prompts:

1. Requirement and risk intake before code.
2. Architecture and context selection before edit.
3. Rationale and traceability during design.
4. Small, inspectable increments during implementation.
5. Static reading plus executable testing after implementation.
6. Independent, scenario-based, perspective-specific review.
7. Release readiness checks for observability, rollback, and migration safety.
8. Defect taxonomy and process learning after every escape.

## Research Method

Scope:

- Classic software engineering papers and books, emphasizing the 1980s and 1990s.
- Foundational pre-1980 work was included only where it shaped the 1980s/1990s literature directly, for example Parnas on information hiding and Fagan on inspection.
- Modern AI coding-agent evidence from 2023-2026 was used to connect classic principles to current failure modes.

Search surfaces:

- ACM Digital Library, IEEE Xplore/Computer Society records, Springer, arXiv, OpenReview, official benchmark pages, author PDFs, institutional repositories, and SEI/IBM/CMU/NASA-related pages.

Inclusion criteria:

- The source had to teach a reusable production-safety principle: requirements, design, architecture, process, review, testing, safety, measurement, or human expertise.
- The source needed a verifiable DOI, official page, author PDF, institutional repository page, or stable benchmark/project page.
- For AI sources, preference was given to primary papers, official benchmark pages, or official audit reports.

Limitations:

- This is a broad integrative review, not a PRISMA systematic review.
- Some sources were verified from abstracts, DOI metadata, institutional PDFs, and secondary index pages rather than full publisher access.
- Several "papers" below are books, encyclopedia chapters, or technical reports because they were historically important to software engineering practice.

## The Thesis In One Page

Classic software engineering assumed that high-quality code is an emergent property of a disciplined production system. Modern AI-agent usage often assumes quality can be coaxed out of a model at the end of the pipeline.

That mismatch creates recurring failure modes:

- Agents implement before requirements are testable.
- Agents retrieve large context but do not know which context matters.
- Agents generate plausible APIs, dependencies, and tests without provenance.
- Agents overfit visible tests and miss intent.
- Agents produce diffs with little design rationale, making review expensive.
- Agents are reviewed generically, not through risk-specific perspectives.
- Organizations measure throughput and benchmark scores but not escaped defects, rollback rate, review rework, or defect class recurrence.
- Benchmark scores are confused with production readiness, even when benchmarks are contaminated, underspecified, or test-biased.

The missing principle is not "humans in the loop." That phrase is too weak. Classic SE says the loop itself must be engineered.

## The Missing Principles

### 1. Specification Is A Production Artifact, Not A Prompt

The old literature separates requirements, specifications, design rationale, and code because each artifact serves a different review purpose. Parnas and Clements (1986) argued that design history is messy, but maintainable software still needs rationalized artifacts. Zave and Jackson (1997) sharpened the distinction between the world, the machine, requirements, specifications, and domain assumptions. Cleanroom pushed precise specifications and correctness arguments before execution.

AI implication: A prompt is not a spec unless it contains acceptance criteria, domain assumptions, out-of-scope behavior, compatibility constraints, nonfunctional requirements, and validation method. Agent tasks should begin with a "spec pack," not a sentence.

### 2. Risk Should Select The Workflow

Boehm's spiral model and software risk-management work replaced one-size-fits-all lifecycle thinking with risk-driven iteration. High uncertainty calls for prototypes. High safety/security risk calls for rigorous review and analysis. Low-risk cosmetic changes can move faster.

AI implication: The workflow for an agent change should be chosen by risk class. A CSS tweak, auth middleware change, database migration, concurrency refactor, payment bug, and public API change should not receive the same agent autonomy, same test depth, or same review process.

### 3. Review Must Be Independent, Scenario-Based, And Perspective-Specific

Fagan-style inspection, active design reviews, N-fold inspection, phased inspection, scenario-based inspection, and perspective-based reading all converge on one lesson: generic review is weak. Reviewers find different defects when they are independent and assigned concrete detection responsibilities.

AI implication: "Have another agent review it" is a poor substitute for inspection design. Better: run separate reviewer agents for API compatibility, data integrity, security, performance, operability, test quality, and maintainability, each with specific questions and evidence requirements.

### 4. Tests Are Not Enough; Oracles And Static Reading Matter

Basili and Selby (1987) found code reading competitive with or better than several testing strategies for some fault classes. Weyuker (1982) showed that the oracle problem is real: tests require a way to know the correct answer. Rothermel and Harrold (1996) treated regression test selection as an engineering tradeoff, not a ritual.

AI implication: Agent pipelines need explicit test-oracle design. Generated tests should be reviewed for assertion quality, not only coverage. For logic and API changes, add a static reading pass that abstracts what the code does and compares that abstraction to intent.

### 5. Architecture Is A Constraint System

Parnas's information hiding, Harel's Statecharts, Perry and Wolf's architecture model, Garlan and Shaw's architecture work, and Kruchten's 4+1 views all exist because local code correctness is not enough. Architecture is where quality attributes, stakeholder concerns, concurrency, deployment, and changeability become visible.

AI implication: Agents should not receive a repo as undifferentiated files. They need architecture views: module boundaries, allowed dependency directions, runtime topology, concurrency model, data ownership, public contracts, and known volatility points.

### 6. Defects Are Process Data

IBM defect prevention, Orthogonal Defect Classification, TAME, GQM, CMM, and experience-factory thinking all treat defects as feedback about the production system. Fixing one bug is incomplete if the same class can recur.

AI implication: Escaped agent defects should be classified by cause: bad task spec, missing domain context, hallucinated API, weak tests, unsafe refactor, insufficient review persona, unverified dependency, or release-guardrail failure. The process must change after the defect, not merely the code.

### 7. Expert Engineers Build Mental Models Before Editing

Program-comprehension research shows that expert engineers use plans, hypotheses, beacons, mental models, concept assignment, and opportunistic strategies. They ask "why," "what," and "how" questions before changing unfamiliar code.

AI implication: Before editing, agents should produce a repo-specific comprehension brief: relevant concepts, suspected files, data/control paths, invariants, similar prior patterns, and uncertainty list. That brief should be inspectable.

### 8. Benchmarks Are Not Production Evidence Unless Governed

SWE-bench, SWE-agent, AutoCodeRover, Agentless, BigCodeBench, CloudAPIBench, package hallucination studies, and benchmark-contamination work all show progress and fragility at once. As of 2026-02-23, OpenAI recommended not reporting SWE-bench Verified for frontier model releases because of flawed tests and contamination concerns, recommending stronger evaluations such as SWE-bench Pro instead.

AI implication: Internal agent adoption should not be justified by public benchmark scores alone. Teams need local, private, rotating, contamination-resistant evals based on their codebase, risk classes, and production incidents.

## Paper-By-Paper Analysis

### Process, Risk, Measurement, And Defect Prevention

#### 1. Brooks - No Silver Bullet (1987)

Source: Frederick P. Brooks Jr., "No Silver Bullet - Essence and Accident in Software Engineering," Computer, 20(4), 10-19. DOI: [10.1109/MC.1987.1663532](https://doi.org/10.1109/MC.1987.1663532). Earlier IFIP version: 1986.

Synopsis: Brooks distinguishes accidental difficulties, which tools can reduce, from essential difficulties, which come from software's inherent complexity, changeability, conformity, and invisibility. The paper attacks the fantasy that one tool or method will deliver an order-of-magnitude leap in productivity or reliability. It also argues that great design talent matters, but does not claim talent removes the need for disciplined methods.

Major points:

- Software remains hard because much of the hardness is intrinsic.
- Better languages and tools reduce accidental complexity, but do not abolish specification, design, and conceptual integrity problems.
- Incremental development and prototyping help because they make invisible concepts concrete.
- Great designers matter because software is conceptual work, not typing work.

AI application: Coding agents are a new reduction in accidental complexity. They make typing, search, boilerplate, and first-draft implementation cheaper. They do not eliminate essential complexity. The production-safe agent workflow must therefore force conceptual integrity: explicit requirements, design choices, architecture constraints, and feedback from real use. Treating agents as a silver bullet repeats the exact error Brooks warned against.

#### 2. Parnas and Clements - A Rational Design Process: How And Why To Fake It (1986)

Source: David L. Parnas and Paul C. Clements, IEEE Transactions on Software Engineering, 12(2), 251-257. DOI: [10.1109/TSE.1986.6312940](https://doi.org/10.1109/TSE.1986.6312940).

Synopsis: Parnas and Clements argue that real design is opportunistic, iterative, and messy, but software should still be documented as if it emerged from a rational sequence. This is not dishonesty; it is maintenance support. Future engineers need the final rationale, alternatives, module guides, and assumptions more than they need a raw transcript of confusion.

Major points:

- A perfectly rational design process is unrealistic.
- Rationalized design documentation is still valuable.
- Documentation should explain why the final structure exists.
- The resulting artifacts enable review, maintenance, and later change.

AI application: Agent transcripts are not design documentation. Most are too verbose, too local, and too contaminated with false starts. Every agent change should produce a rationalized change record: problem, requirement, constraints, options rejected, chosen design, files changed, tests run, residual risks, and rollback considerations. This makes AI work reviewable by humans and future agents.

#### 3. Osterweil - Software Processes Are Software Too (1987)

Source: Leon J. Osterweil, ICSE 1987, 2-13. ACM record: [10.5555/41765.41766](https://dl.acm.org/doi/10.5555/41765.41766).

Synopsis: Osterweil proposes that software processes themselves can be specified, analyzed, executed, and evolved. This reframed process from informal method advice into an engineered artifact. The insight is directly relevant to AI agents because agent behavior is strongly shaped by workflow scaffolding.

Major points:

- Process can be modeled like software.
- Process definitions can be inspected and improved.
- Automation requires explicit process semantics.
- Process bugs can create product bugs.

AI application: Agent workflows should be versioned and tested like software. A production agent should have explicit states: intake, context retrieval, design, edit, static read, test, review, release, and postmortem. Tool permissions, stopping conditions, evidence requirements, and escalation paths are part of the process code.

#### 4. Mills, Dyer, and Linger - Cleanroom Software Engineering (1987)

Source: Harlan D. Mills, Michael Dyer, and Richard C. Linger, IEEE Software, 4(5), 19-25. DOI: [10.1109/MS.1987.231413](https://doi.org/10.1109/MS.1987.231413).

Synopsis: Cleanroom emphasizes defect prevention rather than defect removal. It combines precise specification, incremental development, correctness reasoning, and statistical testing. The strong Cleanroom program is demanding, but its safety lesson is simple: do not use debugging as the primary design method.

Major points:

- Build quality in before execution.
- Use precise specifications and correctness arguments.
- Separate correctness verification from statistical reliability testing.
- Develop in increments.

AI application: Current agent workflows often use failing tests as a search signal until something passes. That is debugging as design. A Cleanroom-inspired agent should first state invariants and intended behavior, then edit in small increments, then use tests to confirm. For high-risk code, require a correctness argument or invariant checklist before merge.

#### 5. Grady and Caswell - Software Metrics: Establishing A Company-Wide Program (1987)

Source: Robert B. Grady and Deborah L. Caswell, Prentice Hall. ACM Guide record: [10.5555/26775](https://dl.acm.org/doi/10.5555/26775).

Synopsis: This book reports Hewlett-Packard's experience building a metrics program. Its value is not any single metric, but the principle that measurement must be trusted, decision-relevant, and embedded in improvement loops.

Major points:

- Measurement should answer real management and engineering questions.
- Metrics programs need organizational trust.
- Vanity metrics distort behavior.
- Measurement is valuable when it drives feedback and action.

AI application: Agent programs should not optimize only for tokens saved, tasks completed, or benchmark pass rate. They need production quality metrics: defect escape rate, severity of escaped defects, review rework, test gap rate, rollback rate, time-to-diagnosis, flaky-test frequency, and repeated defect classes.

#### 6. Humphrey - Characterizing The Software Process: A Maturity Framework (1988)

Source: Watts S. Humphrey, IEEE Software, 5(2), 73-79. DOI: [10.1109/52.2014](https://doi.org/10.1109/52.2014).

Synopsis: Humphrey presents a staged process maturity model: move from ad hoc work toward repeatable, defined, measured, and improving processes. The point is not bureaucracy; it is that unmanaged heroics do not scale.

Major points:

- Process capability develops in stages.
- Repeatability precedes measurement and optimization.
- Process discipline supports predictability.
- Tooling cannot replace missing process foundations.

AI application: Organizations should adopt an AI-agent maturity ladder. Level 1: ad hoc assistant. Level 2: repeatable task templates and review gates. Level 3: defined agent playbooks by risk class. Level 4: measured defect and review outcomes. Level 5: continuous improvement from incident and review data.

#### 7. Boehm - A Spiral Model Of Software Development And Enhancement (1988)

Source: Barry W. Boehm, Computer, 21(5), 61-72. DOI: [10.1109/2.59](https://doi.org/10.1109/2.59).

Synopsis: Boehm's spiral model makes risk the driver of the development cycle. Each iteration identifies objectives, alternatives, constraints, risks, risk mitigations, and the next plan. It reconciles prototyping, waterfall-like documentation, and iterative development by asking which risk dominates.

Major points:

- Process should be risk-driven, not ritual-driven.
- Prototypes are appropriate when uncertainty is the risk.
- Each cycle should end with a plan based on new evidence.
- Risk resolution comes before large commitment.

AI application: Agent autonomy should be risk-calibrated. For uncertain requirements, use prototype agents. For data migrations, require migration review and rollback tests. For security-sensitive code, require threat-model review. For low-risk refactors, allow faster agent loops. The next agent step should always be selected by the highest unresolved risk.

#### 8. Boehm and Ross - Theory-W Software Project Management (1989)

Source: Barry W. Boehm and Rony Ross, IEEE Transactions on Software Engineering, 15(7), 902-916. DOI: [10.1109/32.29489](https://doi.org/10.1109/32.29489).

Synopsis: Theory-W frames project success as making winners of all key stakeholders. It emphasizes explicit win conditions, negotiation, planning, and risk management. The practical insight is that software quality is multi-stakeholder: users, operators, maintainers, security, business, and developers can have different definitions of "done."

Major points:

- Identify stakeholder win conditions.
- Reconcile conflicts early.
- Plan, then track against the plan.
- Manage risk as part of stakeholder success.

AI application: Agent tasks should include stakeholder acceptance criteria. For example: user behavior, API compatibility, maintainability, security, observability, migration safety, and support burden. A passing test suite is not enough if operations or security loses.

#### 9. Mays et al. - Experiences With Defect Prevention (1990)

Source: Robert G. Mays, Carole L. Jones, Gerald J. Holloway, and Donald P. Studinski, IBM Systems Journal, 29(1), 4-32. DOI: [10.1147/SJ.291.0004](https://doi.org/10.1147/SJ.291.0004).

Synopsis: This IBM paper treats defects as process evidence. The aim is not only to detect and repair defects, but to identify causes, create action teams, and prevent recurrence. It links inspection results to organizational learning.

Major points:

- Defect prevention is a management and engineering process.
- Causal analysis turns individual bugs into systemic improvements.
- Corrective actions must be tracked.
- Prevention pays off when lessons are reused.

AI application: Every escaped AI-generated defect should trigger a lightweight causal analysis: What did the task omit? What context did the agent miss? What review perspective was absent? What test oracle failed? What guardrail must change?

#### 10. Boehm - Software Risk Management: Principles And Practices (1991)

Source: Barry W. Boehm, IEEE Software, 8(1), 32-41. DOI: [10.1109/52.62930](https://doi.org/10.1109/52.62930).

Synopsis: Boehm formalizes risk identification, risk analysis, prioritization, mitigation, and monitoring. He advocates lightweight risk management as a practical entry point, such as maintaining a top-ten risk list.

Major points:

- Risk exposure combines probability and loss.
- Risks should be identified early.
- Risk plans need ongoing monitoring.
- Lightweight risk tracking can be valuable.

AI application: Agent work should maintain a change risk register. Example fields: uncertain requirement, missing tests, unknown API behavior, migration blast radius, security exposure, concurrency hazard, dependency risk, rollback uncertainty, and observability gap.

#### 11. Chillarege et al. - Orthogonal Defect Classification (1992)

Source: Ram Chillarege et al., IEEE Transactions on Software Engineering, 18(11), 943-956. DOI: [10.1109/32.177364](https://doi.org/10.1109/32.177364).

Synopsis: Orthogonal Defect Classification classifies defects so teams can infer weak spots in the development process. The point is to make defect data useful while work is still in progress.

Major points:

- Defects should be classified systematically.
- Defect type and trigger reveal process weaknesses.
- In-process metrics can guide immediate correction.
- Classification makes learning faster than free-form postmortems alone.

AI application: Create an AI defect taxonomy: hallucinated dependency, hallucinated API, missed requirement, over-broad edit, under-scoped edit, weak assertion, benchmark/test overfit, unsafe migration, concurrency error, security regression, maintainability regression, and review false negative. Track which agents and prompts produce which classes.

#### 12. Paulk et al. - Capability Maturity Model For Software, Version 1.1 (1993)

Source: Mark C. Paulk, Bill Curtis, Mary Beth Chrissis, and Charles V. Weber, IEEE Software, 10(4), 18-27. DOI: [10.1109/52.219617](https://doi.org/10.1109/52.219617).

Synopsis: CMM v1.1 structures software process improvement across maturity levels. Its useful core is staged institutionalization: repeatability, definition, measurement, and optimization build on one another.

Major points:

- Process maturity is cumulative.
- Defined practices must be institutionalized.
- Managed processes require measurement.
- Optimization depends on feedback from prior levels.

AI application: Do not jump from "agent can pass tasks" to "agent can own production." First make the workflow repeatable. Then define playbooks. Then measure outcomes. Then optimize.

#### 13. Basili and Rombach - The TAME Project (1988)

Source: Victor R. Basili and H. Dieter Rombach, IEEE Transactions on Software Engineering, 14(6), 758-773. DOI: [10.1109/32.6156](https://doi.org/10.1109/32.6156).

Synopsis: TAME, Tailoring A Measurement Environment, proposes an improvement-oriented software environment. It ties process models, measurement goals, and feedback together so organizations can learn from their own projects.

Major points:

- Measurement must be tailored to project goals.
- Process improvement requires feedback loops.
- Environments should capture reusable experience.
- Quality improvement is local and empirical.

AI application: Agent practices should be tailored per repo and product. A universal prompt library is insufficient. The environment should learn which risk classes, modules, and review passes matter for this codebase.

#### 14. Basili, Caldiera, and Rombach - Goal Question Metric Approach (1994)

Source: Victor R. Basili, Gianluigi Caldiera, and H. Dieter Rombach, Encyclopedia of Software Engineering, 1994. UMD technical copy: [GQM PDF](https://www.cs.umd.edu/~basili/publications/technical/T89.pdf).

Synopsis: GQM says measurement should begin with explicit goals, then questions that operationalize those goals, then metrics that answer those questions. It prevents measurement programs from collecting convenient but irrelevant numbers.

Major points:

- Goals drive measurement.
- Questions connect goals to observable data.
- Metrics are meaningful only in context.
- Measurement creates organizational memory.

AI application: For AI coding agents, a GQM plan might be: Goal: reduce production defects from agent changes. Question: which defect classes escape review? Metrics: escaped defects per risk class, review false-negative rate, test assertion quality, rollback incidents, and recurrence after process changes.

### Inspections, Reviews, And Reading Techniques

#### 15. Fagan - Design And Code Inspections To Reduce Errors In Program Development (1976)

Source: Michael E. Fagan, IBM Systems Journal, 15(3), 182-211. DOI: [10.1147/sj.153.0182](https://doi.org/10.1147/sj.153.0182). Foundational pre-1980 source.

Synopsis: Fagan formalized software inspection as a structured defect-detection process with roles, preparation, inspection meetings, defect logging, rework, and follow-up. It separated inspection from testing and showed how static human review could reduce errors before execution.

Major points:

- Inspection is a process, not an informal read-through.
- Preparation and roles matter.
- Defects should be logged and followed up.
- Review data can improve the process.

AI application: Agent code must be inspected through a structured gate: task fit, design fit, diff correctness, test adequacy, security implications, and follow-up verification. A "looks good" review is not enough.

#### 16. Fagan - Advances In Software Inspections (1986)

Source: Michael E. Fagan, IEEE Transactions on Software Engineering, 12(7), 744-751. DOI: [10.1109/TSE.1986.6312976](https://doi.org/10.1109/TSE.1986.6312976).

Synopsis: This paper extends inspection practice with greater emphasis on measurement, process control, and improved contribution to defect-free development. It shows inspection maturing from method into managed quality practice.

Major points:

- Inspections can be improved with measurement.
- Static verification contributes to defect prevention.
- Roles and process discipline remain central.
- Follow-up is essential.

AI application: Instrument AI reviews: which pass found the issue, which defect class, how severe, whether the fix succeeded, and whether the issue recurred. Use this to tune prompts and review assignments.

#### 17. Parnas and Weiss - Active Design Reviews (1987)

Source: David L. Parnas and David M. Weiss, Journal of Systems and Software, 7(4), 259-265. DOI: [10.1016/0164-1212(87)90025-2](https://doi.org/10.1016/0164-1212(87)90025-2).

Synopsis: Active design reviews reject passive presentation-heavy review. Reviewers are assigned specific responsibilities and questionnaires so they actively interrogate the design. The method aims to make review coverage intentional.

Major points:

- Passive review misses issues.
- Reviewers need assigned questions.
- Review should test design claims.
- Responsibilities should be explicit.

AI application: Ask reviewer agents focused questions: "Can this change violate public API compatibility?", "Which state invariant might fail?", "What migration rollback path exists?", "Which user story is not covered by tests?"

#### 18. Basili and Selby - Comparing The Effectiveness Of Software Testing Strategies (1987)

Source: Victor R. Basili and Richard W. Selby, IEEE Transactions on Software Engineering, 13(12), 1278-1296. DOI: [10.1109/TSE.1987.232881](https://doi.org/10.1109/TSE.1987.232881).

Synopsis: This empirical study compares code reading by stepwise abstraction, functional testing, and structural testing. It found meaningful differences in fault classes detected by different strategies, with code reading strong in important cases.

Major points:

- Different verification techniques find different defects.
- Code reading can be highly effective.
- Professional experience matters.
- Testing strategies should be combined.

AI application: An AI agent should not stop at passing tests. Add a stepwise-abstraction pass: summarize each changed function's behavior, compare it to the requirement, then inspect interface and integration assumptions.

#### 19. Martin and Tsai - N-Fold Inspection (1990)

Source: James Martin and Wei-Tek Tsai, Communications of the ACM, 33(2), 225-232. DOI: [10.1145/75577.75587](https://doi.org/10.1145/75577.75587).

Synopsis: N-fold inspection applies multiple independent inspection teams to the same requirements artifact and merges findings. The idea is that defect detection varies substantially by reviewer/team, so independence improves coverage.

Major points:

- Single inspection teams miss defects.
- Independent teams discover overlapping but non-identical sets.
- N-fold review is most justified for critical requirements.
- Merging and deduplication are part of the process.

AI application: For high-risk AI-generated changes, run independent agents with different perspectives before any synthesis. Do not show reviewers each other's findings first, or independence collapses.

#### 20. Schneider, Martin, and Tsai - Fault Detection In User Requirements Documents (1992)

Source: G. Michael Schneider, James Martin, and Wei-Tek Tsai, ACM Transactions on Software Engineering and Methodology, 1(2), 188-204. DOI: [10.1145/128894.128897](https://doi.org/10.1145/128894.128897).

Synopsis: This controlled experiment studied requirements-document fault detection by independent teams. It reinforced variability in detection and the value of multiple independent inspections for requirements.

Major points:

- Requirements defects are hard to detect.
- Independent inspection coverage varies.
- Multiple teams improve discovery.
- Requirements quality strongly shapes downstream quality.

AI application: AI tasks should not skip requirements review. If the initial issue or user story is ambiguous, have independent agents identify missing acceptance criteria before coding begins.

#### 21. Knight and Myers - An Improved Inspection Technique (1993)

Source: John C. Knight and E. Ann Myers, Communications of the ACM, 36(11), 51-61. DOI: [10.1145/163359.163366](https://doi.org/10.1145/163359.163366).

Synopsis: The paper proposes phased inspection: different passes focus on different product properties. Some checks can be mechanical or single-reviewer; others require deeper judgment.

Major points:

- One monolithic review is inefficient.
- Different defect classes need different review strategies.
- Mechanical checks should be separated from judgment-heavy review.
- Inspection design should match product properties.

AI application: Split agent review into passes: formatting/static analysis, type/API contract, test adequacy, security, concurrency, data migration, performance, and operational readiness. Each pass should output evidence.

#### 22. Votta - Does Every Inspection Need A Meeting? (1993)

Source: Lawrence G. Votta, ACM SIGSOFT FSE 1993, 107-114. DOI: [10.1145/256428.167070](https://doi.org/10.1145/256428.167070).

Synopsis: Votta challenges the assumption that inspection meetings are always worth their cost. The broader lesson is that review ceremony should be justified by marginal defect discovery and decision value.

Major points:

- Meetings can be expensive relative to defect discovery.
- Independent preparation often carries much of the value.
- Review economics matter.
- Process folklore should be measured.

AI application: Do not create slow human meetings around every agent diff. Prefer independent review artifacts and async synthesis, reserving synchronous review for disputed risk, architectural tradeoffs, or high-impact uncertainty.

#### 23. Porter, Votta, and Basili - Comparing Detection Methods For Requirements Inspections (1995)

Source: Adam A. Porter, Lawrence G. Votta, and Victor R. Basili, IEEE Transactions on Software Engineering, 21(6), 563-575. DOI: [10.1109/32.391380](https://doi.org/10.1109/32.391380).

Synopsis: This replicated experiment compared ad hoc, checklist, and scenario-based requirements inspection. Scenario-based inspection outperformed generic approaches; checklist review did not necessarily improve over ad hoc review.

Major points:

- Scenario-based review improves detection.
- Generic checklists can be weak.
- Review meetings may not add net detection.
- Defect detection should be evaluated empirically.

AI application: Replace broad "review this" prompts with executable scenarios. Example: "As a user without permission, attempt this endpoint", "As migration rollback, restore from partial failure", "As a concurrent worker, race two updates."

#### 24. Basili et al. - The Empirical Investigation Of Perspective-Based Reading (1996)

Source: Victor R. Basili, Scott Green, Oliver Laitenberger, Filippo Lanubile, Forrest Shull, Sivert Sorumgaard, and Marvin V. Zelkowitz, Empirical Software Engineering, 1, 133-164. DOI: [10.1007/BF00368702](https://doi.org/10.1007/BF00368702).

Synopsis: Perspective-Based Reading assigns reviewers stakeholder perspectives, such as tester, designer, or user. It turns review from passive correctness checking into role-specific inquiry.

Major points:

- Reviewers need different perspectives.
- Perspective diversity improves document coverage.
- The review role should determine questions asked.
- Review technique can matter more than review ceremony.

AI application: Assign AI reviewers as personas with concrete outputs: SRE finds observability and rollback issues; security finds abuse cases; tester derives failing cases; maintainer checks simplicity; API owner checks compatibility.

#### 25. Porter et al. - Cost-Benefits Of Code Inspections In Large Scale Software Development (1997)

Source: Adam A. Porter, Harvey P. Siy, Carol A. Toman, and Lawrence G. Votta, IEEE Transactions on Software Engineering, 23(6), 329-346. DOI: [10.1109/32.601071](https://doi.org/10.1109/32.601071).

Synopsis: This industrial experiment examines inspection team size, number of teams, repair sequencing, interval, effort, and defect detection. It treats review as an optimization problem under cost constraints.

Major points:

- More reviewers do not always produce proportional value.
- Inspection cost and interval matter.
- Review configuration should be measured.
- Large-scale development needs review economics.

AI application: More agents are not automatically better. Measure marginal defects found per agent, duplicate rate, false-positive rate, and review latency. Use multiple agents where risk justifies it.

#### 26. Porter et al. - Understanding The Sources Of Variation In Software Inspections (1998)

Source: Adam A. Porter, Harvey P. Siy, Audris Mockus, and Lawrence G. Votta, ACM Transactions on Software Engineering and Methodology, 7(1), 41-79. DOI: [10.1145/268411.268421](https://doi.org/10.1145/268411.268421).

Synopsis: This paper studies why inspection outcomes vary. It finds that reviewer, author, and code-unit factors can matter more than process structure alone.

Major points:

- Inspection effectiveness varies by reviewer and artifact.
- Process structure alone does not explain outcomes.
- Better detection techniques are needed.
- Empirical instrumentation matters.

AI application: Track which model, scaffold, prompt, persona, and code area finds which defects. Build reviewer-agent portfolios based on observed strengths, not brand reputation.

### Requirements, Architecture, Formality, Testing, And Safety

#### 27. Parnas - On The Criteria To Be Used In Decomposing Systems Into Modules (1972)

Source: David L. Parnas, Communications of the ACM, 15(12), 1053-1058. DOI: [10.1145/361598.361623](https://doi.org/10.1145/361598.361623). Foundational pre-1980 source.

Synopsis: Parnas argues that module decomposition should hide design decisions likely to change, not merely follow processing steps. The paper is the seed of information hiding and a core reason maintainable systems are decomposed around volatility.

Major points:

- Module boundaries should hide change-prone decisions.
- Flowchart-based decomposition can be inferior.
- Good modularity improves comprehension and changeability.
- Interfaces are contracts around hidden decisions.

AI application: Agents need to understand the hidden decisions each module protects. A refactor that crosses boundaries because files are nearby may destroy maintainability. Context retrieval should retrieve module guides and interface contracts, not only call sites.

#### 28. Harel - Statecharts: A Visual Formalism For Complex Systems (1987)

Source: David Harel, Science of Computer Programming, 8(3), 231-274. DOI: [10.1016/0167-6423(87)90035-9](https://doi.org/10.1016/0167-6423(87)90035-9).

Synopsis: Statecharts extend finite-state machines with hierarchy, concurrency, and communication. They provide a way to specify complex reactive behavior more compactly and inspectably.

Major points:

- Reactive systems need explicit behavioral models.
- Hierarchy and orthogonality reduce state explosion.
- Visual/formal models help reason about concurrency and modes.
- Behavior should be specified before implementation.

AI application: For UI, workflow, protocol, and async state changes, require the agent to produce a state model before code. This prevents hidden mode bugs and impossible transitions.

#### 29. Wing - A Specifier's Introduction To Formal Methods (1990)

Source: Jeannette M. Wing, Computer, 23(9), 8, 10-22, 24. DOI: [10.1109/2.58215](https://doi.org/10.1109/2.58215).

Synopsis: Wing introduces formal methods as mathematically based techniques for specifying and reasoning about systems. The paper does not require that every system be fully formal; it teaches the value of precision in specifications.

Major points:

- Formal specifications reduce ambiguity.
- Different formal methods suit different domains.
- Precision helps expose assumptions.
- Specification is a thinking tool, not only a verification tool.

AI application: Agents should use lightweight formalism where practical: type contracts, pre/postconditions, invariants, state machines, schema constraints, property tests, and temporal assertions. Formality should rise with risk.

#### 30. Perry and Wolf - Foundations For The Study Of Software Architecture (1992)

Source: Dewayne E. Perry and Alexander L. Wolf, ACM SIGSOFT Software Engineering Notes, 17(4), 40-52. DOI: [10.1145/141874.141884](https://doi.org/10.1145/141874.141884).

Synopsis: Perry and Wolf model architecture in terms of elements, form, and rationale. They help define architecture as a first-class level of design, not just high-level boxes.

Major points:

- Architecture includes components, connectors, data, and rationale.
- Rationale matters as much as structure.
- Architecture mediates between requirements and implementation.
- Architectural choices shape evolution.

AI application: Agent context should include architectural rationale. It is not enough to know which files connect; the agent needs to know why they connect that way and what quality attributes the structure protects.

#### 31. Garlan and Shaw - An Introduction To Software Architecture (1994)

Source: David Garlan and Mary Shaw, CMU-CS-94-166 / CMU/SEI-94-TR-21. CMU record: [An Introduction to Software Architecture](https://www.cs.cmu.edu/afs/cs/project/able/www/paper_abstracts/intro_softarch.bibtex.html).

Synopsis: Garlan and Shaw survey architectural styles and explain how architectural design affects system understanding, reuse, construction, evolution, and analysis. They helped turn architecture from folklore into a discipline.

Major points:

- Architectural styles encode design constraints.
- Architecture supports analysis of quality attributes.
- Complex systems often combine styles.
- Architecture improves understanding and evolution.

AI application: Agents should be given style rules: layered, event-driven, hexagonal, pipeline, actor, plugin, etc. Review should check whether the diff violates the chosen style.

#### 32. Kruchten - The 4+1 View Model Of Architecture (1995)

Source: Philippe Kruchten, IEEE Software, 12(6), 42-50. DOI: [10.1109/52.469759](https://doi.org/10.1109/52.469759).

Synopsis: Kruchten proposes describing architecture with logical, process, development, physical, and scenario views. This recognizes that no single diagram satisfies all stakeholders.

Major points:

- Architecture must address multiple concerns.
- Scenarios validate and tie views together.
- Development, runtime, and deployment views differ.
- Stakeholder concerns need explicit representation.

AI application: Before significant agent changes, require a tiny 4+1-style impact note: logical behavior, runtime/concurrency, code organization, deployment/ops, and scenarios/tests. This prevents local edits from ignoring runtime or deployment realities.

#### 33. Zave and Jackson - Four Dark Corners Of Requirements Engineering (1997)

Source: Pamela Zave and Michael Jackson, ACM Transactions on Software Engineering and Methodology, 6(1), 1-30. DOI: [10.1145/237432.237434](https://doi.org/10.1145/237432.237434).

Synopsis: Zave and Jackson analyze requirements, specifications, domain assumptions, environment phenomena, and composition. They expose common confusions in requirements engineering.

Major points:

- Requirements are desired properties of the environment.
- Specifications describe machine behavior.
- Domain assumptions connect machine behavior to requirements.
- Ambiguity between these categories causes defects.

AI application: Agent tasks should separate user outcome, machine behavior, and domain assumptions. If the agent cannot state how the code change causes the desired world effect, the requirement is not ready.

#### 34. Leveson - Software Safety In Embedded Computer Systems (1991)

Source: Nancy G. Leveson, Communications of the ACM, 34(2), 34-46. DOI: [10.1145/102792.102799](https://doi.org/10.1145/102792.102799).

Synopsis: Leveson argues that software safety requires system-level hazard thinking, not just software correctness. Accidents often arise from unsafe interactions, missing constraints, and incorrect assumptions.

Major points:

- Safety is a system property.
- Correct code can still be unsafe in context.
- Constraints and hazards must be identified.
- Human and operational factors matter.

AI application: For safety, security, finance, healthcare, data privacy, and infrastructure work, agents need a hazard analysis prompt before implementation: What loss could occur? What constraint prevents it? What monitoring detects violation?

#### 35. Leveson and Turner - An Investigation Of The Therac-25 Accidents (1993)

Source: Nancy G. Leveson and Clark S. Turner, Computer, 26(7), 18-41. DOI: [10.1109/MC.1993.274940](https://doi.org/10.1109/MC.1993.274940).

Synopsis: This accident investigation shows how software, hardware, interface, organizational, and regulatory failures combined in a safety-critical system. It is a warning against blaming a single bug when accidents emerge from a system.

Major points:

- Accidents are multi-causal.
- Overconfidence in software can be lethal.
- Removing hardware interlocks without equivalent safety analysis is dangerous.
- Operational feedback must be taken seriously.

AI application: Agent-caused incidents should be analyzed systemically. Ask: Why was the task underspecified? Why did CI not catch it? Why did review miss it? Why was rollout not limited? Why was monitoring insufficient? Do not stop at "the model made a mistake."

#### 36. Weyuker - On Testing Non-Testable Programs (1982)

Source: Elaine J. Weyuker, The Computer Journal, 25(4), 465-470. DOI: [10.1093/comjnl/25.4.465](https://doi.org/10.1093/comjnl/25.4.465).

Synopsis: Weyuker identifies the oracle problem: testing assumes someone or something can decide whether an output is correct. Some programs lack practical oracles.

Major points:

- Test execution is not enough without an oracle.
- Some outputs are too difficult to judge directly.
- Pseudo-oracles and alternative strategies may be needed.
- Testability is a design concern.

AI application: Generated tests often assert shallow behavior. Agent workflows must design oracles: golden examples, metamorphic properties, invariants, reference implementations, database constraints, snapshot tolerances, and human-labeled acceptance cases.

#### 37. Rothermel and Harrold - Analyzing Regression Test Selection Techniques (1996)

Source: Gregg Rothermel and Mary Jean Harrold, IEEE Transactions on Software Engineering, 22(8), 529-551. DOI: [10.1109/32.536955](https://doi.org/10.1109/32.536955).

Synopsis: The paper frames regression test selection through criteria such as inclusiveness, precision, efficiency, and generality. It treats test selection as a careful engineering tradeoff.

Major points:

- Retest-all can be expensive.
- Selective regression must be safe enough.
- Precision and inclusiveness trade off.
- Change impact matters.

AI application: Agents should compute change impact and select targeted tests, then run broader suites based on risk. A change touching shared utilities, auth, persistence, or public contracts should escalate to wider regression.

#### 38. Chidamber and Kemerer - A Metrics Suite For Object-Oriented Design (1994)

Source: Shyam R. Chidamber and Chris F. Kemerer, IEEE Transactions on Software Engineering, 20(6), 476-493. DOI: [10.1109/32.295895](https://doi.org/10.1109/32.295895).

Synopsis: Chidamber and Kemerer propose object-oriented design metrics such as coupling, cohesion, inheritance depth, and response for a class. The goal is early design assessment.

Major points:

- Design quality can be partially measured before release.
- Coupling and cohesion matter for maintainability.
- Metrics should be theoretically grounded.
- Metrics need empirical validation.

AI application: Agent diffs can be checked for structural degradation: increased coupling, larger public surface, lower cohesion, deeper dependency chains, new cycles, and complexity hotspots.

#### 39. Basili, Briand, and Melo - Validation Of Object-Oriented Design Metrics (1996)

Source: Victor R. Basili, Lionel C. Briand, and Walcelio L. Melo, IEEE Transactions on Software Engineering, 22(10), 751-761. DOI: [10.1109/32.544352](https://doi.org/10.1109/32.544352).

Synopsis: This empirical study evaluates object-oriented design metrics as quality indicators, particularly for identifying fault-prone classes. It connects design metrics to empirical defect prediction.

Major points:

- Metrics need validation against outcomes.
- Early design metrics can indicate fault-proneness.
- Not all metrics are equally useful.
- Empirical context matters.

AI application: Use structural metrics as review signals, not absolute blockers. If an agent change raises coupling or complexity, require design justification or refactoring before merge.

### Human Expertise, Program Comprehension, And Coordination

#### 40. Brooks - Toward A Theory Of The Comprehension Of Computer Programs (1983)

Source: Ruven Brooks, International Journal of Man-Machine Studies, 18(6), 543-554. DOI: [10.1016/S0020-7373(83)80031-5](https://doi.org/10.1016/S0020-7373(83)80031-5).

Synopsis: Brooks presents program comprehension as a hypothesis-driven process. Programmers form, test, and refine hypotheses about program behavior.

Major points:

- Comprehension is active and goal-directed.
- Programmers use hypotheses.
- Code understanding draws on domain and programming knowledge.
- Maintenance depends on comprehension.

AI application: Before editing, an agent should state hypotheses about the bug and identify what evidence would confirm or reject them. Tool use then becomes investigative, not random file browsing.

#### 41. Soloway and Ehrlich - Empirical Studies Of Programming Knowledge (1984)

Source: Elliot Soloway and Kate Ehrlich, IEEE Transactions on Software Engineering, 10(5), 595-609. DOI: [10.1109/TSE.1984.5010283](https://doi.org/10.1109/TSE.1984.5010283).

Synopsis: Soloway and Ehrlich study expert programming knowledge, including programming plans and rules of discourse. Experts understand code through familiar schemas and conventions.

Major points:

- Experts use programming plans.
- Conventions help comprehension.
- Violations of expectations slow understanding.
- Expertise includes tacit pattern knowledge.

AI application: Agents need local code idioms and conventions. Give them examples of nearby patterns and require them to justify deviations. This reduces plausible but alien code.

#### 42. Vessey - Expertise In Debugging Computer Programs (1985)

Source: Iris Vessey, International Journal of Man-Machine Studies, 23(5), 459-494. DOI: [10.1016/S0020-7373(85)80054-7](https://doi.org/10.1016/S0020-7373(85)80054-7). NYU archive record: [Expertise in Debugging Computer Programs](https://archive.nyu.edu/handle/2451/14532).

Synopsis: Vessey's protocol study investigates differences between expert and novice debugging. It shows debugging as an information-seeking and hypothesis-testing process.

Major points:

- Experts debug systematically.
- Domain and program knowledge guide search.
- Debugging involves hypothesis generation and verification.
- Novices can chase surface symptoms.

AI application: Agent debugging should keep an explicit hypothesis log: symptom, suspected cause, evidence, experiment, result, and next hypothesis. This prevents endless patch attempts.

#### 43. Letovsky - Cognitive Processes In Program Comprehension (1987; workshop version 1986)

Source: Stanley Letovsky, Journal of Systems and Software, 7(4), 325-339, 1987. DOI: [10.1016/0164-1212(87)90032-X](https://doi.org/10.1016/0164-1212(87)90032-X). Related workshop version: Empirical Studies of Programmers, 1986.

Synopsis: Letovsky models comprehension as programmers asking questions, conjecturing answers, and assimilating information into a mental model. The model highlights "what," "why," and "how" questions.

Major points:

- Comprehension involves knowledge gaps.
- Programmers ask and answer questions.
- Mental models are built incrementally.
- Why-questions are central for maintenance.

AI application: A good agent should ask or answer: What does this code do? Why is it here? How does it interact with other code? What do I not know? This should happen before edits.

#### 44. Pennington - Stimulus Structures And Mental Representations In Expert Comprehension (1987)

Source: Nancy Pennington, Cognitive Psychology, 19(3), 295-341. DOI: [10.1016/0010-0285(87)90007-7](https://doi.org/10.1016/0010-0285(87)90007-7).

Synopsis: Pennington studies how professional programmers mentally represent programs. Control-flow and functional/goal relations are both relevant, but may dominate at different stages.

Major points:

- Programmers form multiple mental representations.
- Control-flow comprehension can precede functional understanding.
- Modification tasks require deeper goal understanding.
- Program structure influences mental models.

AI application: Agents should build both execution-path and intent models. Passing through code linearly is not enough; the agent must connect paths to user-visible goals.

#### 45. Curtis, Krasner, and Iscoe - A Field Study Of The Software Design Process For Large Systems (1988)

Source: Bill Curtis, Herb Krasner, and Neil Iscoe, Communications of the ACM, 31(11), 1268-1287. DOI: [10.1145/50087.50089](https://doi.org/10.1145/50087.50089).

Synopsis: This field study of 17 large projects identifies cognitive, social, and organizational problems in large-system design, including thin spread of domain knowledge, fluctuating/conflicting requirements, and communication breakdowns.

Major points:

- Large-system design is a human and organizational process.
- Domain knowledge is often thinly spread.
- Requirements conflict and change.
- Communication bottlenecks harm quality.

AI application: Agents intensify the domain-knowledge problem because they can confidently act without domain context. Production workflows should surface domain owners, decision logs, and communication assumptions before agent changes.

#### 46. Biggerstaff, Mitbander, and Webster - Program Understanding And The Concept Assignment Problem (1993)

Source: Ted J. Biggerstaff, Bharat G. Mitbander, and Dallas Webster, ICSE 1993. DOI: [10.1145/175290.175300](https://doi.org/10.1145/175290.175300).

Synopsis: The paper argues that program understanding requires assigning human concepts to implementation structures. A person understands code when they can explain it in terms beyond tokens and syntax.

Major points:

- Concept assignment links code to domain meaning.
- Program understanding needs plausible reasoning.
- Source structures do not directly reveal human concepts.
- Reverse engineering is partly semantic.

AI application: Context retrieval should be concept-based, not only lexical. Agents should map "invoice reconciliation," "tenant isolation," or "rate limit bucket" to the implementation artifacts that realize the concept.

#### 47. von Mayrhauser and Vans - Program Comprehension During Software Maintenance And Evolution (1995)

Source: Anneliese von Mayrhauser and A. Marie Vans, Computer, 28(8), 44-55. DOI: [10.1109/2.402076](https://doi.org/10.1109/2.402076).

Synopsis: The paper surveys and integrates comprehension models, showing that maintainers combine top-down, bottom-up, and opportunistic strategies. Real comprehension is flexible.

Major points:

- Maintenance requires program understanding.
- Multiple comprehension strategies coexist.
- Experts switch strategies opportunistically.
- Tools should support strategy shifts.

AI application: Agent scaffolds should support multiple navigation modes: semantic search, call graph, tests, history, symbols, runtime traces, and docs. A single context-window dump is not enough.

#### 48. Herbsleb and Grinter - Splitting The Organization And Integrating The Code (1999)

Source: James D. Herbsleb and Rebecca E. Grinter, ICSE 1999. DOI: [10.1145/302405.302455](https://doi.org/10.1145/302405.302455).

Synopsis: This paper revisits Conway's Law in distributed development, showing that coordination problems remain hard even with planned processes. Stable plans help, but spontaneous communication remains necessary.

Major points:

- Architecture and organization are linked.
- Distributed work increases coordination cost.
- Specifications help but do not eliminate communication.
- Integration requires social mechanisms.

AI application: AI agents are another form of distributed contributor. They need integration protocols: ownership boundaries, communication artifacts, merge discipline, and escalation when assumptions cross team boundaries.

### Modern AI Coding-Agent Evidence

#### 49. SWE-bench (2023/2024)

Source: Carlos E. Jimenez et al., "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?" arXiv: [2310.06770](https://arxiv.org/abs/2310.06770), ICLR 2024.

Synopsis: SWE-bench evaluates language models on real GitHub issues and corresponding repositories. The original benchmark exposed how much harder repository-level issue resolution is than function-level code generation.

Major points:

- Real issues require multi-file reasoning, environment interaction, and long-context understanding.
- Early frontier models solved only a small fraction of tasks.
- Execution environments and tests are central to evaluation.
- Real-world software tasks are a better testbed than isolated snippets.

Classic principle applied: SWE-bench shows Brooks's essential complexity in modern form. Agents need architecture, comprehension, regression testing, and issue-to-acceptance traceability.

#### 50. SWE-bench Verified And The 2026 OpenAI Audit

Sources: OpenAI, [Introducing SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) (2024); OpenAI, [Why SWE-bench Verified no longer measures frontier coding capabilities](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (2026-02-23); official [SWE-bench Verified](https://www.swebench.com/verified.html) page.

Synopsis: SWE-bench Verified was created as a human-validated subset to improve benchmark reliability. In 2026, OpenAI reported that SWE-bench Verified had become unsuitable for frontier launch reporting because of residual flawed tests and contamination risk.

Major points:

- Benchmarks need expert validation.
- Even validated tests can reject correct solutions or require unspecified behavior.
- Public benchmark data is contamination-prone.
- Evaluation governance must evolve as models improve.

Classic principle applied: This is requirements engineering and test-oracle design. A benchmark task is a mini software project: if the requirement and oracle are wrong, the score is not meaningful.

#### 51. SWE-agent (2024)

Source: John Yang et al., "SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering," arXiv: [2405.15793](https://arxiv.org/abs/2405.15793), NeurIPS 2024.

Synopsis: SWE-agent shows that agent-computer interface design materially affects automated software engineering performance. The scaffold helps agents navigate repositories, edit files, and run commands.

Major points:

- Agent performance is not model-only.
- Tool interface design shapes behavior.
- Repository navigation and edit ergonomics matter.
- Execution feedback is a key loop.

Classic principle applied: Osterweil was right: process is software too. The agent scaffold is part of the engineering process and must be designed, tested, and versioned.

#### 52. AutoCodeRover (2024)

Source: Yuntong Zhang, Haifeng Ruan, Zhiyu Fan, and Abhik Roychoudhury, "AutoCodeRover: Autonomous Program Improvement," arXiv: [2404.05427](https://arxiv.org/abs/2404.05427); ACM DOI: [10.1145/3650212.3680384](https://doi.org/10.1145/3650212.3680384).

Synopsis: AutoCodeRover combines LLMs with AST-aware code search and fault localization. It shows the value of software-engineering structure around LLMs.

Major points:

- Program structure improves localization.
- Tests can guide fault localization.
- Raw file search is weaker than structured code search.
- Cost and efficacy depend on workflow.

Classic principle applied: Information hiding, architecture, and program comprehension matter. Agents should operate on symbols, call graphs, tests, and program representations, not only text blobs.

#### 53. Agentless (2024)

Source: Chunqiu Steven Xia, Yinlin Deng, Soren Dunn, and Lingming Zhang, "Agentless: Demystifying LLM-based Software Engineering Agents," arXiv: [2407.01489](https://arxiv.org/abs/2407.01489).

Synopsis: Agentless argues that a simple, interpretable three-phase process of localization, repair, and validation can compete with complex autonomous agents on SWE-bench Lite.

Major points:

- Complex autonomy is not always necessary.
- Localization, repair, and validation are separable.
- Simpler workflows can be easier to reproduce.
- Benchmark quality affects interpretation.

Classic principle applied: Process simplicity and inspection economics matter. Do not add agent autonomy unless it improves measured outcomes for the risk class.

#### 54. RepoBench (2023/2024)

Source: Tianyang Liu et al., "RepoBench: Benchmarking Repository-Level Code Auto-Completion Systems," arXiv: [2306.03091](https://arxiv.org/abs/2306.03091).

Synopsis: RepoBench evaluates repository-level completion, including retrieval and completion pipelines. It highlights cross-file context selection as a core challenge.

Major points:

- Single-file benchmarks miss repository context problems.
- Retrieval quality is part of code-generation quality.
- Cross-file dependencies matter.
- Languages and repository structures vary.

Classic principle applied: Architecture and program comprehension must shape context retrieval. The agent needs the right context, not the biggest context.

#### 55. BigCodeBench (2024)

Source: Terry Yue Zhuo et al., "BigCodeBench: Benchmarking Code Generation with Diverse Function Calls and Complex Instructions," arXiv: [2406.15877](https://arxiv.org/abs/2406.15877).

Synopsis: BigCodeBench tests practical code generation with diverse library calls and complex instructions. The reported gap between model and human performance shows that API use and instruction following remain fragile.

Major points:

- Practical programming uses many libraries and functions.
- Complex instructions stress compositional reasoning.
- Function-call precision is a key limitation.
- Simple coding tasks overstate readiness.

Classic principle applied: API contracts and specification precision matter. Agents need validated API documentation, typed clients, and contract tests.

#### 56. CloudAPIBench (2024)

Source: Nihal Jain et al., "On Mitigating Code LLM Hallucinations with API Documentation," arXiv: [2407.09726](https://arxiv.org/abs/2407.09726).

Synopsis: CloudAPIBench measures API hallucinations, especially for low-frequency APIs. Documentation augmentation helps in some cases but can hurt when retrieval is poor.

Major points:

- Low-frequency APIs are hallucination-prone.
- Documentation retrieval must be selective and high quality.
- Naive retrieval can degrade performance.
- API validity is measurable.

Classic principle applied: Treat external APIs as contracts, not model memory. Require source-backed API calls, compiler/type checks, SDK validation, and integration tests.

#### 57. Package Hallucination Study (2024/2025)

Source: Joseph Spracklen et al., "We Have a Package for You! A Comprehensive Analysis of Package Hallucinations by Code Generating LLMs," arXiv: [2406.10279](https://arxiv.org/abs/2406.10279); USENIX Security 2025 preprint.

Synopsis: The study evaluates package hallucinations in code-generating LLMs across languages and models. It identifies a software supply-chain risk: plausible but nonexistent packages can be recommended and later abused.

Major points:

- LLMs can invent package names.
- Hallucinations can be persistent.
- Package hallucination is a supply-chain threat.
- Mitigation requires verification and policy.

Classic principle applied: Dependencies are design decisions and supply-chain contracts. Agent workflows should disallow new dependencies without registry verification, license/security checks, and human approval.

#### 58. TestGen-LLM At Meta (2024)

Source: Nadia Alshahwan, Jubin Chheda, Anastasia Finegenova, Beliz Gokkaya, Mark Harman, Inna Harper, Alexandru Marginean, Shubho Sengupta, and Eddy Wang, "Automated Unit Test Improvement using Large Language Models at Meta," arXiv: [2402.09171](https://arxiv.org/abs/2402.09171); ACM DOI: [10.1145/3663529.3663839](https://doi.org/10.1145/3663529.3663839).

Synopsis: TestGen-LLM was deployed industrially to improve existing tests. The reported workflow filters generated tests through build, pass, reliability, coverage, and developer acceptance checks.

Major points:

- Generated tests need filtering.
- Passing and reliability checks are essential.
- Coverage increase is useful but not sufficient.
- Developer acceptance remains part of quality control.

Classic principle applied: Tests are artifacts requiring inspection. AI-generated tests should go through review for oracle quality, assertion meaning, and maintainability.

#### 59. CoverUp (2024/2025)

Source: Juan Altmayer Pizzorno and Emery D. Berger, "CoverUp: Coverage-Guided LLM-Based Test Generation," arXiv: [2403.16218](https://arxiv.org/abs/2403.16218); ACM DOI: [10.1145/3729398](https://doi.org/10.1145/3729398).

Synopsis: CoverUp uses coverage feedback to guide LLM-generated tests. It demonstrates that iterative feedback can improve coverage, while also reminding us that coverage is not equivalent to semantic fault detection.

Major points:

- Coverage feedback can guide generation.
- Iteration improves test breadth.
- Coverage metrics need assertion-quality review.
- Generated tests still need quality gates.

Classic principle applied: GQM applies here: if the goal is defect detection, coverage alone is the wrong metric. Add mutation testing, assertion review, and requirement traceability.

#### 60. LiveCodeBench And SWE-bench Live (2024/2025)

Sources: [LiveCodeBench](https://livecodebench.github.io/); arXiv [2403.07974](https://arxiv.org/abs/2403.07974); SWE-bench Live arXiv [2505.23419](https://arxiv.org/abs/2505.23419).

Synopsis: LiveCodeBench and SWE-bench Live respond to contamination and benchmark staleness by using newer or live problem sources. They represent a shift from static public benchmarks to temporal, contamination-resistant evaluation.

Major points:

- Public static benchmarks can saturate and contaminate.
- Temporal holdouts reduce memorization risk.
- Evaluation should track multiple coding capabilities.
- Real-world issue streams provide more realistic tests.

Classic principle applied: Evaluation needs process control. Internal agent evals should be private, rotating, time-split, and tied to production risk classes.

#### 61. SWE-Bench Pro (2025)

Source: Xiang Deng et al., "SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks?" arXiv: [2509.16941](https://arxiv.org/abs/2509.16941).

Synopsis: SWE-Bench Pro introduces harder long-horizon tasks from 41 repositories, including held-out and commercial subsets. It is designed to better reflect enterprise-level software work and contamination resistance.

Major points:

- Long-horizon tasks remain difficult.
- Held-out and commercial sets help benchmark governance.
- Multi-file substantial edits are more realistic.
- Human verification and context augmentation matter.

Classic principle applied: Production readiness is not function synthesis. It requires staged engineering, architecture, review, and release governance.

#### 62. The SWE-Bench Illusion (2025)

Source: Shanchao Liang, Spandan Garg, and Roshanak Zilouchian Moghaddam, "The SWE-Bench Illusion: When State-of-the-Art LLMs Remember Instead of Reason," arXiv: [2506.12286](https://arxiv.org/abs/2506.12286).

Synopsis: This paper argues that some SWE-bench performance may reflect memorization or contamination. It probes whether models can identify buggy file paths from issue descriptions alone.

Major points:

- Benchmark performance can reflect memorized artifacts.
- File-path identification without repo context is a contamination signal.
- Public benchmark reliance can mislead.
- More robust evaluation is needed.

Classic principle applied: Measurement must be valid for its goal. If the goal is engineering ability, the metric must resist memorization and test overfitting.

## Additional Paper Analyses From Parallel Panels

The parallel research panels surfaced several additional sources that sharpen the final framework. They are included here because they add material points not fully covered in the main sequence above.

### A1. McKeithen et al. - Knowledge Organization And Skill Differences In Computer Programmers (1981)

Source: K. B. McKeithen, J. S. Reitman, H. H. Rueter, and S. C. Hirtle, Cognitive Psychology, 13(3), 307-325. DOI: [10.1016/0010-0285(81)90012-8](https://doi.org/10.1016/0010-0285(81)90012-8).

Synopsis: This cognitive study examines how programmers organize programming concepts. Expertise appears as structured semantic organization, not merely faster recall of syntax.

Major points:

- Expert knowledge is chunked and semantically organized.
- Skill differences appear in concept relationships.
- Comprehension depends on structured knowledge.

AI application: Agents should expose a concept map of the codebase area they are changing: domain concepts, modules, invariants, APIs, and dependencies. Review should ask whether the agent understood the abstraction structure, not only whether it edited the right line.

### A2. Heninger - Specifying Software Requirements For Complex Systems (1980)

Source: Kathryn L. Heninger, IEEE Transactions on Software Engineering, SE-6(1), 2-13. DOI: [10.1109/TSE.1980.230208](https://doi.org/10.1109/TSE.1980.230208).

Synopsis: Heninger reports requirements specification techniques for the A-7 aircraft software project. The paper emphasizes precise, concise, reviewable, tabular requirements for complex real-time systems.

Major points:

- Requirements for complex systems must be checkable.
- Tables can improve precision and reviewability.
- Requirements documentation supports both domain and engineering review.

AI application: Convert vague agent tasks into tabular requirements when behavior is complex: modes, inputs, outputs, constraints, exceptional cases, timing, and environmental assumptions. Tables are excellent AI guardrails because they make missing cases visible.

### A3. Leveson - Software Safety: Why, What, And How (1986)

Source: Nancy G. Leveson, ACM Computing Surveys, 18(2), 125-163. DOI: [10.1145/7474.7528](https://doi.org/10.1145/7474.7528).

Synopsis: Leveson frames software safety as system hazard control rather than ordinary code correctness. The paper explains why interfaces, timing, human operation, and system context are part of software safety.

Major points:

- Safety is about preventing hazards, not only removing bugs.
- Software can contribute to accidents through interactions.
- Testing alone cannot establish safety.
- Hazard analysis must shape requirements and design.

AI application: Require hazard analysis for agent changes touching irreversible actions, authorization, payments, healthcare, infrastructure, or data loss. The agent should identify hazard, causal path, constraint, verification, and monitoring before implementation.

### A4. Parnas, van Schouwen, and Kwan - Evaluation Of Safety-Critical Software (1990)

Source: David L. Parnas, A. John van Schouwen, and Shu Po Kwan, Communications of the ACM, 33(6), 636-648. DOI: [10.1145/78973.78974](https://doi.org/10.1145/78973.78974).

Synopsis: The authors argue that safety-critical software needs disciplined documentation, structure, review, and testing, while warning that testing alone cannot prove safety.

Major points:

- Safety-critical evaluation needs multiple forms of evidence.
- Documentation must support independent assessment.
- Program structure should support review.
- Tests are necessary but insufficient.

AI application: For high-risk agent changes, require an evidence bundle: design rationale, assumptions, invariants, relevant tests, review findings, operational controls, and explicit residual risks.

### A5. Lutz - Analyzing Software Requirements Errors In Safety-Critical Embedded Systems (1993)

Source: Robyn R. Lutz, IEEE International Symposium on Requirements Engineering, 126-133. DOI: [10.1109/ISRE.1993.324825](https://doi.org/10.1109/ISRE.1993.324825).

Synopsis: Lutz analyzes requirements errors in safety-critical embedded systems and finds that missing requirements and misunderstood interfaces are recurring sources of serious defects.

Major points:

- Requirements omissions are dangerous.
- Interface misunderstandings create safety failures.
- Error analysis can identify preventive checks.

AI application: Agent intake should ask "what surrounding system assumptions could be wrong?" before coding. This matters especially when agents alter integrations, event flows, permissions, sensors, or external APIs.

### A6. Leveson et al. - Requirements Specification For Process-Control Systems (1994)

Source: Nancy G. Leveson, Mats P. E. Heimdahl, Holly Hildreth, and Jon D. Reese, IEEE Transactions on Software Engineering, 20(9), 684-707. DOI: [10.1109/32.317428](https://doi.org/10.1109/32.317428).

Synopsis: This paper presents formal yet readable requirements specification for process-control systems, including TCAS II. It aims to bridge domain-expert readability and formal analysis.

Major points:

- Formality can be practical and readable.
- Process-control behavior benefits from structured specification.
- Domain experts must be able to review the spec.
- Selected properties can be mechanically analyzed.

AI application: For complex workflows, ask agents for human-reviewable formal-ish specs: decision tables, state predicates, mode-transition tables, or safety constraints. Do not rely on prose when tables or state models would expose ambiguity.

### A7. Jackson - The World And The Machine (1995)

Source: Michael Jackson, ICSE 1995, 283-292. DOI: [10.1145/225014.225041](https://doi.org/10.1145/225014.225041).

Synopsis: Jackson separates the real-world problem domain from the software machine. Requirements concern the world; specifications concern machine behavior; the interface between them must be reasoned about.

Major points:

- Software solves problems in the world, not only inside the machine.
- Confusing world properties with machine behavior creates bad specs.
- Requirements engineering needs domain modeling.

AI application: Agent prompts should label claims as world facts, desired world effects, machine obligations, or assumptions. This prevents agents from implementing a technically plausible behavior that does not solve the real problem.

### A8. Holzmann - The Model Checker SPIN (1997)

Source: Gerard J. Holzmann, IEEE Transactions on Software Engineering, 23(5), 279-295. DOI: [10.1109/32.588521](https://doi.org/10.1109/32.588521).

Synopsis: Holzmann presents SPIN, a practical model checker for distributed and reactive systems. The paper demonstrates explicit-state verification for classes of concurrency and protocol problems that are hard to catch by ordinary tests.

Major points:

- Reactive/concurrent systems need state-space reasoning.
- Model checking can find subtle interleavings.
- Small models can expose large design flaws.

AI application: For concurrency, retry, distributed workflow, or protocol code, agents should produce a small model, invariant set, or interleaving test before changing production implementation.

### A9. Littman et al. - Mental Models And Software Maintenance (1987)

Source: David C. Littman, Jeannine Pinto, Stanley Letovsky, and Elliot Soloway, Journal of Systems and Software, 7(4), 341-355. DOI: [10.1016/0164-1212(87)90033-1](https://doi.org/10.1016/0164-1212(87)90033-1).

Synopsis: This study distinguishes systematic comprehension from as-needed comprehension in maintenance. Systematic understanding is more costly, but safer when hidden dependencies matter.

Major points:

- Maintenance strategy affects correctness.
- As-needed comprehension can be efficient for local changes.
- Systematic comprehension is safer for cross-cutting change.
- Hidden dependencies are the danger zone.

AI application: The agent should choose a comprehension strategy by risk. Small isolated edits can use focused context; cross-module behavior changes require systematic scans of callers, tests, data flow, and architecture.

### A10. Guindon - Designing The Design Process: Exploiting Opportunistic Thoughts (1990)

Source: Raymonde Guindon, Human-Computer Interaction, 5(2-3), 305-344. DOI: [10.1207/s15327051hci0502&3_6](https://doi.org/10.1207/s15327051hci0502%263_6).

Synopsis: Guindon studies expert software designers and shows design as opportunistic and ill-structured rather than purely top-down. Experts exploit emerging thoughts, constraints, and discoveries.

Major points:

- Design is opportunistic.
- Constraints emerge during work.
- Expert design is not a clean waterfall.
- Rationale matters because the path is non-linear.

AI application: Agent workflows should allow exploration but require rationalized final artifacts. The agent may discover a better approach mid-task, but must record what changed and why.

### A11. Wiedenbeck, Fix, and Scholtz - Mental Representations Of Novice And Expert Programmers (1993)

Source: Susan Wiedenbeck, Vikki Fix, and Jean Scholtz, International Journal of Man-Machine Studies, 39(5), 793-812. DOI: [10.1006/imms.1993.1084](https://doi.org/10.1006/imms.1993.1084).

Synopsis: This empirical work compares novice and expert mental representations. Expert representations are more hierarchical, goal-oriented, connected, and grounded in program text.

Major points:

- Expert comprehension is hierarchical.
- Experts connect code to goals.
- Experts ground mental models in source evidence.
- Novices have less integrated models.

AI application: A strong agent review should demand five things: hierarchy, goals, patterns, links, and source-grounding. If the agent cannot provide them for a risky diff, it probably does not understand the code well enough.

### A12. Walz, Elam, and Curtis - Inside A Software Design Team (1993)

Source: Diane B. Walz, Joyce J. Elam, and Bill Curtis, Communications of the ACM, 36(10), 63-77. DOI: [10.1145/163430.163447](https://doi.org/10.1145/163430.163447).

Synopsis: This longitudinal study observes a software design team and shows how design depends on acquiring, sharing, and integrating knowledge before formal design artifacts appear.

Major points:

- Design knowledge is distributed.
- Teams integrate technical and domain knowledge.
- Informal knowledge exchange precedes formal artifacts.
- Context loss damages design quality.

AI application: Multi-agent coding needs explicit knowledge handoffs between planner, implementer, tester, and reviewer. A handoff should include assumptions, open questions, discarded options, and evidence gathered.

### A13. Kraut and Streeter - Coordination In Software Development (1995)

Source: Robert E. Kraut and Lynn A. Streeter, Communications of the ACM, 38(3), 69-81. DOI: [10.1145/203330.203345](https://doi.org/10.1145/203330.203345).

Synopsis: Kraut and Streeter study coordination in software projects and find that informal peer communication is central, especially under uncertainty.

Major points:

- Coordination is a core software engineering problem.
- Developers use informal communication to resolve uncertainty.
- Dependencies create communication needs.
- Plans and documents do not eliminate coordination.

AI application: Agent systems need escalation paths. When an agent touches unclear ownership, cross-team contracts, or undocumented behavior, it should stop and request domain input rather than silently deciding.

## Synthesis: What Makes Human Engineers And Reviewers Better Than Raw Agents

The classic literature suggests that the best engineers are not magical code emitters. They are high-quality uncertainty reducers. They:

- Convert vague desires into testable requirements.
- Notice missing assumptions.
- Build mental models before editing.
- Keep architectural constraints in mind.
- Make small reversible changes.
- Use tests, static reading, and design reasoning together.
- Ask who loses if the change is wrong.
- Seek counterexamples.
- Preserve rationale for future maintainers.
- Learn from defects and update the process.

The perfect reviewer is not the person who notices every typo. The perfect reviewer is a risk-calibrated defect detector:

- They know which properties matter for this change.
- They review independently before synthesis.
- They use scenarios rather than vibes.
- They separate mechanical checks from judgment.
- They ask for evidence.
- They classify defect classes.
- They protect future maintainability as much as present correctness.
- They know when review ceremony is waste and when it is essential.

AI agents can approximate these behaviors only if the workflow asks for them explicitly and verifies them externally.

## The Agentic Software Engineering Cycle

This is the proposed production-safe cycle for AI coding agents.

### Stage 0: Intake

Outputs:

- User-visible goal.
- In-scope and out-of-scope behavior.
- Acceptance criteria.
- Stakeholder win conditions.
- Risk class.
- Required reviewers.

Gate:

- No coding until the task is testable or explicitly labeled exploratory.

### Stage 1: Context And Architecture Brief

Outputs:

- Relevant files and why.
- Architecture view affected.
- Module boundaries and ownership.
- Public contracts.
- Data/control flow.
- Similar local patterns.
- Unknowns.

Gate:

- Reviewer or agent must reject context that is only lexical and not architectural.

### Stage 2: Design Rationale

Outputs:

- Options considered.
- Chosen approach.
- Rejected alternatives.
- Invariants.
- Compatibility implications.
- Migration/rollback notes if relevant.

Gate:

- For medium/high-risk work, no implementation without rationale.

### Stage 3: Implementation

Rules:

- Small diffs.
- Respect local patterns.
- No new dependencies without verification.
- No broad refactors unless requested.
- Keep risk register updated.

Gate:

- Diff must map each changed file to an acceptance criterion or design rationale.

### Stage 4: Static Reading

Outputs:

- Stepwise abstraction of changed code.
- Interface and integration assumptions.
- Invariant checklist.
- Edge cases.
- Side-effect list.

Gate:

- Static reading must agree with requirements before tests are treated as meaningful.

### Stage 5: Test And Oracle Design

Outputs:

- Tests added/updated.
- Oracle rationale for each important test.
- Coverage and mutation/property/metamorphic checks where useful.
- Regression scope and why.

Gate:

- Generated tests require assertion-quality review.

### Stage 6: Independent Review

Recommended reviewer passes by risk:

- Correctness reviewer.
- Test reviewer.
- Maintainability reviewer.
- API contract reviewer.
- Security reviewer.
- Data migration reviewer.
- Performance reviewer.
- Reliability/SRE reviewer.
- Product/user scenario reviewer.

Gate:

- Reviewers should be independent before synthesis.
- Findings should be deduplicated, not averaged away.

### Stage 7: Release Readiness

Outputs:

- Rollback plan.
- Observability/alert plan.
- Feature flag or staged rollout plan if needed.
- Migration verification.
- Known residual risk.

Gate:

- No release for high-risk changes without operational evidence.

### Stage 8: Learning Loop

Outputs:

- Defect taxonomy.
- Review miss classification.
- Process change.
- Updated prompt/playbook/test template.
- Local experience record.

Gate:

- Escaped defect closure requires a process fix, not only a code fix.

## Practical Templates

### Agent Task Intake Template

```markdown
Goal:

User-visible behavior:

Non-goals:

Acceptance criteria:

Affected stakeholders:
- User:
- Maintainer:
- Operator/SRE:
- Security/privacy:
- Business/product:

Risk class: low | medium | high | critical

Known constraints:

Required evidence before merge:
```

### Agent Design Record Template

```markdown
Problem:

Context used:

Options considered:

Chosen approach:

Why this approach:

Rejected alternatives:

Invariants:

Compatibility concerns:

Tests planned:

Residual risks:
```

### Scenario-Based Review Prompt

```markdown
Review this change from the assigned perspective only.

Perspective:

Scenario to test:

Claims to verify:

Evidence required:

What would make this change unsafe:

Output:
- Findings with severity.
- Missing evidence.
- Suggested test or proof.
- Confidence and residual risk.
```

### AI Defect Classification

Suggested top-level classes:

- Requirement miss.
- Domain assumption miss.
- Wrong file/localization.
- Hallucinated API or dependency.
- Over-broad edit.
- Under-scoped edit.
- Weak or false oracle.
- Test overfit.
- Missing regression.
- Concurrency/state bug.
- Data migration risk.
- Security/privacy regression.
- Performance regression.
- Operability/observability gap.
- Maintainability/architecture regression.
- Review false negative.
- Release/rollback failure.

## Operating Principles For Production Teams

1. Never treat a prompt as a requirement unless it has acceptance criteria.
2. Never treat model confidence as evidence.
3. Never treat passing generated tests as sufficient without oracle review.
4. Never let the same agent generate, review, and certify a high-risk change alone.
5. Never let benchmark scores substitute for local production evals.
6. Require design rationale for medium/high-risk changes.
7. Use independent, scenario-based reviewers for critical diffs.
8. Classify every escaped AI defect and change the workflow.
9. Keep context retrieval architecture-aware.
10. Optimize for defect escape rate, rollback rate, and review rework, not only speed.

## A Production-Safe AI Agent Maturity Model

### Level 1: Assistant

Agents draft code, tests, and explanations. Humans own all context, design, review, and merge decisions.

Required controls:

- Human review.
- Standard CI.
- No autonomous dependency or migration changes.

### Level 2: Repeatable Agent Workflow

Teams use standard intake, design record, test, and review templates.

Required controls:

- Risk classification.
- Evidence checklist.
- Review roles.
- Defect taxonomy.

### Level 3: Defined Agent SDLC

Agent workflows vary by change type and risk class.

Required controls:

- Architecture briefs.
- Scenario-based review.
- Test-oracle review.
- Release readiness gates.

### Level 4: Measured Agent Engineering

Teams track quality outcomes and tune workflows empirically.

Required controls:

- Defect escape metrics.
- Review false-negative tracking.
- Agent/model/scaffold performance by defect class.
- Local private evals.

### Level 5: Learning Organization

Agent workflows improve from every incident, review miss, and production signal.

Required controls:

- Experience factory for agent lessons.
- Rotating contamination-resistant evals.
- Playbook updates tied to defect classes.
- Governance for autonomy expansion.

## Conclusion

The old software-engineering lesson is blunt: code generation is the small visible tip of a larger system. The parts that make human engineering reliable are mostly around the code: requirements, architecture, review, testing, measurement, release control, and learning.

AI coding agents will become production-safe when we stop treating them as genius interns and start treating them as participants in an engineered production system. The aim is not to make agents "more human" by giving them more prose. The aim is to give them the same disciplined cycle that lets humans produce reliable software despite human fallibility.

The missing slogan is:

> Do not prompt an agent to be a great engineer. Build the engineering system that makes great engineering the default path.
