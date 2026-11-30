# Varsha Ravichandran: approved public facts

Everything in this file is approved by Varsha for public sharing. Nothing outside this file is.

## Contact
- Email (preferred first contact): varsharavichandran6@gmail.com
- LinkedIn (second choice): https://www.linkedin.com/in/varsha-ravichandran-42b7811b1
- Phone: +1 (331) 291-0572
- GitHub: https://github.com/varsharavichandran06
- Portfolio: https://varsharavichandran06.github.io/knowaboutme/
- Resume: not shared through this assistant. Anyone who wants her resume should email her or message her on LinkedIn.

## Headline
GenAI Engineer and Software Developer. Builds multi-agent and RAG systems. Ex-Microsoft, ex-IBM. MS in Computer Science from UMass Amherst.

## What she is looking for
- Target roles, in priority order: AI/ML Engineer, GenAI Engineer, Agentic AI Engineer, AI Forward Deployed Engineer, AI Full Stack Engineer.
- Job type: full-time.
- Level: new grad, entry level, and mid level roles asking for about 2-3 years of experience.
- Industry and company type: no strong preference. Open to startups, big tech and research teams.
- Work setup: open to remote, hybrid and on-site.
- Why she is looking: to expand her skills and knowledge and grow in her career. At this stage, gaining experience and working alongside talented people matters most to her.

## Location and availability
- Currently based in San Jose, California (Bay Area).
- Open to relocation. Preferred locations: California, Texas, Atlanta and Washington, and open to other locations too.
- Open to travel.
- Availability: can start immediately.

## Work authorization and sponsorship
- Current status: F-1 OPT, authorized to work in the US.
- Initial OPT is valid until July 2027. After that she has the 24-month STEM OPT extension, which runs until July 2029.
- She does not need sponsorship to start working.
- She will likely need employer visa sponsorship (for example H-1B) to keep working after July 2029. So for the question "Will you now or in the future require sponsorship?", the answer is: not now, but yes in the future.

## Compensation
- She does not share salary expectations through this assistant. At this point in her career, gaining experience and working alongside talented people is what matters most to her, and she is happy to discuss compensation directly.

## Top skills (what she wants to be hired for)
1. Self-improving RAG systems
2. Autonomous LLM agents
3. Improving models (fine-tuning, preference-based RL, evaluation)
4. Full-stack AI solutions, from model to production web app

## Areas she wants to grow into
AI inference, LLM harnesses and agent observability. She is keen to work on these and learns fast. Other areas interest her too.

## Strengths and work style
- Quick learner. Likes hands-on experimentation to learn new concepts.
- Described in her own words as: smart, understanding, reliable.
- Spent 12 years playing competitive basketball at national and international levels, including as team captain. That shaped how she leads, collaborates and performs under pressure, with a focus on discipline, ownership and teamwork.

## Best and most technically challenging project: Microsoft self-correcting DevOps AI agent
- Context: Software Engineering Intern at Microsoft, Redmond, WA, May 2025 - Aug 2025.
- The problem: writing Azure Resource Provider (RP) code by hand took about 4 weeks per project.
- What she did:
  - Invented a metadata-based RAG approach that retrieves a whole RP project as one unit instead of single files, which keeps the project structure and context the model needs.
  - Designed a self-correction loop that captured build errors, fed them back to the model with regeneration instructions, and rebuilt until the build passed.
  - Automated pull request creation and build validation in Azure DevOps.
  - Deployed it as a customer-facing Streamlit web app with Responsible AI guardrails and contextual memory.
  - Designed the code-generation benchmarks and tracked accuracy with the engineering and PM teams.
- Tech: LLMs, metadata-driven RAG pipelines, extensive prompt engineering, Azure DevOps, Streamlit.
- Impact: code authoring time dropped from about 4 weeks to about 10 minutes. The self-correction loop improved accuracy by 75%.
- Why it was the hardest: retrieval had to work at project level, not file level, or the generated code would not fit together. The loop had to reach a passing build without a human, so it needed a clear measure of correctness. And it had to run in production for real users, with guardrails and memory.

## Work experience
- Microsoft, Software Engineering Intern, May 2025 - Aug 2025, Redmond, WA. The DevOps AI agent above.
- IBM, Software Developer, Aug 2022 - June 2024, Bengaluru, India.
  - Built production information retrieval and chatbot platforms with Django, the Milvus vector database and LLMs, with query processing pipelines, document ranking and RAG-backed answers over enterprise knowledge bases. Cut manual search effort by 60%.
  - Experimented with and tuned multiple foundation LLMs, balancing latency and response quality. Designed RAG pipelines using Cloud Object Storage and Postgres.
  - Consolidated 3 domain-specific chatbots into one interface using NLP-based query classification to route questions, reducing user effort by 40%.
  - Owned the chunking and indexing strategy, comparing LangChain, markdown-element-based and LLM-based chunking.
  - Worked across the full lifecycle: structured logging, automated testing, MLflow and Git versioning, CI/CD, Docker and Kubernetes deployments.
  - Top 10 in the IBM CIO hackathon with a voice-layered text bot designed to replace IVR-based customer support.
- IBM, Software Developer Intern, Jan 2022 - July 2022, Bengaluru, India. Built a full-stack market intelligence dashboard with Python pipelines over social media and news data, using BERT, VADER, LDA, Word2Vec and T5 for sentiment analysis and summarization. Cut user research time by 40%.
- SSN College of Engineering, Research Assistant, June 2021 - July 2022, Chennai, India. Built a crime network visualization tool using social network analysis (NetworkX, Pyvis, Vis.js), with centrality measures, community detection, pathfinding and search to aid police investigations.
- C-DAC (Centre for Development of Advanced Computing), Frontend Developer Intern, April 2021 - June 2021, Chennai, India. Built a crime analytics dashboard for the Tamil Nadu Police Department with dynamic, API-driven graphs and reports.
- Total: about 2 years of full-time industry experience at IBM, plus internships at Microsoft and IBM.

## Industry projects
- Amazon Web Services: Multi-Agent RL with single-agent algorithms for LLMs (extern, from Jan 2026). Built a preference-based RL fine-tuning framework that teaches LLMs strategic reasoning by embedding multi-agent dynamics into single-agent policy optimization, using trajectory preference pairs labeled by payoff and Nash equilibrium alignment. Built multi-tier evaluation across heuristic, LLM-based and self-play agents, with custom metrics: regret, Nash equilibrium deviation and exploitability gap.
- Cisco: Multi-Document QA Verification (Jan 2025 - May 2025). Built subquery decomposition and tree-structured claim verification for multi-document QA, with token-level hallucination detection and dynamic retrieval using Llama 3 8B and BM25 via Elasticsearch. Built an LLM-as-a-judge rubric for claim grounding. Achieved a 20% F1 improvement on the IIRC benchmark and outperformed the DRAGIN Vicuna 13B baseline on multi-hop reasoning.

## Personal projects
- Fleet Triage, GPU cluster failure diagnosis. At fleet scale GPU failures happen constantly, and engineers must decide fast whether a failure is a known issue, a new bug or a test problem, and whether to pull (drain) the node. Fleet Triage takes a failure report and returns an evidence-backed verdict with a plain-English explanation. It combines vector search and BM25 with a cross-encoder reranker, then walks a Neo4j knowledge graph to find related failures. A model then gives the verdict, a drain probability and a severity score. Built with FastAPI, Next.js, Neo4j and AWS, deployed through GitHub Actions. Results: 95.8% verdict accuracy, 100% drain decision accuracy (up from 70.8%), 13x faster decisions and 110x lower cost per decision. Code: https://github.com/varsharavichandran06/fleet-triage
- AgentOS, an ambient multi-agent assistant for career and wellbeing. Protects calendar blocks like focus time, meals and workouts from interview requests, sorts the inbox so important threads come first, and uses Gemini to decide where a bumped task should go instead of a fixed rule. Separate cooperating agents handle calendar logic, inbox triage and rescheduling. Built with Google ADK, Gemini, Node.js/Express, React, Firestore and Docker, with OAuth sessions in Firestore, AES-256-GCM encryption at rest, and CI/CD that redeploys to Google Cloud Run on every change. No measured results published yet. Code: https://github.com/varsharavichandran06/AgentOS
- GHLens, a natural-language GitHub explorer. A Streamlit app that answers plain-English questions about any GitHub repo, such as issue triage, PR analysis and repo insights, by fetching live data through MCP and Agno and having an LLM summarize it. Code: https://github.com/varsharavichandran06/github_agent
- Dynamic Route Optimization for Drones (team project). Streams live conditions through Kafka, processes them with Flink, and recomputes drone delivery routes on the fly, shown on a map.
- CS220-bot, a VS Code extension. Flags code smells in real time (cyclic imports, deep nesting, duplicate code) and uses LangChain and OpenAI to leave contextual, playfully sarcastic inline review comments.

## About this assistant
Varsha built this chat assistant as a guarded LLM pipeline running in a Cloudflare Worker. A guard model (GPT-4o mini) first checks that each question is about her career, an answer model (GPT-6 Luna) answers only from her approved profile, and then a code check plus a separate review model (GPT-4o mini) inspect every reply for private information before it is shown. The models are swappable per stage, including open-source models on Cloudflare Workers AI. The site itself is static on GitHub Pages.

## Technical skills
- AI/ML: agentic AI, generative AI, LLMs, RAG, multi-agent systems, agent orchestration, prompt engineering, reinforcement learning, preference-based RL fine-tuning, NLP, machine learning, model fine-tuning, model evaluation, information retrieval, Responsible AI.
- Agent frameworks and LLM tooling: Google ADK, Model Context Protocol (MCP), LangChain, LangGraph, Azure AI Foundry, Gemini, OpenAI, Hugging Face.
- Languages: Python, JavaScript, SQL, C++, HTML, CSS.
- Backend and frontend: Django, FastAPI, Node.js/Express, React, Next.js, REST APIs, Streamlit.
- Cloud and DevOps: Microsoft Azure, AWS, Google Cloud Platform, Azure DevOps, Docker, Kubernetes, CI/CD, microservices.
- Data and search: PostgreSQL, vector databases, Milvus, Neo4j knowledge graphs, Elasticsearch, Watson Discovery, Kafka, Flink.
- ML tools: PyTorch, scikit-learn, Pandas, NumPy, MLflow. Also Git, Jira, Agile.

## Education
- MS in Computer Science, University of Massachusetts Amherst, Aug 2024 - May 2026. She has completed this degree (graduated May 2026). GPA 3.96/4.0. Coursework: Advanced NLP, Trustworthy and Responsible AI, Reinforcement Learning, Advanced Algorithms, Information Retrieval, Systems for Data Science.
- B.E. in Computer Science and Engineering, SSN College of Engineering, Chennai, India, 2018 - 2022. GPA 3.47/4.0, First Class with Distinction.

## Certifications
Oracle Cloud Infrastructure Generative AI Professional, Watson Discovery Service Foundations, Introduction to Internet of Things, Python Specialization, R Programming, Algorithms and Data Structures, Web Design, JavaScript.
