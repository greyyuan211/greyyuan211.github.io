// Single source of truth for every fact on the site. Content comes from the master CV
// (Linwei_CV_v2). Each role's `full` array holds the CV bullets verbatim, so the
// expandable story, the q console and Career run can never drift from the CV.

export type Building = 'campus' | 'lab' | 'gpu' | 'fab' | 'office' | 'trading' | 'tower';

export interface Stat {
  value: string;
  label: string;
}

export interface Role {
  id: string;
  /** Short name used on the chart, in the ticker and in Career run. */
  short: string;
  company: string;
  title: string;
  /** YYYY-MM */
  from: string;
  /** YYYY-MM, or null while the role is current. */
  to: string | null;
  location: string;
  /** Chart height: 1 intern, 2 engineer, 3 engineer II, 4 senior. */
  level: 1 | 2 | 3 | 4;
  /** The role's strongest number; it leads the role everywhere. */
  headline: Stat;
  /** Label on the chart marker. */
  mark: string;
  kpis: [Stat, Stat, Stat];
  highlights: { key: string; text: string }[];
  tags: string[];
  /** Every CV bullet for the role, verbatim. */
  full: string[];
  building: Building;
}

export interface Project {
  id: string;
  name: string;
  date: string;
  stack: string[];
  award?: string;
  points: string[];
  /** Every CV bullet for the project, verbatim. */
  full: string[];
}

export interface SkillGroup {
  /** Key used by the q console, as in skills`ai. */
  key: string;
  code: string;
  name: string;
  items: string[];
}

export interface TickerItem {
  label: string;
  value: string;
  tone: 'up' | 'amber' | '';
  role: string;
}

export const site = {
  name: 'Linwei Yuan',
  title: 'Linwei Yuan - Senior Software Engineer',
  description:
    'Senior software engineer building low-latency kdb+ trading infrastructure and machine learning systems. Work experience, projects, skills and an interactive q console.',
  url: 'https://greyyuan211.github.io/',
  tagline: 'Senior software engineer · low-latency trading infrastructure · ML',
  intro:
    'I build and run kdb+ trading infrastructure at Citismart Algorithmic Trading, where the systems I work on process more than 30 billion market events a day. Before that: machine learning pipelines, cloud-native banking platforms and GPU computing research.',
  location: 'Mississauga, ON',
  // No phone number: the site is public and recruiters should email first.
  email: 'greyyuan211@gmail.com',
  linkedin: 'https://www.linkedin.com/in/linwei-yuan-6aa114194/',
  linkedinHandle: 'linwei-yuan-6aa114194',
  github: 'https://github.com/greyyuan211',
  githubHandle: 'greyyuan211',
  resumePdf: 'Linwei_Yuan_Resume.pdf',
} as const;

export const roles: Role[] = [
  {
    id: 'ics',
    short: 'McGill ICS',
    company: 'McGill University, Integrated Circuits and Systems Group',
    title: 'Quantitative Research Intern',
    from: '2021-05',
    to: '2021-08',
    location: 'Montreal, QC',
    level: 1,
    headline: { value: '+70%', label: 'CPU efficiency' },
    mark: '+70% CPU',
    kpis: [
      { value: '70%', label: 'better CPU efficiency' },
      { value: '2000+', label: 'calculations per minute' },
      { value: 'SURE', label: '2021 research medal' },
    ],
    highlights: [
      { key: 'RESEARCH', text: 'Python and MATLAB libraries for uncertainty quantification and Polynomial Chaos Expansions, under Dr. Roni Khazaka.' },
      { key: 'SPEED', text: 'Vectorized tensor operations: 70% better CPU efficiency than traditional numerical approaches.' },
      { key: 'AWARD', text: 'McGill SURE 2021 Medal for research excellence.' },
    ],
    tags: ['Python', 'MATLAB', 'Numerical methods', 'Testing'],
    full: [
      "Spearheaded quantitative research under Dr. Roni Khazaka, engineering object-oriented libraries (Python/MATLAB) for uncertainty quantification and Polynomial Chaos Expansions (PCE) to model stochastic systems",
      "Optimized computational algorithms by implementing vectorized architectures for tensor operations, reducing overhead and increasing CPU efficiency by 70% compared to traditional numerical approaches",
      "Recognized with the McGill SURE2021 Medal for research excellence; built automated testing pipelines verifying a sustained processing throughput of 2000+ calculations per minute"
    ],
    building: 'lab',
  },
  {
    id: 'nrc',
    short: 'NRC',
    company: 'National Research Council Canada',
    title: 'GPU & HPC Software Intern',
    from: '2022-05',
    to: '2022-08',
    location: 'Ottawa, ON',
    level: 1,
    headline: { value: '+300%', label: 'faster 3D simulation' },
    mark: '+300% sims',
    kpis: [
      { value: '1B+', label: 'non-zeros per matrix' },
      { value: '300%', label: 'faster 3D simulation' },
      { value: '80%', label: 'more lab utilization' },
    ],
    highlights: [
      { key: 'PLATFORM', text: 'GPU-accelerated platform for topological inverse design under Dr. Odile Liboiron-Ladouceur.' },
      { key: 'CUDA', text: 'Found SpMV as the bottleneck; built adaptive CSR kernels (Scalar, Vector, Perfect) in CUDA C++.' },
      { key: 'IMPACT', text: 'Dockerized multi-user GPU setup and a Django dashboard: 3D simulations 300% faster.' },
    ],
    tags: ['CUDA C++', 'NVIDIA GPUs', 'Docker', 'Django', 'Linux'],
    full: [
      "Spearheaded a GPU-accelerated software platform for topological inverse design under Dr. Odile Liboiron-Ladouceur, formulating numerical optimization problems with energy constraints to bypass binarization stages",
      "Identified Sparse Matrix-Vector Multiplication (SpMV) as the primary computational bottleneck and architected parallel computing solutions leveraging CUDA C++ and NVIDIA GPUs to maximize memory bandwidth",
      "Engineered and benchmarked multiple sparse matrix storage formats (DIA, ELL, COO, CSR); developed advanced adaptive CSR algorithms (Scalar, Vector, Perfect) that dynamically optimized single and double precision throughput for massive matrices (up to 1B+ non-zeros) based on specific sparsity profiles",
      "Containerized the multi-user GPU environment via Docker and configured Linux proxies, alongside a Django/JavaScript visualization dashboard, accelerating 3D simulation times by 300% and driving an 80% increase in internal lab utilization"
    ],
    building: 'gpu',
  },
  {
    id: 'prefab',
    short: 'PreFab',
    company: 'PreFab Photonics',
    title: 'Machine Learning Engineer',
    from: '2022-12',
    to: '2023-03',
    location: 'Montreal, QC',
    level: 2,
    headline: { value: '92%', label: 'SSIM on predictions' },
    mark: '92% SSIM',
    kpis: [
      { value: '92%', label: 'SSIM on predictions' },
      { value: '40%', label: 'faster model deployment' },
      { value: 'TBs', label: 'of foundry data' },
    ],
    highlights: [
      { key: 'MLOPS', text: 'End-to-end MLOps on GCP with Vertex AI and Kubeflow.' },
      { key: 'MODELS', text: 'U-Net and ResNet in PyTorch predicting post-fabrication deformation at 92% SSIM.' },
      { key: 'SPEED', text: 'Sub-second inference replaced physics simulations; deployment time down 40%.' },
    ],
    tags: ['PyTorch', 'Vertex AI', 'Kubeflow', 'BigQuery', 'GCP'],
    full: [
      "Architected an end-to-end MLOps pipeline on Google Cloud Platform (GCP) utilizing Vertex AI and Kubeflow, automating the training, evaluation, and deployment of predictive models for photonic lithography process variations",
      "Engineered scalable ETL data pipelines to ingest, clean, and preprocess terabytes of proprietary foundry data (GDSII layouts and SEM imagery), leveraging BigQuery and Cloud Storage to fuel downstream computer vision models",
      "Developed deep learning architectures (e.g., U-Net, ResNet) using PyTorch for image-to-image translation, accurately predicting post-manufacturing structural deformations with a 92% Structural Similarity Index (SSIM)",
      "Accelerated the design-to-tape-out cycle by replacing computationally expensive physics simulations with sub-second ML inferences, while implementing CI/CT workflows to reduce model deployment time by 40%"
    ],
    building: 'fab',
  },
  {
    id: 'cb',
    short: 'Citi Commercial',
    company: 'Citi Commercial Banking',
    title: 'Software Engineer I',
    from: '2023-03',
    to: '2024-07',
    location: 'Mississauga, ON',
    level: 2,
    headline: { value: '60+', label: 'countries onboarded' },
    mark: '60+ countries',
    kpis: [
      { value: '60+', label: 'countries onboarded' },
      { value: '-40%', label: 'security MTTR' },
      { value: '+200%', label: 'deployment frequency' },
    ],
    highlights: [
      { key: 'PLATFORM', text: 'Cloud-native Spring Boot, Kafka and Oracle microservices behind digital onboarding in 60+ countries.' },
      { key: 'MIGRATION', text: 'Monoliths to Kubernetes (OpenShift/ECS); 18 critical workflows standardized.' },
      { key: 'DELIVERY', text: 'TeamCity/UCD to Tekton/Harness; deployment frequency up 200%.' },
    ],
    tags: ['Java', 'Spring Boot', 'Kafka', 'Kubernetes', 'Tekton', 'Elastic'],
    full: [
      "Engineered a globally scalable, cloud-native microservices architecture using Java Spring Boot, Kafka, and Oracle, driving the core banking digital onboarding platform and successfully facilitating seamless rollouts across 60+ countries",
      "Drove the technical execution of migrating legacy monolithic services to a Kubernetes-orchestrated environment (OpenShift/ECS); leveraged Docker containerization and auto-scaling policies to reduce infrastructure costs while standardizing 18 critical workflows",
      "Designed a high-throughput, asynchronous multi-threaded engine to automate continuous vulnerability scanning across 10+ core systems, leveraging Java concurrency models to reduce Mean-Time-To-Resolution (MTTR) of security issues by 40%",
      "Implemented and optimized end-to-end CI/CD modernization and testing pipelines, migrating from TeamCity/UCD to Tekton/Harness; executed rigorous automated testing strategies that boosted deployment frequency by over 200%",
      "Managed global production rollouts across distributed K8s clusters and established comprehensive system observability; utilized Kibana and Elastic Stack for centralized logging to maintain high availability and streamline multi-country incident response"
    ],
    building: 'office',
  },
  {
    id: 'eq',
    short: 'Citi Equities',
    company: 'Citi Equities',
    title: 'Software Engineering II',
    from: '2024-07',
    to: '2025-07',
    location: 'Mississauga, ON',
    level: 3,
    headline: { value: '1M+', label: 'messages/s per core' },
    mark: 'Mentis LLM',
    kpis: [
      { value: '1M+', label: 'messages/s per core' },
      { value: '76', label: 'kdb+ services automated' },
      { value: '+10%', label: 'semantic accuracy' },
    ],
    highlights: [
      { key: 'GENIE 2.0', text: 'React/Redux trading dashboard on kdb+ and AMPS at 1M+ messages per second per core.' },
      { key: 'COB', text: 'Redesigned the real-time CoB system: 76 kdb+ microservices deployed automatically, support load down 30%.' },
      { key: 'MENTIS', text: 'Solo proof of concept over 500+ kdb+ services, with a text-to-q LLM pipeline and RAG.' },
    ],
    tags: ['kdb+/q', 'AMPS', 'React/Redux', 'LangChain', 'RAG'],
    full: [
      "Engineered Genie 2.0, a React/Redux-based trading dashboard providing real-time visibility into high-frequency algorithmic trading activities, utilizing kdb+ services as the core data publisher and AMPS for sub-millisecond event messaging at 1M+ messages per second per core",
      "Orchestrated the architectural redesign of a real-time Continue of Business (CoB) system for Citismart, automating the deployment of 76 interdependent kdb+ microservices on Linux VMs, reducing operational support overhead by 30%",
      "Designed and solo-developed the Proof of Concept (PoC) for Mentis, a next-generation analytics prototype for quants and traders, integrating 500+ distributed kdb+ services with a custom built-in IDE for high-performance time-series data execution",
      "Pioneered an NLP-driven text-to-q Code Generation pipeline within the Mentis prototype, leveraging Transformer models and LangChain to accurately translate complex quantitative intents into highly optimized kdb+/q queries",
      "Constructed a closed-loop MLOps and RAG (Retrieval-Augmented Generation) pipeline for the PoC, utilizing vector databases to retrieve contextual historical queries; designed an active learning feedback mechanism to continuously fine-tune model weights, improving semantic accuracy by over 10%"
    ],
    building: 'trading',
  },
  {
    id: 'cs',
    short: 'Citismart',
    company: 'Citismart Algorithmic Trading',
    title: 'Senior Software Engineer',
    from: '2025-07',
    to: null,
    location: 'Mississauga, ON',
    level: 4,
    headline: { value: '30B', label: 'market events a day' },
    mark: '30B events / day',
    kpis: [
      { value: '30B', label: 'market events a day' },
      { value: '99.99%', label: 'uptime' },
      { value: '24/7', label: 'L3 production support' },
    ],
    highlights: [
      { key: 'MIGRATION', text: 'Moved the distributed kdb+ stack to the low-latency Electronic Trading Zone; 30B market events a day.' },
      { key: 'ENGINE', text: 'Ticker Plant and Real-Time logic for a new algorithmic crossing engine; IPO-scale ticker mapping and backfills.' },
      { key: 'RELIABILITY', text: 'CI/CD, fail-over and a data governance platform at 99.99% uptime; nanosecond latency analysis with Corvil.' },
    ],
    tags: ['kdb+/q', 'KDB.AI', 'Corvil', 'Grafana', 'Java SOR', 'Python'],
    full: [
      "Led the end-to-end migration of the distributed kdb+ trading infrastructure to the low-latency Electronic Trading Zone (ETZ). Developed automated deployment pipelines to dynamically scale storage and memory capacity, reliably processing over 30 billion daily market events to accommodate exponential trading volume growth",
      "Engineered critical backend components for a new algorithmic crossing engine, modifying Ticker Plant (TP) and Real-Time (RT) update logic to optimize order execution and minimize market impact. Supported dynamic ticker mapping and historical data backfilling for massive-scale IPOs, ensuring uninterrupted alpha generation",
      "Standardized the Software Development Lifecycle (SDLC) across the quant engineering team by establishing automated CI/CD pipelines, fail-over mechanisms, and comprehensive system observability. Developed a centralized data governance platform, empowering QA and production support to enforce data integrity and maintain 99.99% uptime",
      "Bridged cross-functional quant and engineering workflows, optimizing high-throughput data pipelines to interoperate seamlessly with Java-based Smart Order Routers (SOR) and Python-driven quantitative models. Troubleshot L3 production incidents in a 24/7 trading environment, leveraging Grafana and Corvil for nanosecond-level latency analysis",
      "Mentored interns and junior engineers in kdb+ development and machine learning integration, leading the effort to productionize an internal NLP analytics tool. Upgraded the RAG architecture with vector databases (KDB.AI) to enable intelligent, semantic search capabilities for historical market data"
    ],
    building: 'tower',
  },
];

export const education = {
  id: 'mcgill',
  school: 'McGill University',
  degree: 'Bachelor of Engineering, Computer Engineering',
  from: '2018-09',
  to: '2022-12',
  location: 'Montreal, QC',
  gpa: { value: '3.83', label: 'CGPA / 4.0' },
  /** Verbatim CV bullets. */
  full: [
      "Served as a Teaching Assistant for Introduction to Software Engineering, addressing questions from 120+ students and helping them with full-stack Java projects on back-end logic efficiency, front-end usability, testing, and debugging"
    ],
  summary:
    'Teaching assistant for Introduction to Software Engineering: helped 120+ students with full-stack Java projects, testing and debugging.',
  building: 'campus' as Building,
  tags: ['Java', 'OOP', 'Testing'],
};

export const projects: Project[] = [
  {
    id: 'analyst-tech',
    name: 'Citi Analyst Technology Challenge',
    date: 'Jan 2024',
    stack: ['React', 'Spring Boot', 'PostgreSQL', 'Kafka', 'Redis'],
    points: [
      'Full-stack, event-driven trading app with a light execution engine for equities and options strategies such as covered calls.',
      'ACID order execution on PostgreSQL, Redis distributed locks against double-spending, and idempotent APIs.',
      'WebSockets and Kafka stream price updates and portfolio P&L to the dashboard.',
    ],
    full: [
      "Architected a full-stack, event-driven trading application mimicking retail brokerage platforms, featuring a lightweight execution engine supporting simulated equities and advanced options strategies (e.g., covered calls, cash-secured puts)",
      "Applied advanced system design principles, ensuring ACID compliance for order executions using PostgreSQL, implementing distributed locks via Redis to prevent double-spending, and establishing robust API idempotency",
      "Engineered a real-time market data streaming service utilizing WebSockets and Kafka message queues to push sub-millisecond price updates and portfolio P&L changes to the frontend dashboard"
    ],
  },
  {
    id: 'analyst-hack',
    name: 'Citi Analyst Hackathon',
    date: 'Oct 2023',
    stack: ['Golang', 'Apache Flink', 'gRPC', 'LLMs'],
    award: 'Top placement, regional hackathon',
    points: [
      'Apache Flink pipeline ingesting and aggregating live financial news and social feeds.',
      'Golang and gRPC microservices replaced REST, cutting inter-service latency by 60% during bursts.',
      'LLM sentiment analysis publishing trade signals to a downstream matching engine.',
    ],
    full: [
      "Developed a high-throughput stream processing pipeline using Apache Flink to ingest and aggregate live financial news and social media feeds, earning top placement in the regional hackathon",
      "Built high-performance microservices using Golang and gRPC, replacing traditional REST APIs to reduce inter-service communication latency by 60% during peak data bursts",
      "Integrated Large Language Models (LLMs) to perform real-time sentiment analysis on unstructured text, publishing trade signals to a downstream matching engine based on predictive market sentiment scores"
    ],
  },
  {
    id: 'hermes',
    name: 'Hermes App',
    date: 'Jan 2022',
    stack: ['PyTorch', 'FastAPI', 'React Native', 'MongoDB'],
    points: [
      'PyTorch behavioral models that time push notifications from user engagement patterns.',
      'FastAPI and Docker inference service with low cold-start latency for real-time recommendations.',
    ],
    full: [
      "Designed and deployed a Machine Learning pipeline for a mobile application, utilizing PyTorch to train behavioral prediction models that optimize push notification timing based on user engagement patterns",
      "Constructed a highly available ML inference service using FastAPI and Docker, reducing model cold-start latency and serving real-time personalized recommendations to users"
    ],
  },
];

/** Smaller projects from the previous version of this site. */
export const earlierProjects: { name: string; blurb: string; href: string }[] = [
  { name: 'UML Assistant', blurb: 'UML design tools for software engineers (Unity, WebGL, REST).', href: 'https://github.com/eknuviad/domain-model-assistant' },
  { name: 'Car Repair Shop App', blurb: 'Full-stack service management platform (Spring Boot, Vue.js, CI/CD).', href: 'https://github.com/McGill-ECSE321-Winter2021/project-group-10' },
  { name: 'Flexibook App', blurb: 'Appointment-booking system for micro-enterprise (Java, TDD, Cucumber).', href: 'https://github.com/greyyuan211/Flexibook' },
  { name: 'PetClinic Testing', blurb: 'Complete testing of an open-source PetClinic app (JUnit, Cucumber, GitHub Actions).', href: 'https://github.com/greyyuan211/ECSE429-Fall2021/tree/main/project-test-08.wiki' },
  { name: 'McGill goLead', blurb: 'Mini forum on WeChat, case competition winner (WeChat mini-program).', href: 'https://github.com/greyyuan211/LianMai_mobile_WeChatMiniProgram' },
];

export const skills: SkillGroup[] = [
  { key: 'lang', code: 'LANG', name: 'Programming languages', items: ['Python', 'C/C++ (CUDA)', 'Java', 'kdb+/q', 'Golang', 'MATLAB', 'SQL'] },
  { key: 'ai', code: 'AI/ML', name: 'AI and machine learning', items: ['PyTorch', 'LLMs', 'RAG', 'LangChain', 'Vertex AI', 'Kubeflow', 'Model Serving'] },
  { key: 'cloud', code: 'DIST', name: 'Distributed systems and cloud', items: ['Kubernetes', 'Docker', 'GCP', 'Kafka', 'Apache Flink', 'gRPC', 'Redis'] },
  { key: 'quant', code: 'QUANT', name: 'Quant and trading infrastructure', items: ['AMPS', 'Corvil', 'Grafana', 'KDB.AI', 'HFT architectures', 'Crypto'] },
  { key: 'backend', code: 'BACK', name: 'Databases and backend', items: ['Spring Boot', 'FastAPI', 'PostgreSQL', 'MongoDB', 'Elastic Stack', 'Tekton/Harness'] },
];

export const ticker: TickerItem[] = [
  { label: 'EVENTS/DAY', value: '30B ▲', tone: 'up', role: 'cs' },
  { label: 'UPTIME', value: '99.99%', tone: 'up', role: 'cs' },
  { label: 'AMPS MSG/S/CORE', value: '1M+ ▲', tone: 'up', role: 'eq' },
  { label: 'KDB+ SERVICES', value: '500+', tone: '', role: 'eq' },
  { label: 'COB SERVICES', value: '76', tone: '', role: 'eq' },
  { label: 'ONBOARDING', value: '60+ COUNTRIES', tone: '', role: 'cb' },
  { label: 'SEC MTTR', value: '-40% ▼', tone: 'amber', role: 'cb' },
  { label: 'DEPLOY FREQ', value: '+200% ▲', tone: 'up', role: 'cb' },
  { label: 'SSIM', value: '92%', tone: '', role: 'prefab' },
  { label: 'SPMV', value: '1B+ NNZ', tone: '', role: 'nrc' },
  { label: '3D SIM', value: '+300% ▲', tone: 'up', role: 'nrc' },
  { label: 'CPU EFFICIENCY', value: '+70% ▲', tone: 'up', role: 'ics' },
];

export const roleById = (id: string): Role | undefined => roles.find((r) => r.id === id);
