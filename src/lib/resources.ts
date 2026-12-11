// Generated from web-searched links on 11 Dec 2026. Every URL came from a search result; nothing is guessed.
// Three per learning item: each roadmap study item (by its key in seed/roadmap.json) and each Dutch topic.
// Static on purpose: no table, no migration, no seed step. Edit here and redeploy.

export type ResourceType = "course" | "book" | "docs" | "video" | "article" | "paper" | "practice" | "podcast";
export type Resource = { type: ResourceType; title: string; url: string };

export const RESOURCES: Record<string, Resource[]> = {
  "s1-typing": [
    {"type": "article", "title": "Real Python: Python Type Checking (guide)", "url": "https://realpython.com/python-type-checking"},
    {"type": "docs", "title": "mypy type hints cheat sheet", "url": "https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html"},
    {"type": "practice", "title": "Pluralsight: intro to Python typing (notebook exercises)", "url": "https://github.com/pluralsight/intro-to-python-typing"},
  ],
  "s1-pydantic": [
    {"type": "video", "title": "Real Python video course: Using Pydantic to Simplify Data Validation", "url": "https://realpython.com/courses/pydantic-simplify-data-validation/"},
    {"type": "article", "title": "Real Python: Pydantic, Simplifying Data Validation", "url": "https://realpython.com/python-pydantic/"},
    {"type": "course", "title": "Udemy: Pydantic (Fred Baptiste)", "url": "https://www.udemy.com/course/pydantic"},
  ],
  "s1-asyncio": [
    {"type": "article", "title": "Real Python: Async IO in Python, a complete walkthrough", "url": "https://realpython.com/async-io-python/"},
    {"type": "article", "title": "Real Python: Async programming, from generators to asyncio", "url": "https://realpython.com/python-async-features/"},
    {"type": "book", "title": "Matthew Fowler: Python Concurrency with asyncio (Manning)", "url": "https://www.manning.com/books/python-concurrency-with-asyncio"},
  ],
  "s1-fastapi-async": [
    {"type": "article", "title": "One blocking call freezes every request: def vs async def", "url": "https://dev.to/r9v/one-blocking-call-freezes-every-request-fastapis-def-vs-async-def-52lh"},
    {"type": "article", "title": "Async vs sync functions in FastAPI: when to pick which", "url": "https://leapcell.io/blog/asynchronous-vs-synchronous-functions-in-fastapi-when-to-pick-which"},
    {"type": "course", "title": "ApX course chapter: async/await in FastAPI routes", "url": "https://apxml.com/courses/fastapi-ml-deployment/chapter-5-async-operations-performance/async-await-fastapi-routes"},
  ],
  "s1-pytest": [
    {"type": "book", "title": "Brian Okken: Python Testing with pytest, 2nd ed.", "url": "https://www.oreilly.com/library/view/python-testing-with/9781680509427/"},
    {"type": "course", "title": "Microsoft Learn: Advanced testing with pytest", "url": "https://learn.microsoft.com/en-us/training/modules/python-advanced-pytest/"},
    {"type": "docs", "title": "pytest-asyncio: parametrizing async tests", "url": "https://pytest-asyncio.readthedocs.io/en/stable/how-to-guides/parametrize_with_asyncio.html"},
  ],
  "s2-baE": [
    {"type": "video", "title": "Barry Zhang (Anthropic): How we build effective agents, AI Engineer Summit talk", "url": "https://ai.engineer/talks/effective-ai-agents"},
    {"type": "article", "title": "Simon Willison's notes on Building effective agents", "url": "https://simonwillison.net/2024/Dec/20/building-effective-agents"},
    {"type": "course", "title": "DeepLearning.AI: AI Agents in LangGraph (short course)", "url": "https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph"},
  ],
  "s2-weng": [
    {"type": "paper", "title": "Survey: Understanding the planning of LLM agents", "url": "https://arxiv.org/abs/2402.02716"},
    {"type": "paper", "title": "Survey: LLMs as autonomous agents and tool users", "url": "https://arxiv.org/abs/2508.17281"},
    {"type": "paper", "title": "An in-depth survey of LLM-based AI agents", "url": "https://arxiv.org/abs/2309.14365"},
  ],
  "s2-lc": [
    {"type": "docs", "title": "LangChain concepts: LangChain Expression Language (LCEL)", "url": "https://python.langchain.com/docs/concepts/lcel"},
    {"type": "article", "title": "Pinecone: LangChain Expression Language explained", "url": "https://www.pinecone.io/learn/series/langchain/langchain-expression-language/"},
    {"type": "course", "title": "DeepLearning.AI lesson: LCEL (Functions, Tools and Agents with LangChain)", "url": "https://learn.deeplearning.ai/functions-tools-agents-langchain/lesson/3/langchain-expression-language-%28lcel%29"},
  ],
  "s2-lg-core": [
    {"type": "course", "title": "LangChain Academy: Introduction to LangGraph (free)", "url": "https://academy.langchain.com/courses/intro-to-langgraph"},
    {"type": "article", "title": "Real Python: LangGraph, build stateful AI agents", "url": "https://realpython.com/langgraph-python/"},
    {"type": "docs", "title": "LangGraph docs: Use the Graph API (state, reducers, edges)", "url": "https://docs.langchain.com/oss/langgraph/use-graph-api"},
  ],
  "s2-lg-persist": [
    {"type": "docs", "title": "LangGraph docs: Interrupts (human-in-the-loop)", "url": "https://docs.langchain.com/oss/python/langgraph/interrupts"},
    {"type": "docs", "title": "LangGraph docs: Checkpointers", "url": "https://docs.langchain.com/oss/langgraph/checkpointers"},
    {"type": "article", "title": "Interrupts and Commands in LangGraph: human-in-the-loop workflows", "url": "https://dev.to/jamesbmour/interrupts-and-commands-in-langgraph-building-human-in-the-loop-workflows-4ngl"},
  ],
  "s3-patterns": [
    {"type": "article", "title": "Anthropic: How we built our multi-agent research system", "url": "https://www.anthropic.com/engineering/multi-agent-research-system"},
    {"type": "article", "title": "ByteByteGo: How Anthropic built a multi-agent research system", "url": "https://blog.bytebytego.com/p/how-anthropic-built-a-multi-agent"},
    {"type": "article", "title": "Simon Willison's notes on the multi-agent research system", "url": "https://simonwillison.net/2025/Jun/14/multi-agent-research-system/"},
  ],
  "s3-supervisor": [
    {"type": "docs", "title": "LangChain docs: Multi-agent systems (supervisor, handoffs)", "url": "https://docs.langchain.com/oss/python/multi-agent"},
    {"type": "article", "title": "Towards Data Science: How agent handoffs work in multi-agent systems", "url": "https://towardsdatascience.com/how-agent-handoffs-work-in-multi-agent-systems/"},
    {"type": "practice", "title": "LangGraph + MCP: build a supervisor multi-agent system (walkthrough)", "url": "https://dev.to/jangwook_kim_e31e7291ad98/langgraph-mcp-build-a-supervisor-multi-agent-system-25jg"},
  ],
  "s3-command-send": [
    {"type": "docs", "title": "LangGraph docs: Send and Command", "url": "https://docs.langchain.com/oss/python/langgraph/graph-api-send-command"},
    {"type": "article", "title": "Map-reduce with the Send API in LangGraph", "url": "https://dev.to/aiengineering/map-reduce-with-the-send-api-in-langgraph-1p5o"},
    {"type": "article", "title": "LangChain forum: best practices for parallel nodes (fan-outs)", "url": "https://forum.langchain.com/t/best-practices-for-parallel-nodes-fanouts/1900"},
  ],
  "s4-tools": [
    {"type": "docs", "title": "Claude docs: Define tools", "url": "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools"},
    {"type": "docs", "title": "OpenAI docs: Function calling (strict schemas)", "url": "https://developers.openai.com/api/docs/guides/function-calling"},
    {"type": "article", "title": "OpenAI tool JSON schema explained", "url": "https://medium.com/@laurentkubaski/openai-tool-schema-explained-05a5ce0e80f8"},
  ],
  "s4-mcp": [
    {"type": "course", "title": "Anthropic Academy: Introduction to Model Context Protocol (free)", "url": "https://anthropic.skilljar.com/introduction-to-model-context-protocol"},
    {"type": "course", "title": "DeepLearning.AI: MCP, Build rich-context AI apps with Anthropic", "url": "https://www.deeplearning.ai/short-courses/mcp-build-rich-context-ai-apps-with-anthropic"},
    {"type": "course", "title": "Coursera: Introduction to Model Context Protocol", "url": "https://www.coursera.org/learn/introduction-to-model-context-protocol"},
  ],
  "s4-lc-tools": [
    {"type": "practice", "title": "langchain-mcp-adapters (GitHub README with examples)", "url": "https://github.com/langchain-ai/langchain-mcp-adapters"},
    {"type": "docs", "title": "LangChain docs: MCP tools", "url": "https://docs.langchain.com/oss/python/langchain/mcp/tools"},
    {"type": "article", "title": "The complete guide to langchain-mcp-adapters", "url": "https://medium.com/@deepakkamboj/the-complete-guide-to-langchain-mcp-adapters-bridging-langchain-and-model-context-protocol-3f5507cbd3ca"},
  ],
  "s4-schemas": [
    {"type": "course", "title": "DeepLearning.AI: Pydantic for LLM workflows (tool-calling lesson)", "url": "https://learn.deeplearning.ai/courses/pydantic-for-llm-workflows/lesson/kqf4l/tool-calling"},
    {"type": "practice", "title": "Instructor: structured outputs with Pydantic validation and retries", "url": "https://python.useinstructor.com"},
    {"type": "article", "title": "LangChain KB: LLM not following nested tool schema? Use strict=True", "url": "https://kb.langchain.com/articles/2731242163-llm-not-following-nested-tool-schema-use-strict-true"},
  ],
  "s5-tracing": [
    {"type": "course", "title": "LangChain Academy: Introduction to LangSmith (free)", "url": "https://academy.langchain.com/courses/intro-to-langsmith"},
    {"type": "docs", "title": "LangSmith docs: Add metadata and tags to traces", "url": "https://docs.langchain.com/langsmith/add-metadata-tags"},
    {"type": "docs", "title": "LangSmith docs: Filter traces", "url": "https://docs.langchain.com/langsmith/filter-traces-in-application"},
  ],
  "s5-datasets": [
    {"type": "docs", "title": "LangSmith docs: Evaluation concepts", "url": "https://docs.langchain.com/langsmith/evaluation-concepts"},
    {"type": "article", "title": "LangChain blog: Regression testing with LangSmith", "url": "https://www.langchain.com/blog/regression-testing"},
    {"type": "article", "title": "Microsoft: How to test AI agents with LangSmith, a complete guide", "url": "https://techcommunity.microsoft.com/blog/azuredevcommunityblog/how-to-test-ai-agents-with-langsmith-a-complete-guide/4515972"},
  ],
  "s5-studio": [
    {"type": "docs", "title": "LangSmith docs: Studio", "url": "https://docs.langchain.com/langgraph-platform/langgraph-studio"},
    {"type": "docs", "title": "LangGraph docs: Time travel (replay and fork state)", "url": "https://docs.langchain.com/oss/python/langgraph/use-time-travel"},
    {"type": "article", "title": "LangGraph Studio: visual debugger for agent graphs", "url": "https://www.markaicode.com/langgraph-studio-visual-debugger-agent-graphs/"},
  ],
  "s5-prompts": [
    {"type": "docs", "title": "LangSmith docs: Manage prompts (commits and tags)", "url": "https://docs.langchain.com/langsmith/manage-prompts"},
    {"type": "article", "title": "LaunchDarkly: Prompt versioning and management", "url": "https://launchdarkly.com/blog/prompt-versioning-and-management/"},
    {"type": "article", "title": "Version control for prompts: patterns, guardrails and CI", "url": "https://dev.to/debmckinney/version-control-for-prompt-management-practical-patterns-guardrails-and-ci-for-reliable-llm-apps-54gg"},
  ],
  "s6-account": [
    {"type": "course", "title": "Microsoft Learn guided project: Set up cost guardrails in Azure", "url": "https://learn.microsoft.com/en-us/training/modules/guided-project-cost-guardrails"},
    {"type": "course", "title": "Microsoft Learn: Analyze costs and create budgets with Cost Management", "url": "https://learn.microsoft.com/en-us/training/modules/analyze-costs-create-budgets-azure-cost-management/1-introduction"},
    {"type": "docs", "title": "Azure docs: Cost Management best practices", "url": "https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/cost-mgt-best-practices"},
  ],
  "s6-arm": [
    {"type": "course", "title": "Microsoft Learn: Describe the core architectural components of Azure (AZ-900)", "url": "https://learn.microsoft.com/en-us/training/modules/describe-core-architectural-components-of-azure/"},
    {"type": "course", "title": "Microsoft Learn: Use Azure Resource Manager", "url": "https://learn.microsoft.com/training/modules/use-azure-resource-manager/1-introduction"},
    {"type": "docs", "title": "Cloud Adoption Framework: How Azure Resource Manager works", "url": "https://learn.microsoft.com/azure/cloud-adoption-framework/get-started/how-azure-resource-manager-works"},
  ],
  "s6-mi": [
    {"type": "docs", "title": "Assign a managed identity access to an Azure resource", "url": "https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/how-to-assign-access-azure-resource"},
    {"type": "course", "title": "Microsoft Learn path AZ-104: Manage identities and governance in Azure", "url": "https://learn.microsoft.com/en-us/training/paths/az-104-manage-identities-governance"},
    {"type": "docs", "title": "Assign Azure roles with the Azure CLI", "url": "https://learn.microsoft.com/en-us/azure/role-based-access-control/role-assignments-cli"},
  ],
  "s6-dac": [
    {"type": "docs", "title": "Azure SDK for Python: credential chains explained", "url": "https://learn.microsoft.com/azure/developer/python/sdk/authentication/credential-chains"},
    {"type": "docs", "title": "Authenticate Python apps during local development with developer accounts", "url": "https://learn.microsoft.com/azure/developer/python/sdk/authentication-local-development-dev-accounts"},
    {"type": "docs", "title": "Azure Identity client library for Python (README with examples)", "url": "https://learn.microsoft.com/en-us/python/api/overview/azure/identity-readme"},
  ],
  "s6-kv": [
    {"type": "docs", "title": "Key Vault: Azure RBAC vs access policies", "url": "https://learn.microsoft.com/en-us/azure/key-vault/general/rbac-access-policy"},
    {"type": "course", "title": "Microsoft Learn: Configure access to Azure Key Vault", "url": "https://learn.microsoft.com/en-us/training/modules/configure-secure-key-vault/3-configure-access"},
    {"type": "docs", "title": "Migrate Key Vault from access policies to RBAC", "url": "https://learn.microsoft.com/azure/key-vault/general/rbac-migration"},
  ],
  "s7-foundry": [
    {"type": "course", "title": "Microsoft Learn path: Develop AI agents on Azure", "url": "https://learn.microsoft.com/en-us/training/paths/develop-ai-agents-on-azure"},
    {"type": "docs", "title": "Foundry quickstart: create a prompt agent", "url": "https://learn.microsoft.com/azure/foundry/agents/quickstarts/prompt-agent"},
    {"type": "course", "title": "Microsoft Learn module: Develop an AI agent with Foundry Agent Service", "url": "https://learn.microsoft.com/en-us/training/modules/develop-ai-agent-azure"},
  ],
  "s7-aoai": [
    {"type": "docs", "title": "Azure OpenAI deployment types (standard, global, provisioned)", "url": "https://learn.microsoft.com/azure/ai-services/openai/how-to/deployment-types"},
    {"type": "docs", "title": "Azure OpenAI quotas and limits", "url": "https://learn.microsoft.com/azure/foundry/openai/quotas-limits"},
    {"type": "docs", "title": "How to configure content filters", "url": "https://learn.microsoft.com/azure/ai-foundry/openai/how-to/content-filters"},
  ],
  "s7-auth": [
    {"type": "practice", "title": "Azure-Samples: azure-openai-keyless-python", "url": "https://github.com/Azure-Samples/azure-openai-keyless-python"},
    {"type": "article", "title": "Microsoft dev blog: Using keyless authentication with Azure OpenAI", "url": "https://techcommunity.microsoft.com/blog/azuredevcommunityblog/using-keyless-authentication-with-azure-openai/4111521"},
    {"type": "course", "title": "Microsoft Learn: Keyless authentication methods (Azure OpenAI, Python)", "url": "https://learn.microsoft.com/en-us/training/modules/intro-azure-openai-managed-identity-auth-python/3-keyless-authentication-methods"},
  ],
  "s8-bicep": [
    {"type": "course", "title": "Microsoft Learn path: Advanced Bicep", "url": "https://learn.microsoft.com/en-us/training/paths/advanced-bicep"},
    {"type": "article", "title": "Microsoft Tech Community: Getting started with Azure Bicep", "url": "https://techcommunity.microsoft.com/blog/itopstalkblog/getting-started-with-azure-bicep/3064214"},
    {"type": "docs", "title": "Bicep what-if: preview changes before deploying", "url": "https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if"},
  ],
  "s8-path": [
    {"type": "docs", "title": "All Microsoft Learn modules for Bicep", "url": "https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/learn-bicep"},
    {"type": "course", "title": "Microsoft Learn: Preview Azure deployment changes with what-if", "url": "https://learn.microsoft.com/en-us/training/modules/arm-template-whatif"},
    {"type": "course", "title": "Microsoft Learn: Preview and approve a Bicep deployment in GitHub Actions", "url": "https://learn.microsoft.com/en-us/training/modules/test-bicep-code-using-github-actions/6-preview-approve-deployment"},
  ],
  "s8-tf": [
    {"type": "course", "title": "HashiCorp tutorials: Get started with Terraform on Azure", "url": "https://developer.hashicorp.com/terraform/tutorials/azure-get-started"},
    {"type": "article", "title": "DataCamp: Terraform on Azure tutorial", "url": "https://www.datacamp.com/tutorial/terraform-on-azure"},
    {"type": "book", "title": "Yevgeniy Brikman: Terraform Up and Running, 3rd ed.", "url": "https://www.oreilly.com/library/view/terraform-up-and/9781098116736/"},
  ],
  "s9-otel": [
    {"type": "course", "title": "Microsoft Learn: Instrument an app with OpenTelemetry", "url": "https://learn.microsoft.com/en-us/training/modules/instrument-app-opentelemetry/"},
    {"type": "docs", "title": "OpenTelemetry Python: Getting started by example", "url": "https://opentelemetry.io/docs/languages/python/getting-started/"},
    {"type": "docs", "title": "Foundry: Trace LangChain apps with OpenTelemetry", "url": "https://learn.microsoft.com/en-us/azure/foundry/how-to/develop/langchain-traces"},
  ],
  "s9-safety": [
    {"type": "docs", "title": "Quickstart: Prompt Shields", "url": "https://learn.microsoft.com/en-us/azure/ai-services/content-safety/quickstart-jailbreak"},
    {"type": "course", "title": "Microsoft Learn exercise: Prompt shields in Content Safety Studio", "url": "https://learn.microsoft.com/en-us/training/modules/moderate-content-detect-harm-azure-ai-content-safety-studio/8-exercise-prompt-shields"},
    {"type": "docs", "title": "Foundry: default safety policies for Azure OpenAI", "url": "https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/default-safety-policies"},
  ],
  "s9-pe": [
    {"type": "docs", "title": "Azure Architecture Center: Baseline Foundry chat reference architecture", "url": "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/architecture/baseline-microsoft-foundry-chat"},
    {"type": "docs", "title": "Cloud Adoption Framework: networking for AI workloads", "url": "https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ai/platform/networking"},
    {"type": "article", "title": "Your private endpoint does not cover agent egress: locking down Foundry", "url": "https://techcommunity.microsoft.com/blog/azurearchitectureblog/your-private-endpoint-does-not-cover-agent-egress-locking-down-azure-ai-foundry-/4547864"},
  ],
  "s9-aml": [
    {"type": "docs", "title": "Quickstart: Azure Machine Learning in a day", "url": "https://learn.microsoft.com/en-gb/azure/machine-learning/tutorial-azure-ml-in-a-day"},
    {"type": "docs", "title": "Tutorial: Train a model in Azure Machine Learning", "url": "https://learn.microsoft.com/en-us/azure/machine-learning/tutorial-train-model"},
    {"type": "practice", "title": "Azure ML SDK v2 end-to-end tutorials (samples)", "url": "https://learn.microsoft.com/en-us/samples/azure/azureml-examples/azure-machine-learning-sdk-v2-end-to-end-tutorials"},
  ],
  "s10-hyp": [
    {"type": "book", "title": "Bruce, Bruce and Gedeck: Practical Statistics for Data Scientists, 2nd ed.", "url": "https://www.oreilly.com/library/view/practical-statistics-for/9781492072935/"},
    {"type": "course", "title": "Spotify Confidence bootcamp: a primer on hypothesis testing", "url": "https://confidence.spotify.com/bootcamp/hypothesis-testing/introduction"},
    {"type": "paper", "title": "Anthropic: A statistical approach to model evals (error bars)", "url": "https://www.anthropic.com/engineering/statistical-approach-to-model-evals"},
  ],
  "s10-boot": [
    {"type": "article", "title": "Towards Data Science: Bootstrapping vs permutation testing", "url": "https://towardsdatascience.com/bootstrapping-vs-permutation-testing-a30237795970/"},
    {"type": "book", "title": "Computational statistics notes: resampling, permutation testing and bootstrap", "url": "https://cs.helsinki.fi/u/ahonkela/teaching/compstats1/book/resampling-permutation-testing-and-bootstrap.html"},
    {"type": "article", "title": "Statistics by Jim: Introduction to bootstrapping", "url": "https://statisticsbyjim.com/hypothesis-testing/bootstrapping/"},
  ],
  "s10-power": [
    {"type": "article", "title": "Machine Learning Mastery: Statistical power and power analysis in Python", "url": "https://machinelearningmastery.com/statistical-power-and-power-analysis-in-python/"},
    {"type": "book", "title": "Statistical Thinking for the 21st Century (Python): statistical power", "url": "https://statsthinking21.github.io/statsthinking21-python/09-StatisticalPower.html"},
    {"type": "paper", "title": "Miller: Adding error bars to evals (arXiv 2411.00640), section on power", "url": "https://arxiv.org/abs/2411.00640"},
  ],
  "s10-multi": [
    {"type": "book", "title": "Alex Reinhart: Statistics Done Wrong (free online)", "url": "https://stats.libretexts.org/Bookshelves/Introductory_Statistics/Statistics_Done_Wrong_(Reinhart)"},
    {"type": "docs", "title": "Wikipedia: Multiple comparisons problem", "url": "https://en.wikipedia.org/wiki/Multiple_comparisons_problem"},
    {"type": "course", "title": "Penn State STAT 555: multiple testing and FDR", "url": "https://online.stat.psu.edu/stat555/print/book/export/html/56"},
  ],
  "s11-intro": [
    {"type": "course", "title": "Google Machine Learning Crash Course (refreshed 2024)", "url": "https://developers.google.com/machine-learning/crash-course"},
    {"type": "course", "title": "Inria: Machine learning in Python with scikit-learn (free MOOC)", "url": "https://inria.github.io/scikit-learn-mooc"},
    {"type": "book", "title": "Aurélien Géron: Hands-On Machine Learning, 3rd ed.", "url": "https://www.oreilly.com/library/view/hands-on-machine-learning-with-scikit-learn-keras-and-tensorflow/9781098125967/"},
  ],
  "s11-inter": [
    {"type": "docs", "title": "scikit-learn: Common pitfalls and recommended practices (leakage)", "url": "https://scikit-learn.org/stable/common_pitfalls.html"},
    {"type": "article", "title": "Towards Data Science: Five hidden causes of data leakage", "url": "https://towardsdatascience.com/five-hidden-causes-of-data-leakage-you-should-be-aware-of-e44df654f185"},
    {"type": "video", "title": "StatQuest: Machine Learning playlist (bias/variance, cross-validation)", "url": "https://www.classcentral.com/course/youtube-machine-learning-90293"},
  ],
  "s11-rules": [
    {"type": "book", "title": "Chip Huyen: Designing Machine Learning Systems", "url": "https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/"},
    {"type": "article", "title": "Eugene Yan: Patterns for building LLM-based systems and products", "url": "https://eugeneyan.com/writing/llm-patterns/"},
    {"type": "article", "title": "O'Reilly: What we learned from a year of building with LLMs", "url": "https://www.oreilly.com/radar/what-we-learned-from-a-year-of-building-with-llms-part-i/"},
  ],
  "s12-evals": [
    {"type": "article", "title": "Hamel Husain and Shreya Shankar: AI Evals FAQ", "url": "https://hamel.dev/blog/posts/evals-faq/"},
    {"type": "course", "title": "Maven: AI Evals for Engineers and PMs (Husain and Shankar)", "url": "https://maven.com/parlance-labs/evals"},
    {"type": "course", "title": "Hamel Husain: free evals email course", "url": "https://ai.hamel.dev/eval-course"},
  ],
  "s12-field": [
    {"type": "article", "title": "Hamel Husain: Why error analysis matters and how to do it (Evals FAQ)", "url": "https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html"},
    {"type": "practice", "title": "Langfuse cookbook: Error analysis for LLM applications", "url": "https://langfuse.com/guides/cookbook/error-analysis-llm-applications"},
    {"type": "paper", "title": "Shankar et al.: Who Validates the Validators? (criteria drift)", "url": "https://arxiv.org/abs/2404.12272"},
  ],
  "s12-skeval": [
    {"type": "course", "title": "Google ML Crash Course: accuracy, precision, recall and related metrics", "url": "https://developers.google.com/machine-learning/crash-course/classification/precision-and-recall"},
    {"type": "course", "title": "Google ML Crash Course: ROC and AUC", "url": "https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc"},
    {"type": "docs", "title": "scikit-learn: Probability calibration", "url": "https://scikit-learn.org/stable/modules/calibration.html"},
  ],
  "s12-ab": [
    {"type": "book", "title": "Kohavi, Tang and Xu: Trustworthy Online Controlled Experiments", "url": "https://www.cambridge.org/core/books/trustworthy-online-controlled-experiments/D97B26382EB0EB2DC2019A7A7B518F59"},
    {"type": "course", "title": "Udacity (by Google): A/B Testing, free course", "url": "https://www.udacity.com/course/ab-testing--ud257"},
    {"type": "article", "title": "Spotify Confidence: The peeking problem 2.0", "url": "https://confidence.spotify.com/blog/peeking-problem-part-1"},
  ],
  "s13-yan": [
    {"type": "paper", "title": "Survey: A Survey on LLM-as-a-Judge (arXiv 2411.15594)", "url": "https://arxiv.org/abs/2411.15594"},
    {"type": "paper", "title": "From Generation to Judgment: opportunities and challenges of LLM-as-a-judge", "url": "https://arxiv.org/abs/2411.16594"},
    {"type": "article", "title": "Arize: Breaking down EvalGen, who validates the validators", "url": "https://arize.com/blog/breaking-down-evalgen-who-validates-the-validators/"},
  ],
  "s13-hamel": [
    {"type": "article", "title": "Towards Data Science: How to create an LLM judge that aligns with human labels", "url": "https://towardsdatascience.com/how-to-create-an-llm-judge-that-aligns-with-human-labels/"},
    {"type": "practice", "title": "Ragas how-to: Align an LLM-as-judge with human labels", "url": "https://docs.ragas.io/en/latest/howtos/applications/align-llm-as-judge/"},
    {"type": "article", "title": "Evidently: How to align an LLM judge with human labels", "url": "https://www.evidentlyai.com/blog/how-to-align-llm-judge-with-human-labels"},
  ],
  "s13-mtbench": [
    {"type": "paper", "title": "Judging the Judges: position bias in pairwise LLM-as-judge", "url": "https://arxiv.org/abs/2406.07791"},
    {"type": "paper", "title": "Justice or Prejudice? Quantifying biases in LLM-as-a-judge", "url": "https://arxiv.org/abs/2410.02736"},
    {"type": "article", "title": "Arize: Anthropic's tips on building evals you can trust", "url": "https://arize.com/blog/anthropic-tips-how-to-build-evals-you-can-trust/"},
  ],
  "s13-traj": [
    {"type": "course", "title": "DeepLearning.AI: Evaluating AI Agents (short course)", "url": "https://www.deeplearning.ai/short-courses/evaluating-ai-agents"},
    {"type": "article", "title": "Anthropic: Demystifying evals for AI agents", "url": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"},
    {"type": "practice", "title": "agentevals: trajectory match and LLM-judge evaluators (GitHub)", "url": "https://github.com/langchain-ai/agentevals"},
  ],
  "s14-chip": [
    {"type": "article", "title": "Notes on AI Engineering ch. 3: Evaluation methodology", "url": "https://vionwinnie.github.io/engineering/ai-engineering-ch3-evaluation"},
    {"type": "article", "title": "The Pragmatic Engineer: The AI engineering stack (with Chip Huyen)", "url": "https://newsletter.pragmaticengineer.com/p/the-ai-engineering-stack"},
    {"type": "practice", "title": "Chip Huyen's AI Engineering book resources repo", "url": "https://github.com/chiphuyen/aie-book"},
  ],
  "s14-ci": [
    {"type": "docs", "title": "promptfoo: GitHub Action integration", "url": "https://www.promptfoo.dev/docs/integrations/github-action"},
    {"type": "article", "title": "Testing LLM prompts like code: regression evals in CI/CD with promptfoo", "url": "https://medium.com/@alexrodriguesj/testing-llm-prompts-like-code-regression-evals-in-ci-cd-with-promptfoo-5242b4dcb9be"},
    {"type": "article", "title": "Langfuse: LLM regression testing", "url": "https://langfuse.com/resources/engineering/llm-regression-testing"},
  ],
  "s14-cards": [
    {"type": "paper", "title": "Gebru et al.: Datasheets for Datasets", "url": "https://arxiv.org/abs/1803.09010"},
    {"type": "docs", "title": "Hugging Face: Annotated model card template", "url": "https://huggingface.co/docs/hub/model-card-annotated"},
    {"type": "docs", "title": "Hugging Face: Model card guidebook", "url": "https://huggingface.co/docs/hub/en/model-card-guidebook"},
  ],
  "s14-golden": [
    {"type": "article", "title": "Langfuse: Golden dataset evaluation", "url": "https://langfuse.com/resources/engineering/golden-dataset-evaluation"},
    {"type": "article", "title": "Hamel Husain: best approach for generating synthetic eval data", "url": "https://hamel.dev/blog/posts/evals-faq/what-is-the-best-approach-for-generating-synthetic-data.html"},
    {"type": "paper", "title": "Evaluation data contamination in LLMs: how to measure it and when it matters", "url": "https://arxiv.org/abs/2411.03923"},
  ],
  "s15-ragas": [
    {"type": "paper", "title": "Es et al.: Ragas, automated evaluation of RAG (arXiv)", "url": "https://arxiv.org/abs/2309.15217"},
    {"type": "article", "title": "DataCamp: RAG evaluation with Ragas", "url": "https://www.datacamp.com/tutorial/rag-evaluation-with-ragas"},
    {"type": "practice", "title": "IBM tutorial: Evaluate a RAG pipeline with Ragas in Python", "url": "https://www.ibm.com/think/tutorials/evaluate-rag-pipeline-using-ragas-in-python-with-watsonx"},
  ],
  "s15-deepeval": [
    {"type": "docs", "title": "DeepEval: unit testing in CI/CD", "url": "https://deepeval.com/docs/evaluation-unit-testing-in-ci-cd"},
    {"type": "practice", "title": "DeepEval GitHub README (quickstart examples)", "url": "https://github.com/confident-ai/deepeval"},
    {"type": "article", "title": "SitePoint: Testing AI agents, deterministic evaluation in a non-deterministic world", "url": "https://www.sitepoint.com/testing-ai-agents-deterministic-evaluation-in-a-non-deterministic-world/"},
  ],
  "s15-foundry": [
    {"type": "docs", "title": "Evaluate generative AI apps locally with the Azure AI Evaluation SDK", "url": "https://learn.microsoft.com/en-us/azure/ai-studio/how-to/develop/evaluate-sdk"},
    {"type": "docs", "title": "Azure AI Evaluation client library for Python (README)", "url": "https://learn.microsoft.com/python/api/overview/azure/ai-evaluation-readme"},
    {"type": "docs", "title": "Evaluate agents with the Azure AI Evaluation SDK", "url": "https://learn.microsoft.com/en-gb/azure/ai-foundry/how-to/develop/agent-evaluate-sdk"},
  ],
  "s15-foundry-run": [
    {"type": "docs", "title": "Foundry: Evaluate a generative AI app (how-to)", "url": "https://learn.microsoft.com/azure/foundry/how-to/evaluate-generative-ai-app"},
    {"type": "course", "title": "Microsoft Learn: Evaluate generative AI performance in the Foundry portal", "url": "https://learn.microsoft.com/en-us/training/modules/evaluate-models-azure-ai-studio"},
    {"type": "course", "title": "Microsoft Learn: Run evaluations and generate synthetic datasets", "url": "https://learn.microsoft.com/training/modules/run-evaluations-generate-synthetic-datasets"},
  ],
  "s15-langfuse": [
    {"type": "docs", "title": "Langfuse: Self-host with Docker Compose", "url": "https://langfuse.com/self-hosting/deployment/docker-compose"},
    {"type": "video", "title": "Langfuse: Run Langfuse locally (video guide)", "url": "https://langfuse.com/guides/videos/run-langfuse-locally"},
    {"type": "article", "title": "Langfuse vs LangSmith vs Phoenix vs Arize: one app, four stacks", "url": "https://dev.to/gabrielanhaia/langfuse-vs-langsmith-vs-phoenix-vs-arize-one-app-four-stacks-1be7"},
  ],
  "s15-phoenix": [
    {"type": "docs", "title": "Phoenix quickstart", "url": "https://arize.com/docs/phoenix/quickstart"},
    {"type": "practice", "title": "Phoenix tutorial: text-to-SQL tracing and evals", "url": "https://arize.com/resource/phoenix-text-to-sql-tutorial"},
    {"type": "docs", "title": "Phoenix vs Langfuse: key differences (Arize FAQ)", "url": "https://arize.com/docs/phoenix/learn/resources/faqs/langfuse-alternatives"},
  ],
  "py-oop-decorators": [
    {"type": "article", "title": "Real Python: Primer on Python decorators", "url": "https://realpython.com/primer-on-python-decorators"},
    {"type": "video", "title": "Real Python video course: OOP in Python, a conceptual primer", "url": "https://realpython.com/courses/python-object-oriented-programming-oop/"},
    {"type": "book", "title": "Luciano Ramalho: Fluent Python, 2nd ed.", "url": "https://www.oreilly.com/library/view/fluent-python-2nd/9781492056348/"},
  ],
  "py-dunders-closures": [
    {"type": "article", "title": "Real Python: Python's magic (dunder) methods", "url": "https://realpython.com/python-magic-methods/"},
    {"type": "book", "title": "Fluent Python ch. 1: The Python Data Model", "url": "https://oreilly.com/library/view/fluent-python-2nd/9781492056348/ch01.html"},
    {"type": "course", "title": "UC Irvine ICS 33 notes: The Python data model", "url": "https://ics.uci.edu/~thornton/ics33/Notes/PythonDataModel/"},
  ],
  "py-packaging": [
    {"type": "docs", "title": "Python Packaging User Guide: Packaging Python projects", "url": "https://packaging.python.org/en/latest/tutorials/packaging-projects/"},
    {"type": "article", "title": "Real Python: How to manage Python projects with pyproject.toml", "url": "https://realpython.com/python-pyproject-toml/"},
    {"type": "docs", "title": "Writing your pyproject.toml", "url": "https://packaging.python.org/guides/writing-pyproject-toml/"},
  ],
  "design-patterns": [
    {"type": "docs", "title": "Brandon Rhodes: Python Design Patterns guide", "url": "https://python-patterns.guide/"},
    {"type": "practice", "title": "Refactoring.Guru: design patterns in Python (code examples)", "url": "https://github.com/RefactoringGuru/design-patterns-python"},
    {"type": "book", "title": "Percival and Gregory: Architecture Patterns with Python (Cosmic Python)", "url": "https://www.oreilly.com/library/view/architecture-patterns-with/9781492052197/"},
  ],
  "solid-clean-code": [
    {"type": "article", "title": "Real Python: SOLID principles in Python", "url": "https://realpython.com/solid-principles-python/"},
    {"type": "book", "title": "John Ousterhout: A Philosophy of Software Design", "url": "https://web.stanford.edu/~ouster/cgi-bin/book.php"},
    {"type": "article", "title": "Summary of A Philosophy of Software Design", "url": "https://dev.to/carstenbehrens/summary-of-a-philosophy-of-software-design-by-john-ousterhout-c52"},
  ],
  "pandas-numpy": [
    {"type": "book", "title": "Wes McKinney: Python for Data Analysis, 3rd ed.", "url": "https://www.oreilly.com/library/view/python-for-data/9781098104023/"},
    {"type": "practice", "title": "pydata-book: notebooks for every chapter (GitHub)", "url": "https://github.com/wesm/pydata-book"},
    {"type": "book", "title": "Matt Harrison: Effective Pandas", "url": "https://leanpub.com/effective-pandas"},
  ],
  "data-pipelines": [
    {"type": "book", "title": "Reis and Housley: Fundamentals of Data Engineering", "url": "https://www.oreilly.com/library/view/fundamentals-of-data/9781098108298/"},
    {"type": "course", "title": "DataTalksClub: Data Engineering Zoomcamp (free)", "url": "https://github.com/datatalksclub/data-engineering-zoomcamp"},
    {"type": "docs", "title": "Azure Architecture Center: Extract, transform and load (ETL)", "url": "https://learn.microsoft.com/azure/architecture/data-guide/relational-data/etl"},
  ],
  "data-quality": [
    {"type": "docs", "title": "Pandera: open-source dataframe validation", "url": "https://pandera.readthedocs.io/en/latest/"},
    {"type": "course", "title": "UBC: Python data validation with Pandera (lecture notes)", "url": "https://ubc-dsci.github.io/reproducible-and-trustworthy-workflows-for-data-science/lectures/135-data_validation-python-pandera.html"},
    {"type": "article", "title": "DataCamp: Great Expectations tutorial", "url": "https://www.datacamp.com/tutorial/great-expectations-tutorial"},
  ],
  "sql-fundamentals-refresh": [
    {"type": "practice", "title": "SQLBolt: interactive SQL lessons", "url": "https://sqlbolt.com/"},
    {"type": "practice", "title": "PostgreSQL Exercises (pgexercises)", "url": "https://pgexercises.com/"},
    {"type": "course", "title": "Mode SQL tutorial: window functions", "url": "https://mode.com/sql-tutorial/sql-window-functions"},
  ],
  "pg-indexing": [
    {"type": "book", "title": "Markus Winand: Use The Index, Luke (free online)", "url": "https://use-the-index-luke.com/"},
    {"type": "article", "title": "thoughtbot: Reading a Postgres EXPLAIN ANALYZE query plan", "url": "https://thoughtbot.com/blog/reading-an-explain-analyze-query-plan"},
    {"type": "docs", "title": "PostgreSQL docs: Using EXPLAIN", "url": "https://www.postgresql.org/docs/current/using-explain.html"},
  ],
  "pg-transactions": [
    {"type": "book", "title": "Egor Rogov: PostgreSQL 14 Internals (free PDF)", "url": "https://postgrespro.com/community/books/internals"},
    {"type": "course", "title": "Microsoft Learn: Understand MVCC and snapshots in PostgreSQL", "url": "https://learn.microsoft.com/en-us/training/modules/understand-concurrency-postgresql/2-understand-multi-version-concurrency-control-snapshots"},
    {"type": "book", "title": "Martin Kleppmann: Designing Data-Intensive Applications, 2nd ed.", "url": "https://www.oreilly.com/library/view/designing-data-intensive/9781098119058/"},
  ],
  "pg-migrations": [
    {"type": "docs", "title": "Alembic tutorial", "url": "https://alembic.sqlalchemy.org/en/latest/tutorial.html"},
    {"type": "article", "title": "Postgres.ai: Zero-downtime schema migrations, lock_timeout and retries", "url": "https://postgres.ai/blog/20210923-zero-downtime-postgres-schema-migrations-lock-timeout-and-retries"},
    {"type": "article", "title": "GoCardless: Zero-downtime Postgres migrations, a little help", "url": "https://gocardless.com/blog/zero-downtime-postgres-migrations-a-little-help"},
  ],
  "docker-refresher": [
    {"type": "course", "title": "Docker docs: the Docker workshop (hands-on)", "url": "https://docs.docker.com/get-started/workshop/"},
    {"type": "book", "title": "Nigel Poulton: Docker Deep Dive", "url": "https://www.oreilly.com/library/view/docker-deep-dive/9781806024032/"},
    {"type": "course", "title": "Docker learning path: Get started with Docker containers", "url": "https://docs.docker.com/learn/paths/get-started-with-docker-containers/"},
  ],
  "docker-image-size": [
    {"type": "article", "title": "Microsoft ISE: Dockerizing uv (multi-stage Python images)", "url": "https://devblogs.microsoft.com/ise/dockerizing-uv/"},
    {"type": "docs", "title": "Docker docs: Optimize cache usage in builds", "url": "https://docs.docker.com/build/cache/optimize/"},
    {"type": "article", "title": "freeCodeCamp: Build slim, fast images with multi-stage builds", "url": "https://www.freecodecamp.org/news/build-slim-fast-docker-images-with-multi-stage-builds/"},
  ],
  "docker-compose": [
    {"type": "docs", "title": "Docker Compose quickstart", "url": "https://docs.docker.com/compose/gettingstarted/"},
    {"type": "docs", "title": "Docker Compose: control startup order (healthchecks, depends_on)", "url": "https://docs.docker.com/compose/how-tos/startup-order"},
    {"type": "article", "title": "DataCamp: Docker Compose guide", "url": "https://www.datacamp.com/tutorial/docker-compose-guide"},
  ],
  "clickhouse-fundamentals": [
    {"type": "course", "title": "ClickHouse Learn: free training", "url": "https://clickhouse.com/learn"},
    {"type": "docs", "title": "ClickHouse: A practical introduction to primary indexes", "url": "https://clickhouse.com/docs/en/optimize/sparse-primary-indexes"},
    {"type": "article", "title": "PostHog: In-depth, ClickHouse vs PostgreSQL", "url": "https://posthog.com/blog/clickhouse-vs-postgres"},
  ],
  "k8s-fundamentals": [
    {"type": "practice", "title": "Kubernetes.io: Learn Kubernetes Basics (interactive)", "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/"},
    {"type": "course", "title": "Linux Foundation: Introduction to Kubernetes (LFS158, free)", "url": "https://training.linuxfoundation.org/training/introduction-to-kubernetes/"},
    {"type": "book", "title": "Burns, Beda, Hightower and Evenson: Kubernetes Up and Running, 3rd ed.", "url": "https://www.oreilly.com/library/view/kubernetes-up-and/9781098110192/"},
  ],
  "k8s-config": [
    {"type": "docs", "title": "Kubernetes: Configuration good practices", "url": "https://kubernetes.io/docs/concepts/configuration/overview"},
    {"type": "docs", "title": "Kubernetes: Good practices for Secrets", "url": "https://kubernetes.io/docs/concepts/security/secrets-good-practices"},
    {"type": "book", "title": "Kubernetes Best Practices, ch. 4: Configuration, Secrets and RBAC", "url": "https://www.oreilly.com/library/view/kubernetes-best-practices/9781098142155/ch04.html"},
  ],
  "k8s-scaling": [
    {"type": "docs", "title": "Kubernetes: HorizontalPodAutoscaler walkthrough", "url": "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough"},
    {"type": "article", "title": "DigitalOcean: Scaling applications with the HorizontalPodAutoscaler", "url": "https://www.digitalocean.com/community/tutorials/scaling-applications-in-kubernetes-using-the-horizontalpodautoscaler"},
    {"type": "article", "title": "The New Stack: K8s resource management, an autoscaling cheat sheet", "url": "https://thenewstack.io/k8s-resource-management-an-autoscaling-cheat-sheet"},
  ],
  "eventdriven-skim": [
    {"type": "article", "title": "Martin Fowler: What do you mean by \"event-driven\"?", "url": "https://www.martinfowler.com/articles/201701-event-driven.html"},
    {"type": "docs", "title": "AsyncAPI: Event-driven architectures (getting started)", "url": "https://www.asyncapi.com/docs/tutorials/getting-started/event-driven-architectures"},
    {"type": "book", "title": "Kleppmann, DDIA 2nd ed.: stream processing chapters", "url": "https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/"},
  ],
  "elastic-skim": [
    {"type": "docs", "title": "Elastic: Quickstart, indexing and search basics", "url": "https://www.elastic.co/docs/solutions/search/elasticsearch-basics-quickstart"},
    {"type": "docs", "title": "Elastic: Full-text search", "url": "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/full-text-search.html"},
    {"type": "article", "title": "Elastic blog: Practical BM25, the algorithm and its variables", "url": "https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables"},
  ],
  "sysdesign-skim": [
    {"type": "practice", "title": "Donne Martin: The System Design Primer (GitHub)", "url": "https://github.com/donnemartin/system-design-primer"},
    {"type": "book", "title": "Kleppmann: Designing Data-Intensive Applications, 2nd ed.", "url": "https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/"},
    {"type": "article", "title": "ByteByteGo newsletter: system design for interviews and real projects", "url": "https://newsletter.bytebytego.com/system-design-for-interviews-and-real-projects"},
  ],
  "owasp-llm": [
    {"type": "docs", "title": "OWASP Top 10 for LLM Applications 2025", "url": "https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/"},
    {"type": "practice", "title": "Lakera Gandalf: prompt injection game (walkthrough)", "url": "https://hackerdna.com/blog/gandalf-ai"},
    {"type": "course", "title": "DeepLearning.AI: Red Teaming LLM Applications (with Giskard)", "url": "https://www.deeplearning.ai/short-courses/red-teaming-llm-applications"},
  ],
  "owasp-agentic": [
    {"type": "docs", "title": "OWASP Top 10 for Agentic Applications (2026)", "url": "https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026"},
    {"type": "docs", "title": "OWASP: Agentic AI threats and mitigations", "url": "https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations"},
    {"type": "article", "title": "Simon Willison: The lethal trifecta for AI agents", "url": "https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/"},
  ],
  "qdrant-quickstart": [
    {"type": "docs", "title": "Qdrant: Get started locally (quickstart)", "url": "https://qdrant.tech/documentation/quickstart/"},
    {"type": "course", "title": "Qdrant Essentials course: filterable HNSW", "url": "https://qdrant.tech/course/essentials/day-2/filterable-hnsw/"},
    {"type": "article", "title": "Pinecone: HNSW explained (Faiss series)", "url": "https://www.pinecone.io/learn/series/faiss/hnsw/"},
  ],
  "weaviate-academy": [
    {"type": "course", "title": "Weaviate Academy: Zero to MVP (Python)", "url": "https://docs.weaviate.io/academy/py/zero_to_mvp"},
    {"type": "article", "title": "Machine Learning Mastery: pgvector vs dedicated vector DBs, a production benchmark", "url": "https://machinelearningmastery.com/pgvector-vs-dedicated-vector-databases-a-production-benchmark/"},
    {"type": "practice", "title": "ANN-Benchmarks: recall vs queries/sec for ANN libraries", "url": "https://ann-benchmarks.com/"},
  ],
  "cpython-internals": [
    {"type": "book", "title": "Anthony Shaw: CPython Internals (Real Python)", "url": "https://realpython.com/products/cpython-internals-book/"},
    {"type": "docs", "title": "Python docs: free-threaded Python (GIL-optional builds)", "url": "https://docs.python.org/3.14/howto/free-threading-python.html"},
    {"type": "article", "title": "Real Python: Memory management in Python", "url": "https://realpython.com/python-memory-management/"},
  ],
  "os-networking-fundamentals": [
    {"type": "book", "title": "Arpaci-Dusseau: Operating Systems, Three Easy Pieces (free)", "url": "https://pages.cs.wisc.edu/~remzi/OSTEP/"},
    {"type": "book", "title": "Ilya Grigorik: High Performance Browser Networking (free online)", "url": "https://hpbn.co/"},
    {"type": "book", "title": "Beej's Guide to Network Programming (free)", "url": "https://beej.us/guide/bgnet/"},
  ],
  "transformer-arch": [
    {"type": "video", "title": "3Blue1Brown: Neural networks series (incl. attention in transformers)", "url": "https://www.3blue1brown.com/topics/neural-networks"},
    {"type": "course", "title": "Hugging Face LLM Course (free)", "url": "https://huggingface.co/learn/llm-course/chapter1/1"},
    {"type": "course", "title": "DeepLearning.AI: How Transformer LLMs Work (short course)", "url": "https://www.deeplearning.ai/short-courses/how-transformer-llms-work"},
  ],
  "weights-quant": [
    {"type": "article", "title": "Maarten Grootendorst: A visual guide to quantization", "url": "https://maartengrootendorst.com/blog/quantization/"},
    {"type": "course", "title": "DeepLearning.AI: Quantization Fundamentals with Hugging Face", "url": "https://www.deeplearning.ai/short-courses/quantization-fundamentals-with-hugging-face"},
    {"type": "docs", "title": "Hugging Face Transformers: Selecting a quantization method", "url": "https://huggingface.co/docs/transformers/quantization/selecting"},
  ],
  "embedding-finetune": [
    {"type": "article", "title": "Hugging Face blog: Training and fine-tuning embedding models with Sentence Transformers", "url": "https://huggingface.co/blog/train-sentence-transformers"},
    {"type": "practice", "title": "Phil Schmid: Fine-tune embedding models for RAG", "url": "https://www.philschmid.de/fine-tune-embedding-model-for-rag"},
    {"type": "paper", "title": "MTEB: Massive Text Embedding Benchmark", "url": "https://arxiv.org/abs/2210.07316"},
  ],
  "dlai-posttraining": [
    {"type": "docs", "title": "Hugging Face TRL quickstart (SFT, DPO trainers)", "url": "https://huggingface.co/docs/trl/quickstart"},
    {"type": "article", "title": "Sebastian Raschka: Practical tips for finetuning LLMs with LoRA", "url": "https://magazine.sebastianraschka.com/p/practical-tips-for-finetuning-llms"},
    {"type": "course", "title": "DeepLearning.AI: Fine-tuning and RL for LLMs, intro to post-training (longer course)", "url": "https://www.deeplearning.ai/courses/fine-tuning-and-reinforcement-learning-for-llms-intro-to-post-training"},
  ],
  "hosting-skim": [
    {"type": "docs", "title": "vLLM quickstart (OpenAI-compatible server)", "url": "https://docs.vllm.ai/en/latest/getting_started/quickstart.html"},
    {"type": "docs", "title": "Ollama quickstart", "url": "https://docs.ollama.com/quickstart"},
    {"type": "article", "title": "DigitalOcean: How KV caching cuts LLM inference costs", "url": "https://www.digitalocean.com/community/tutorials/how-kv-caching-slashes-llm-inference-costs-at-scale"},
  ],
  "reasoning-internals": [
    {"type": "article", "title": "Sebastian Raschka: Understanding reasoning LLMs", "url": "https://magazine.sebastianraschka.com/p/understanding-reasoning-llms"},
    {"type": "article", "title": "Lilian Weng: Why we think (test-time compute)", "url": "https://lilianweng.github.io/"},
    {"type": "paper", "title": "DeepSeek-R1: incentivizing reasoning via RL (arXiv)", "url": "https://arxiv.org/abs/2501.12948"},
  ],
  "langgraph-platform": [
    {"type": "docs", "title": "LangSmith docs: Deployments (agent server)", "url": "https://docs.langchain.com/langsmith/deployments"},
    {"type": "docs", "title": "LangGraph docs: Deploy", "url": "https://docs.langchain.com/oss/python/langgraph/deploy"},
    {"type": "practice", "title": "langgraph-101 (LangChain workshop repo)", "url": "https://github.com/langchain-ai/langgraph-101"},
  ],
  "sandbox-skim": [
    {"type": "article", "title": "Fly.io: Firecracker vs gVisor for agent-generated code", "url": "https://fly.io/learn/firecracker-vs-gvisor/"},
    {"type": "docs", "title": "E2B docs: sandboxes for AI agents", "url": "https://www.e2b.dev/docs"},
    {"type": "article", "title": "AI agent sandboxing in 2026: primitives, runtimes and platforms", "url": "https://manveerc.substack.com/p/ai-agent-sandboxing-guide"},
  ],
  "bedrock-labs": [
    {"type": "practice", "title": "aws-samples: Amazon Bedrock workshop", "url": "https://github.com/aws-samples/amazon-bedrock-workshop"},
    {"type": "practice", "title": "aws-samples: Amazon Bedrock RAG workshop", "url": "https://github.com/aws-samples/amazon-bedrock-rag-workshop"},
    {"type": "docs", "title": "AWS code library: Bedrock code examples", "url": "https://docs.aws.amazon.com/code-library/latest/ug/bedrock_code_examples.html"},
  ],
  "bedrock-docs": [
    {"type": "docs", "title": "AWS: What is Amazon Bedrock? (user guide)", "url": "https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html"},
    {"type": "course", "title": "AWS on Coursera: Amazon Bedrock Getting Started", "url": "https://www.coursera.org/learn/amazon-bedrock-getting-started"},
    {"type": "docs", "title": "Amazon Bedrock FAQs", "url": "https://aws.amazon.com/bedrock/faqs/"},
  ],
  "cloud-interview-prep": [
    {"type": "docs", "title": "AWS Certified AI Practitioner (AIF-C01) exam guide", "url": "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html"},
    {"type": "article", "title": "AWS Builder Center: AIF-C01, what to study for the exam", "url": "https://builder.aws.com/content/3KBcg65CsrmERds1GXp5BMylSYH/aws-certified-ai-practitioner-aif-c01-what-to-study-for-the-exam"},
    {"type": "article", "title": "KodeKloud: Complete AWS AI Practitioner study guide", "url": "https://kodekloud.com/blog/the-complete-aws-certified-ai-practitioner-aif-c01-study-guide/"},
  ],
  "dutch-course": [
    {"type": "course", "title": "University of Groningen: Introduction to Dutch (free, FutureLearn)", "url": "https://www.futurelearn.com/courses/dutch"},
    {"type": "course", "title": "University of Groningen Language Centre: Online Dutch (self-study)", "url": "https://www.rug.nl/language-centre/language-courses/dutch/online-dutch"},
    {"type": "book", "title": "Delftse methode: Nederlands voor buitenlanders (NT2 textbook series)", "url": "https://www.nt2.nl/en/dossier/delftse-methode/lesmateriaal-delftse-methode"},
  ],
  "dutch-pronunciation": [
    {"type": "video", "title": "University of Groningen: Dutch pronunciation videos", "url": "https://www.rug.nl/language-centre/about-us/news/archive/pronunciation-videos?lang=en"},
    {"type": "practice", "title": "Hear Dutch Here: sound-by-sound audio lessons", "url": "https://heardutchhere.net/_G.html"},
    {"type": "article", "title": "Babbel: Pronunciation guide to the Dutch alphabet", "url": "https://www.babbel.com/en/magazine/guide-to-the-dutch-alphabet"},
  ],
  "dutch-listening": [
    {"type": "video", "title": "Easy Dutch: street interviews with subtitles", "url": "https://www.easy-languages.org/easy-dutch"},
    {"type": "podcast", "title": "University of Groningen: Potje Nederlands podcast for learners", "url": "https://www.rug.nl/language-centre/develop-yourself/potje-nederlands?lang=en"},
    {"type": "article", "title": "DutchNews: NOS daily news bulletins in easy-to-follow Dutch", "url": "https://www.dutchnews.nl/2024/09/nos-begins-daily-news-bulletin-in-easy-to-follow-dutch"},
  ],
  "dutch-grammar": [
    {"type": "docs", "title": "LearnDutch.org: Dutch grammar (free reference)", "url": "https://learndutch.org/dutch-grammar/"},
    {"type": "practice", "title": "UCL Lage Landen: Dutch grammar exercises", "url": "https://resources.clie.ucl.ac.uk/learning-resources/online-dutch/lagelands-grammar/exerc_index.php"},
    {"type": "book", "title": "Routledge: Dutch, An Essential Grammar", "url": "https://www.taylorfrancis.com/books/9781315666372"},
  ],
  "dutch-vocab": [
    {"type": "practice", "title": "Clozemaster: 2,000 most common Dutch words in context", "url": "https://www.clozemaster.com/l/nld-eng/collections/2-000-most-common-d71912ce-94cf-4f2a-8f8b-f69c8e4a7234"},
    {"type": "practice", "title": "Anki deck: LearnDutch.org 1000 most common words", "url": "https://forums.ankiweb.net/t/learndutch-org-1000-most-common-words-in-dutch/17517"},
    {"type": "book", "title": "A Frequency Dictionary of Dutch (Routledge)", "url": "https://mitpressbookstore.mit.edu/book/9780415523806"},
  ],
  "dutch-speaking": [
    {"type": "article", "title": "DutchNews: What is a taalcafé and can it help your Dutch?", "url": "https://www.dutchnews.nl/features/2017/09/what-is-a-taalcafe-and-can-it-really-help-improve-your-dutch/"},
    {"type": "docs", "title": "Holland Expat Center: language cafés", "url": "https://hollandexpatcenter.com/en/living-in/language/language-cafes"},
    {"type": "podcast", "title": "DutchReview: 9 podcasts that get you speaking Dutch", "url": "https://dutchreview.com/expat/learn-dutch/podcasts-learn-dutch/"},
  ],
  "dutch-a1": [
    {"type": "practice", "title": "Inburgering.org: official A1 practice exams", "url": "https://inburgering.org/nl/exam-info/basisexamen-a1-official-practice-exams"},
    {"type": "docs", "title": "DUO/Inburgeren.nl: practising for the exam (official)", "url": "https://inburgeren.nl/en/taking-the-integration-exam/practicing.jsp"},
    {"type": "practice", "title": "NT2.nl: free NT2 exercises", "url": "https://www.nt2.nl/en/nt2oefening"},
  ],
};

/** Tier 4 items only have ids in the seed; these are their readable labels. */
export const TIER4_LABELS: Record<string, string> = {
  "py-oop-decorators": "OOP, classes and decorators",
  "py-dunders-closures": "The data model: dunder methods and closures",
  "py-packaging": "Packaging: pyproject.toml, building and publishing",
  "design-patterns": "Design patterns in Python",
  "solid-clean-code": "SOLID and clean design",
  "pandas-numpy": "pandas and NumPy in depth",
  "data-pipelines": "Data pipelines and ETL patterns",
  "data-quality": "Data quality: validating data before it reaches a model",
  "sql-fundamentals-refresh": "SQL fundamentals refresh (joins, window functions)",
  "pg-indexing": "Postgres indexing and query plans",
  "pg-transactions": "Transactions, isolation and MVCC",
  "pg-migrations": "Schema migrations without downtime",
  "docker-refresher": "Docker refresher",
  "docker-image-size": "Smaller images and better build caching",
  "docker-compose": "Multi-service Compose setups",
  "clickhouse-fundamentals": "ClickHouse fundamentals: columnar analytics vs Postgres",
  "k8s-fundamentals": "Kubernetes fundamentals: pods, deployments, services",
  "k8s-config": "Configuration and Secrets",
  "k8s-scaling": "Requests, limits and autoscaling",
  "eventdriven-skim": "Skim: event-driven architecture and queues",
  "elastic-skim": "Skim: Elasticsearch and BM25 search",
  "sysdesign-skim": "Skim: system design basics",
  "owasp-llm": "OWASP Top 10 for LLM applications",
  "owasp-agentic": "OWASP Top 10 for agentic applications",
  "qdrant-quickstart": "Qdrant quickstart, HNSW and filtering",
  "weaviate-academy": "Weaviate Academy, and benchmarking against pgvector",
  "cpython-internals": "CPython internals: the GIL and memory",
  "os-networking-fundamentals": "OS and networking fundamentals",
  "transformer-arch": "Transformer architecture",
  "weights-quant": "Weights and quantization",
  "embedding-finetune": "Contrastive fine-tuning of an embedding model",
  "dlai-posttraining": "Post-training: SFT, DPO and LoRA",
  "hosting-skim": "Skim: hosting open-weight models",
  "reasoning-internals": "Reasoning models: chain-of-thought and test-time compute",
  "langgraph-platform": "LangGraph Platform: deploying agents",
  "sandbox-skim": "Skim: sandbox runtimes for agent code",
  "bedrock-docs": "Amazon Bedrock docs",
  "bedrock-labs": "Bedrock hands-on labs",
  "cloud-interview-prep": "Cloud AI certification and interview prep"
};

/** Dutch topics, in the order a beginner meets them. */
export const DUTCH_TOPICS: { key: string; label: string }[] = [
  {"key": "dutch-course", "label": "One beginner course (the four evening sessions)"},
  {"key": "dutch-pronunciation", "label": "Pronunciation: g, ui, ij, eu and friends"},
  {"key": "dutch-grammar", "label": "Grammar: word order, verbs, de/het"},
  {"key": "dutch-vocab", "label": "Vocabulary: the most common 1,000–2,000 words"},
  {"key": "dutch-listening", "label": "Listening: easy Dutch video, podcasts and news"},
  {"key": "dutch-speaking", "label": "Speaking: the Saturday hour out loud"},
  {"key": "dutch-a1", "label": "A1 check: free practice exams"},
];

/** A readable label for a roadmap item: Tier 4 items are seeded with their id as label ("py oop decorators"). */
export function itemLabel(key: string, label: string) {
  return TIER4_LABELS[key] && label === key.replace(/-/g, " ") ? TIER4_LABELS[key] : label;
}
