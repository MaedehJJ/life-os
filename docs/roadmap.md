# AI Engineering Roadmap (2027)

Source: Maede's claude.ai chat "AI engineer Roadmap", final version of 10 Dec 2026. That chat built an HTML tracker, `rabobank-learning-tracker.html`, which stores progress in the browser. Full data is in `seed/roadmap.json`: every Tier 1–3 sprint with study items, links, the project brief with acceptance criteria and the article brief. Tier 4 has titles, goals, item ids and project hours. Its item labels and links are in that HTML file, so ask Maede for it if you need them.

## How it works

- **Purpose:** do well on Rabobank's ResGen team, which designs evaluation metrics for other teams, and earn a permanent contract (decided by the end of Q3 2027).
- **Unit of work:** a sprint = study items + a **project** shipped to GitHub (usually 8 h) + an **article** published (3 h), each with acceptance criteria. Maede said the project and article pairs matter most.
- **Pace:** 5 h a week, about 1 h per weekday before work, nothing on weekends. 4 h go to sprints and 1 h to the **weekly radar**: 15 min skimming news, 35 min trying one tool on a real task, 10 min logging an Adopt / Watch / Skip verdict.
- **Start:** Monday 4 January 2027.
- **Order:** Tier 1 agentic stack → Tier 2 Azure → Tier 3 evaluation depth and data science → Tier 4 breadth and depth. AWS Bedrock is parked (no AWS account possible) and not counted.

## The 15 core sprints and when they land at 4 h/week

| # | Tier | Sprint | Hours | Project repo | Done around |
| --- | --- | --- | --- | --- | --- |
| 1 | Agentic stack | Python for agent work | 29 | llm-call-kit | end of Feb 2027 |
| 2 | Agentic stack | LangChain and LangGraph core | 27 | agent-lab | mid Apr |
| 3 | Agentic stack | Multi-agent orchestration | 23 | agent-lab | late May |
| 4 | Agentic stack | Tools and MCP | 23 | eval-results-mcp | early Jul |
| 5 | Agentic stack | Debugging and observability with LangSmith | 24 | agent-lab | mid Aug |
| 6 | Azure | Azure foundations and identity | 25 | azure-identity-lab | late Sep |
| 7 | Azure | Azure OpenAI and Foundry Agent Service | 22 | foundry-agent-port | early Nov |
| 8 | Azure | Infrastructure as Code: Bicep and Terraform | 23 | agent-infra | mid Dec 2027 |
| 9 | Azure | Regulated environments: monitoring, safety, networking | 25 | agent-observability-azure | Jan 2028 |
| 10–15 | Evaluation and DS | Statistics for evaluation → Data science and classical ML → Metric design and experiments → LLM-as-judge and trajectory eval → Eval frameworks other teams adopt → Eval tooling shoot-out | 137 | eval-stats-kit … eval-shootout | Mar–Sep 2028 |
| 16–30 | Breadth and depth | Python depth, data pipelines, Postgres, Docker, ClickHouse, Kubernetes, security agent ×3, vector DBs, internals, fine-tuning ×2, reasoning internals, LangGraph Platform | ~412 | various | 2028–2030 |

Dates assume no weeks off. With six trips and holidays in 2027, expect them 4–6 weeks later.

**The honest picture:** the full plan is 770 h. 2027 holds about 207 h, enough for Tier 1 and most of Tier 2. **Evaluation, the core of her job, lands in 2028** in the current order.

## Decided order (17 Dec 2026)

Azure and evaluation go first: S6, S10, S7, S13, S8, S12, S9, S11, S14, S15, then S1–S5 (S1's Python items ride along S2–S5), then Tier 4. Pace from the plan review: 1.5 h on Mon and Thu, 1 h on Tue, Wed and Fri, ~6 h/week including the radar. On the real year (238 working weekdays, 85% adherence) that's ~200 sprint hours in 2027: all four Azure sprints and four evaluation sprints (S6, S10, S7, S13, S8, S12, S9, S11), six of them before the contract decision on 30 Sep. Tier 1 moves to 2028. The app keeps 4 sprint hours per calendar week as its forecast pace, which averages out the away weeks.

## Earlier order (10 Dec 2026)

Azure and evaluation are both top priority for the new job. Order: S1, S2, then alternating S6, S10, S7, S13, S8, S12, S9, S11, S14, S15, then S3, S4, S5, then Tier 4 (full version, not slimmed). Every sprint ends with a small project and an article; in Tier 4 the reading is optional. The app seeds this as `settings.roadmapSequence` and it can be changed on /roadmap.

**Python spread (10 Dec 2026):** Maede didn't want a long Python-only block, so S1's study items run one per sprint alongside the next five sprints, and S1's project and article follow them (same for Tier 4's B1). Toggle "Spread out / One block" on /roadmap.

## Former open decision (now answered above)

The roadmap chat offered two changes, and she hasn't chosen yet:
1. Move Tier 3 (evaluation) ahead of Tier 2 (Azure), so evaluation work happens in 2027.
2. In Tier 4, skim the reading and keep only the project and article pairs, which roughly halves the list.

## How the app should track it

- Sprints → study items (tick), project (shipped), article (published). Hours derived from what's done.
- Log study minutes from Today in one tap against the current sprint.
- Weekly radar log: tool, verdict, note, date. Show the streak of weeks.
- A rolling forecast like the original tracker: remaining hours ÷ weekly sprint hours, so "this sprint ends around …" and "2027 ends at sprint …" update as she goes.
- Show the current sprint on the Growth area page and in the Year view.
