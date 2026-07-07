// Canonical skill dictionary used by the heuristic CV parser and the job matcher.
// Keys are the canonical display name; values are alternate spellings found in CVs
// and job descriptions (all matching is case-insensitive on word boundaries).
export const SKILL_ALIASES: Record<string, string[]> = {
  // Languages
  JavaScript: ["javascript", "js", "es6"],
  TypeScript: ["typescript", "ts"],
  Python: ["python"],
  Java: ["java"],
  "C++": ["c\\+\\+", "cpp"],
  "C#": ["c#", "csharp", "\\.net", "dotnet"],
  Go: ["golang"],
  Rust: ["rust"],
  Ruby: ["ruby", "rails", "ruby on rails"],
  PHP: ["php", "laravel"],
  Swift: ["swift", "swiftui"],
  Kotlin: ["kotlin"],
  Scala: ["scala"],
  R: ["\\br\\b(?= programming| language)", "r programming"],
  SQL: ["sql", "mysql", "postgresql", "postgres", "mssql", "sqlite", "plsql", "t-sql"],
  HTML: ["html", "html5"],
  CSS: ["css", "css3", "sass", "scss", "less", "tailwind", "tailwindcss", "bootstrap"],
  Bash: ["bash", "shell scripting", "shell script"],

  // Frontend
  React: ["react", "reactjs", "react.js"],
  "Next.js": ["next.js", "nextjs"],
  Angular: ["angular", "angularjs"],
  "Vue.js": ["vue", "vuejs", "vue.js", "nuxt"],
  Svelte: ["svelte", "sveltekit"],
  Redux: ["redux"],
  "React Native": ["react native"],
  Flutter: ["flutter", "dart"],
  Android: ["android development", "android sdk", "android studio", "android developer", "android app"],
  iOS: ["ios development", "ios developer", "ios app", "xcode", "objective-c"],

  // Backend / frameworks
  "Node.js": ["node", "nodejs", "node.js", "express", "expressjs", "nestjs", "fastify"],
  Django: ["django"],
  Flask: ["flask"],
  FastAPI: ["fastapi"],
  Spring: ["spring boot", "springboot", "spring framework", "spring mvc"],
  GraphQL: ["graphql", "apollo"],
  "REST APIs": ["rest api", "restful", "rest apis", "restful apis", "api development", "api design"],
  gRPC: ["grpc"],
  Microservices: ["microservice", "microservices"],

  // Data / ML
  "Machine Learning": ["machine learning", "\\bml\\b", "scikit-learn", "sklearn"],
  "Deep Learning": ["deep learning", "neural network", "neural networks", "cnn", "rnn", "lstm"],
  TensorFlow: ["tensorflow", "keras"],
  PyTorch: ["pytorch", "torch"],
  NLP: ["nlp", "natural language processing", "text mining"],
  "Computer Vision": ["computer vision", "opencv", "image processing"],
  "Generative AI": ["generative ai", "genai", "llm", "llms", "large language model", "prompt engineering", "langchain", "rag", "retrieval augmented"],
  "Data Science": ["data science", "data scientist"],
  "Data Analysis": ["data analysis", "data analytics", "data analyst", "exploratory data analysis"],
  Pandas: ["pandas", "numpy", "scipy"],
  "Data Engineering": ["data engineering", "data pipeline", "data pipelines", "etl"],
  Spark: ["spark", "pyspark", "apache spark"],
  Hadoop: ["hadoop", "hive", "mapreduce"],
  Kafka: ["kafka"],
  Airflow: ["airflow"],
  "Power BI": ["power bi", "powerbi"],
  Tableau: ["tableau"],
  Excel: ["excel", "vba", "spreadsheets", "pivot tables"],
  Statistics: ["statistics", "statistical analysis", "hypothesis testing", "a/b testing", "ab testing"],

  // Databases
  MongoDB: ["mongodb", "mongo"],
  Redis: ["redis"],
  Elasticsearch: ["elasticsearch", "elastic search", "opensearch"],
  Cassandra: ["cassandra"],
  DynamoDB: ["dynamodb"],
  Oracle: ["oracle db", "oracle database"],
  Snowflake: ["snowflake"],
  BigQuery: ["bigquery"],

  // Cloud / DevOps
  AWS: ["aws", "amazon web services", "ec2", "s3", "lambda", "cloudformation"],
  Azure: ["azure", "microsoft azure"],
  GCP: ["gcp", "google cloud"],
  Docker: ["docker", "containerization", "containers"],
  Kubernetes: ["kubernetes", "k8s", "helm"],
  Terraform: ["terraform", "infrastructure as code", "iac"],
  "CI/CD": ["ci/cd", "cicd", "jenkins", "github actions", "gitlab ci", "continuous integration", "continuous deployment"],
  Linux: ["linux", "unix", "ubuntu", "centos"],
  Git: ["git", "github", "gitlab", "bitbucket", "version control"],
  Monitoring: ["prometheus", "grafana", "datadog", "new relic", "observability"],
  Serverless: ["serverless"],

  // QA / Security
  Testing: ["unit testing", "integration testing", "test automation", "jest", "pytest", "junit", "cypress", "playwright", "qa"],
  Selenium: ["selenium"],
  Cybersecurity: ["cybersecurity", "cyber security", "information security", "infosec", "penetration testing", "pentesting", "vulnerability assessment", "siem", "soc analyst"],

  // Product / management / design
  "Project Management": ["project management", "project manager", "pmp", "prince2"],
  "Product Management": ["product management", "product manager", "product owner", "roadmap"],
  Agile: ["agile", "scrum", "kanban", "sprint planning", "jira"],
  "UI/UX": ["ui/ux", "ux design", "ui design", "user experience", "user research", "wireframing", "prototyping"],
  Figma: ["figma", "sketch", "adobe xd"],
  "Business Analysis": ["business analysis", "business analyst", "requirements gathering", "stakeholder management"],

  // Marketing / sales / ops / finance
  "Digital Marketing": ["digital marketing", "seo", "sem", "google ads", "facebook ads", "social media marketing", "content marketing", "email marketing"],
  Sales: ["sales", "business development", "lead generation", "crm", "salesforce", "account management"],
  "Customer Support": ["customer support", "customer service", "customer success", "zendesk"],
  HR: ["human resources", "recruitment", "talent acquisition", "onboarding", "hris"],
  Finance: ["financial analysis", "financial modeling", "accounting", "bookkeeping", "quickbooks", "budgeting", "forecasting", "audit"],
  Operations: ["operations management", "supply chain", "logistics", "procurement", "inventory management"],
  "Content Writing": ["content writing", "copywriting", "technical writing", "blogging", "editing", "proofreading"],
  Communication: ["communication skills", "presentation skills", "public speaking"],
  Leadership: ["leadership", "team management", "team lead", "mentoring", "people management"],
};

// Common job titles used to detect the candidate's roles from CV text.
export const KNOWN_TITLES: string[] = [
  "software engineer", "software developer", "senior software engineer", "full stack developer",
  "fullstack developer", "full-stack developer", "frontend developer", "front end developer",
  "front-end developer", "backend developer", "back end developer", "back-end developer",
  "web developer", "mobile developer", "android developer", "ios developer",
  "data scientist", "data analyst", "data engineer", "machine learning engineer", "ml engineer",
  "ai engineer", "devops engineer", "site reliability engineer", "sre",
  "cloud engineer", "cloud architect", "solutions architect", "software architect",
  "qa engineer", "test engineer", "sdet", "automation engineer",
  "security engineer", "security analyst", "soc analyst",
  "product manager", "project manager", "program manager", "product owner", "scrum master",
  "business analyst", "systems analyst", "ui/ux designer", "ux designer", "ui designer",
  "graphic designer", "product designer", "technical writer", "content writer",
  "digital marketing manager", "marketing manager", "seo specialist", "sales manager",
  "account manager", "business development manager", "hr manager", "recruiter",
  "financial analyst", "accountant", "operations manager", "customer success manager",
  "support engineer", "database administrator", "network engineer", "system administrator",
  "engineering manager", "tech lead", "team lead", "cto", "intern", "consultant",
  "research engineer", "research scientist", "blockchain developer", "game developer",
  "embedded engineer", "firmware engineer", "hardware engineer", "electrical engineer",
  "mechanical engineer", "civil engineer", "data architect", "analytics engineer",
];

export function escapeAlias(alias: string): string {
  // Aliases may already contain regex syntax (e.g. "c\\+\\+", "\\bml\\b").
  // Detect that and use them verbatim; otherwise escape.
  if (/\\/.test(alias)) return alias;
  return alias.replace(/[.*+?^${}()|[\]]/g, "\\$&");
}

/** Find canonical skills present in a blob of text. */
export function extractSkills(text: string): string[] {
  const found: string[] = [];
  const lower = text.toLowerCase();
  for (const [canonical, aliases] of Object.entries(SKILL_ALIASES)) {
    for (const alias of aliases) {
      const pattern = new RegExp(`(^|[^a-z0-9])(${escapeAlias(alias)})($|[^a-z0-9])`, "i");
      if (pattern.test(lower)) {
        found.push(canonical);
        break;
      }
    }
  }
  return found;
}
