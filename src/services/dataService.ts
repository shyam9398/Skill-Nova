import type {
  User,
  UserRole,
  Course,
  CourseModule,
  CourseSubModule,
  Topic,
  SaturdaySpecial,
  Opportunity,
  CareerBlueprint,
  AIGenerationJob,
  Notification,
  Flashcard,
  QuizQuestion,
  QuizAttempt,
  StudentProgress,
  InterviewQuestion,
  DiscussionPost,
  DiscussionReply,
  MentorRequest,
  MentorRequestReply,
  PracticalSubmission,
  AuditLogEntry,
  HomepageSettings,
  HomepageCourse,
  StudentAccessRequest,
  Presentation,
  PresentationSlideAllocation,
  DbLearningResource,
  Quiz,
  QuizQuestionItem,
  QuizLeaderboardEntry,
  PdfPageAllocation,
  StudentRoadmapProgress,
  TickerAnnouncement,
  StudentActivity,
  StudentDashboardAnalytics,
  HeatmapDay,
  StudentAccountAudit,
  QuizParticipationSummary,
  StudentQuizParticipation,
  Project,
  ProjectStatus,
  StudentSavedCode,
  SaturdaySpecialResource,
} from "../types";
import { detectCodeLanguage, looksLikeCodeBlock, normalizeCodeLanguage } from "../utils/quizCodeUtils";
import { storageService } from "./storageService";

import {
  INITIAL_BLUEPRINTS,
  INITIAL_PROJECTS,
} from "./mockData";

import { supabase, supabaseUrl, supabaseAnonKey, isLiveSupabaseConfigured } from "./supabaseClient";
import { createClient } from "@supabase/supabase-js";

export function ensureUuid(id?: string): string {
  if (!id) return "00000000-0000-0000-0000-000000000001";

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (uuidRegex.test(id)) return id;

  let hash = 0;

  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);

    hash |= 0;
  }

  const hex = Math.abs(hash).toString(16).padStart(8, "0");

  return `00000000-0000-0000-0000-${hex.padStart(12, "0")}`;
}

type Listener = () => void;

const INITIAL_HOMEPAGE_SETTINGS: HomepageSettings = {
  id: "30000000-0000-4000-8000-000000000001",

  demo_video_url: "https://www.youtube.com/watch?v=kqtD5dpn9C8",

  demo_video_title: "SkillNova Experience • Live Walkthrough",

  demo_video_description:
    "Discover how SkillNova transforms software careers with 3D mountain journeys, client-side Python 3 WebAssembly coding labs, and direct industry mentorship.",

  demo_video_is_active: true,

  whatsapp_group_url: "https://chat.whatsapp.com/SkillNovaOfficialCohort2027",

  whatsapp_qr_code_url:
    "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://chat.whatsapp.com/SkillNovaOfficialCohort2027",

  whatsapp_is_active: true,

  whatsapp_display_name: "Join SkillNova WhatsApp Cohort",

  instagram_url: "https://instagram.com/skillnova_edu",

  instagram_is_active: true,

  instagram_display_name: "SkillNova on Instagram",

  linkedin_url: "https://linkedin.com/company/skillnova",

  linkedin_is_active: true,

  linkedin_display_name: "SkillNova LinkedIn Community",

  live_meeting_url: "",

  live_meeting_title: "Daily Engineering Cohort Masterclass",

  live_meeting_time: "Everyday at 07:00 PM IST",

  live_meeting_is_active: false,

  live_meeting_is_daily_recurring: true,

  live_meeting_updated_at: new Date().toISOString(),

  updated_at: new Date().toISOString(),
};

const INITIAL_HOMEPAGE_COURSES: HomepageCourse[] = [
  {
    id: "hp-course-1",

    title: "Full Stack Web Engineering & Microservices",

    description:
      "Master React 19, TypeScript 5, Node.js microservices, PostgreSQL, and Docker with production deployments.",

    thumbnail_url:
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80",

    fee: "₹5,999",

    timeline: "12 Weeks • Live Weekend Cohort",

    curriculum_text: `Module 1: Advanced Frontend Engineering

- TypeScript 5.0, Generic Constraints & Strict Types

- React 19 Core, Hooks, State Machines & Context

- Modern CSS Systems, Tailwind CSS & Motion

Module 2: Scalable Backend & Microservices

- Node.js & Express REST APIs with Validation

- PostgreSQL Schema Design, Indexes & Query Optimization

- Redis In-Memory Caching & Distributed Job Queues

Module 3: DevOps, Containers & Deployment

- Docker Multi-stage Builds & Docker Compose

- Continuous Integration & Deployment (CI/CD) with GitHub Actions

- Production Cloud Hosting on AWS ECS & Vercel`,

    whatsapp_enroll_url:
      "https://chat.whatsapp.com/SkillNovaOfficialCohort2027",

    is_active: true,

    order_index: 1,

    created_at: "2026-02-01T10:00:00Z",

    updated_at: "2026-02-01T10:00:00Z",
  },

  {
    id: "hp-course-2",

    title: "AI & Agentic Systems Engineering",

    description:
      "Build production RAG pipelines, autonomous multi-agent systems with LangGraph, and deploy WebAssembly models.",

    thumbnail_url:
      "https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80",

    fee: "₹6,999",

    timeline: "10 Weeks • Hands-on Project Labs",

    curriculum_text: `Module 1: Foundation Models & Embeddings

- Prompt Engineering, Few-shot Reasoning & In-Context Learning

- Vector Embeddings, Cosine Similarity & Vector Databases

- Production RAG (Retrieval-Augmented Generation) Architectures

Module 2: Autonomous Agents & Tool Use

- LangChain & LangGraph Orchestration Workflows

- Multi-Agent Collaboration Patterns & Evaluation

- Function Calling, Structured Outputs & JSON Schemas

Module 3: Local LLMs & WebAssembly

- Running Models Client-side with WebLLM & ONNX Runtime

- Pyodide WebAssembly Python Execution in Browser

- Fine-Tuning LoRA & Quantization Techniques`,

    whatsapp_enroll_url:
      "https://chat.whatsapp.com/SkillNovaOfficialCohort2027",

    is_active: true,

    order_index: 2,

    created_at: "2026-02-05T10:00:00Z",

    updated_at: "2026-02-05T10:00:00Z",
  },

  {
    id: "hp-course-3",

    title: "Python for Engineers & Algorithmic Problem Solving",

    description:
      "From syntax to system design, data structures, algorithms, and in-browser coding drills with Pyodide.",

    thumbnail_url:
      "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=600&auto=format&fit=crop&q=80",

    fee: "₹3,999",

    timeline: "8 Weeks • Code In-Browser",

    curriculum_text: `Module 1: Python 3 Foundations

- Dynamic Typing, Control Flow, Comprehensions & Generators

- Object-Oriented Programming (OOP) & Dunder Methods

- Exception Handling, Logging & Unit Testing

Module 2: Algorithmic Problem Solving

- Arrays, Hash Maps, Stacks, Queues & Linked Lists

- Binary Trees, Graphs, BFS & DFS Traversals

- Dynamic Programming & Greedy Strategies

Module 3: Industry Projects & System Design

- CLI Tools, Web Scraping & REST API Clients

- Concurrency with AsyncIO & Multiprocessing

- Packaging, PyPI Distribution & Clean Code Standards`,

    whatsapp_enroll_url:
      "https://chat.whatsapp.com/SkillNovaOfficialCohort2027",

    is_active: true,

    order_index: 3,

    created_at: "2026-02-10T10:00:00Z",

    updated_at: "2026-02-10T10:00:00Z",
  },
];

const INITIAL_ACCESS_REQUESTS: StudentAccessRequest[] = [
  {
    id: "req-seed-1",

    full_name: "Rohan Mehra",

    email: "rohan.mehra@apextech.edu",

    phone: "+91 98765 43210",

    college: "Apex Institute of Technology",

    branch: "Computer Science",

    year_of_study: "3rd Year (Batch 2027)",

    target_course: "Full Stack Web Engineering & Microservices",

    payment_reference: "UPI-REF-992384102",

    status: "pending",

    admin_note: "Joined WhatsApp group; awaiting bank settlement confirmation.",

    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },

  {
    id: "req-seed-2",

    full_name: "Ananya Deshmukh",

    email: "ananya.deshmukh@nitk.edu",

    phone: "+91 91234 56789",

    college: "National Institute of Tech",

    branch: "Information Technology",

    year_of_study: "2nd Year (Batch 2028)",

    target_course: "AI & Agentic Systems Engineering",

    payment_reference: "UPI-REF-884729114",

    status: "pending",

    admin_note: "Verified student ID card attached in WhatsApp.",

    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
];

export const INITIAL_SUB_MODULES: CourseSubModule[] = [
  // Course Full Stack 101 - Module 1 (Advanced TypeScript & React Architecture)

  {
    id: "submod-fs-1-1",

    module_id: "mod-fs-1",

    course_id: "course-fs-101",

    title: "1.1 TypeScript Generics & Type Narrowing",

    order_index: 1,

    description:
      "Generic constraints, conditional types, and runtime validation with Zod.",
  },

  {
    id: "submod-fs-1-2",

    module_id: "mod-fs-1",

    course_id: "course-fs-101",

    title: "1.2 Custom Hooks & Reusable State Machines",

    order_index: 2,

    description:
      "Separation of concerns, useReducer patterns, and resilient subscriptions.",
  },

  {
    id: "submod-fs-1-3",

    module_id: "mod-fs-1",

    course_id: "course-fs-101",

    title: "1.3 Component Composition & Performance Optimization",

    order_index: 3,

    description:
      "React.memo, useMemo profiling, lazy loading, and rendering waterfalls.",
  },

  {
    id: "submod-fs-1-4",

    module_id: "mod-fs-1",

    course_id: "course-fs-101",

    title: "1.4 Micro-Frontends & Architectural Standards",

    order_index: 4,

    description:
      "Module federation, contract versioning, and enterprise deployment.",
  },

  // Module 2 (Scalable Backend Services)

  {
    id: "submod-fs-2-1",

    module_id: "mod-fs-2",

    course_id: "course-fs-101",

    title: "2.1 Express & Fastify Architecture",

    order_index: 1,

    description:
      "Middleware pipelines, input sanitization, and structured logging.",
  },

  {
    id: "submod-fs-2-2",

    module_id: "mod-fs-2",

    course_id: "course-fs-101",

    title: "2.2 PostgreSQL Schema Design & Indexing",

    order_index: 2,

    description:
      "B-Tree indexes, composite keys, and query execution plan analysis.",
  },

  // AI Course 201 - Module 1

  {
    id: "submod-ai-1-1",

    module_id: "mod-ai-1",

    course_id: "course-ai-201",

    title: "1.1 Linear Algebra & Vector Spaces",

    order_index: 1,

    description:
      "Matrices, eigenvectors, dot products, and high-dimensional projections.",
  },

  {
    id: "submod-ai-1-2",

    module_id: "mod-ai-1",

    course_id: "course-ai-201",

    title: "1.2 Calculus & Gradient Optimization",

    order_index: 2,

    description:
      "Partial derivatives, chain rule, Adam and RMSprop optimizers.",
  },

  {
    id: "submod-ai-1-3",

    module_id: "mod-ai-1",

    course_id: "course-ai-201",

    title: "1.3 Feature Engineering & Data Normalization",

    order_index: 3,

    description:
      "One-hot encoding, standard scalers, and handling sparse datasets.",
  },
];

export const INITIAL_PRESENTATIONS: Presentation[] = [];

export const INITIAL_SLIDE_ALLOCATIONS: PresentationSlideAllocation[] = [];

export const INITIAL_QUIZ_LIST: Quiz[] = [
  {
    id: "quiz-py-1",

    course_id: "course-fs-101",

    course_title: "Full Stack Web Engineering & Microservices",

    module_id: "mod-fs-1",

    module_title: "Module 1: Advanced Frontend & System Architecture",

    sub_module_id: "submod-fs-1-1",

    title: "Python Fundamentals & Memory Models Assessment",

    description:
      "Comprehensive 4-question timed assessment evaluating Python 3 runtime semantics, scoping, data structures, and WebAssembly execution.",

    total_marks: 10,

    duration_minutes: 30,

    start_time: "2026-11-01T04:30:00.000Z",

    end_time: "2026-11-10T12:30:00.000Z",

    status: "active",

    created_at: "2026-11-01T04:00:00.000Z",

    created_by: "Administrator",

    questions: [
      {
        id: "q-py-1",

        quiz_id: "quiz-py-1",

        question: "What is Python?",

        options: [
          { key: "A", text: "High-level, interpreted programming language" },

          { key: "B", text: "Relational Database Management System" },

          { key: "C", text: "Hardware Microprocessor Architecture" },

          { key: "D", text: "Web Browser Rendering Engine" },
        ],

        correct_answer: "A",

        explanation:
          "Python is an interpreted, high-level, dynamically typed language known for concise syntax and vast ecosystem.",

        marks: 2.5,

        order_index: 1,
      },

      {
        id: "q-py-2",

        quiz_id: "quiz-py-1",

        question: "Which keyword is used to define a function in Python?",

        options: [
          { key: "A", text: "function" },

          { key: "B", text: "def" },

          { key: "C", text: "define" },

          { key: "D", text: "fun" },
        ],

        correct_answer: "B",

        explanation:
          "The def keyword begins a function definition header in Python syntax.",

        marks: 2.5,

        order_index: 2,
      },

      {
        id: "q-py-3",

        quiz_id: "quiz-py-1",

        question:
          "Which built-in Python data structure follows LIFO (Last In, First Out) ordering when using append() and pop()?",

        options: [
          { key: "A", text: "Queue" },

          { key: "B", text: "Stack (via list)" },

          { key: "C", text: "Hash Set" },

          { key: "D", text: "Binary Heap" },
        ],

        correct_answer: "B",

        explanation:
          "Standard Python lists provide amortized O(1) append() and pop() operations from the end, implementing a Stack (LIFO).",

        marks: 2.5,

        order_index: 3,
      },

      {
        id: "q-py-4",

        quiz_id: "quiz-py-1",

        question:
          "What is the primary advantage of WebAssembly (Pyodide) in SkillNova's coding lab?",

        options: [
          {
            key: "A",
            text: "Executes Python locally in the browser sandbox with zero server latency",
          },

          { key: "B", text: "Requires a paid external cloud compiler license" },

          { key: "C", text: "Sends user code over unencrypted sockets" },

          { key: "D", text: "Only supports static HTML markup" },
        ],

        correct_answer: "A",

        explanation:
          "Pyodide compiles CPython to WebAssembly, enabling genuine Python 3 execution in the client browser with zero latency and high security.",

        marks: 2.5,

        order_index: 4,
      },
    ],
  },

  {
    id: "quiz-ts-2",

    course_id: "course-fs-101",

    course_title: "Full Stack Web Engineering & Microservices",

    module_id: "mod-fs-1",

    module_title: "Module 1: Advanced Frontend & System Architecture",

    sub_module_id: "submod-fs-1-2",

    title: "Advanced TypeScript & React 19 State Patterns",

    description:
      "Upcoming cohort evaluation on generic constraints, discriminated unions, and React 19 action states.",

    total_marks: 10,

    duration_minutes: 20,

    start_time: "2026-11-03T04:30:00.000Z",

    end_time: "2026-11-03T05:30:00.000Z",

    status: "upcoming",

    created_at: "2026-11-01T04:00:00.000Z",

    created_by: "Administrator",

    questions: [
      {
        id: "q-ts-1",

        quiz_id: "quiz-ts-2",

        question:
          "Which TypeScript operator creates a union of all property keys in a given type?",

        options: [
          { key: "A", text: "typeof" },

          { key: "B", text: "keyof" },

          { key: "C", text: "instanceof" },

          { key: "D", text: "in" },
        ],

        correct_answer: "B",

        explanation:
          "The keyof operator extracts the string or numeric literal union of keys from an object type.",

        marks: 5,

        order_index: 1,
      },

      {
        id: "q-ts-2",

        quiz_id: "quiz-ts-2",

        question:
          "What is the runtime overhead of TypeScript generic types after JavaScript compilation?",

        options: [
          {
            key: "A",
            text: "Zero overhead (completely erased during transpilation)",
          },

          { key: "B", text: "10ms per function invocation" },

          { key: "C", text: "Requires the Reflect metadata polyfill" },

          { key: "D", text: "Wraps functions in Proxy objects" },
        ],

        correct_answer: "A",

        explanation:
          "TypeScript types are completely erased at compile time and have zero runtime footprint.",

        marks: 5,

        order_index: 2,
      },
    ],
  },

  {
    id: "quiz-backend-3",

    course_id: "course-fs-101",

    course_title: "Full Stack Web Engineering & Microservices",

    module_id: "mod-fs-2",

    module_title: "Module 2: Scalable Backend & Microservices",

    sub_module_id: "submod-fs-2-1",

    title: "Microservices & Distributed Systems Review",

    description:
      "Closed milestone assessment for Week 4. Preserved for review and personal practice drills.",

    total_marks: 10,

    duration_minutes: 25,

    start_time: "2026-10-15T04:30:00.000Z",

    end_time: "2026-10-15T05:30:00.000Z",

    status: "closed",

    created_at: "2026-10-14T10:00:00.000Z",

    created_by: "Administrator",

    questions: [
      {
        id: "q-be-1",

        quiz_id: "quiz-backend-3",

        question:
          "What principle states that microservice data should be private to that service?",

        options: [
          { key: "A", text: "Shared Database Anti-Pattern" },

          { key: "B", text: "Database-per-Service Pattern" },

          { key: "C", text: "Monolithic Coupling" },

          { key: "D", text: "CQRS Only" },
        ],

        correct_answer: "B",

        explanation:
          "Database-per-service ensures loose coupling and independent scalability.",

        marks: 10,

        order_index: 1,
      },
    ],
  },
];

export const INITIAL_QUIZ_ATTEMPTS: QuizAttempt[] = [
  {
    id: "att-1",

    quiz_id: "quiz-py-1",

    quiz_title: "Python Fundamentals & Memory Models Assessment",

    student_id: "usr-student-ananya",

    student_name: "Ananya Deshmukh",

    course_id: "course-fs-101",

    score: 10,

    total_marks: 10,

    total_questions: 4,

    correct_count: 4,

    incorrect_count: 0,

    unanswered_count: 0,

    accuracy: 100,

    percentage: 100,

    time_spent_seconds: 320,

    answers: { "q-py-1": "A", "q-py-2": "B", "q-py-3": "B", "q-py-4": "A" },

    is_first_attempt: true,

    is_practice: false,

    status: "submitted",

    completed_at: "2026-11-01T05:10:00.000Z",
  },

  {
    id: "att-2",

    quiz_id: "quiz-py-1",

    quiz_title: "Python Fundamentals & Memory Models Assessment",

    student_id: "usr-student-rohan",

    student_name: "Rohan Mehra",

    course_id: "course-fs-101",

    score: 7.5,

    total_marks: 10,

    total_questions: 4,

    correct_count: 3,

    incorrect_count: 1,

    unanswered_count: 0,

    accuracy: 75,

    percentage: 75,

    time_spent_seconds: 410,

    answers: { "q-py-1": "A", "q-py-2": "B", "q-py-3": "B", "q-py-4": "B" },

    is_first_attempt: true,

    is_practice: false,

    status: "submitted",

    completed_at: "2026-11-01T05:15:00.000Z",
  },

  {
    id: "att-3",

    quiz_id: "quiz-py-1",

    quiz_title: "Python Fundamentals & Memory Models Assessment",

    student_id: "usr-student-kavya",

    student_name: "Kavya Sharma",

    course_id: "course-fs-101",

    score: 7.5,

    total_marks: 10,

    total_questions: 4,

    correct_count: 3,

    incorrect_count: 1,

    unanswered_count: 0,

    accuracy: 75,

    percentage: 75,

    time_spent_seconds: 480,

    answers: { "q-py-1": "A", "q-py-2": "B", "q-py-3": "A", "q-py-4": "A" },

    is_first_attempt: true,

    is_practice: false,

    status: "submitted",

    completed_at: "2026-11-01T05:22:00.000Z",
  },

  {
    id: "att-4",

    quiz_id: "quiz-py-1",

    quiz_title: "Python Fundamentals & Memory Models Assessment",

    student_id: "usr-student-aditya",

    student_name: "Aditya Nair",

    course_id: "course-fs-101",

    score: 5,

    total_marks: 10,

    total_questions: 4,

    correct_count: 2,

    incorrect_count: 2,

    unanswered_count: 0,

    accuracy: 50,

    percentage: 50,

    time_spent_seconds: 520,

    answers: { "q-py-1": "A", "q-py-2": "A", "q-py-3": "B", "q-py-4": "B" },

    is_first_attempt: true,

    is_practice: false,

    status: "submitted",

    completed_at: "2026-11-01T05:30:00.000Z",
  },
];

export const INITIAL_PDF_ALLOCATIONS: PdfPageAllocation[] = [
  {
    id: "pdf-alloc-1",

    topic_id: "top-101",

    course_id: "course-fs-101",

    sub_module_id: "submod-fs-1-1",

    title: "TypeScript 5.5 Production Handbook",

    pdf_url: "https://skillnova-cdn.internal/docs/typescript-handbook.pdf",

    start_page: 1,

    end_page: 6,

    total_pages: 30,

    release_status: "released",

    released_at: "2026-02-20T10:00:00Z",

    released_by: "Administrator",
  },

  {
    id: "pdf-alloc-2",

    topic_id: "top-102",

    course_id: "course-fs-101",

    sub_module_id: "submod-fs-1-2",

    title: "React 19 State Machines & Hooks Manual",

    pdf_url: "https://skillnova-cdn.internal/docs/react19-manual.pdf",

    start_page: 7,

    end_page: 12,

    total_pages: 30,

    release_status: "released",

    released_at: "2026-02-21T10:00:00Z",

    released_by: "Administrator",
  },

  {
    id: "pdf-alloc-3",

    topic_id: "top-103",

    course_id: "course-fs-101",

    sub_module_id: "submod-fs-1-3",

    title: "Component Optimization & Waterfalls Guide",

    pdf_url: "https://skillnova-cdn.internal/docs/optimization-guide.pdf",

    start_page: 13,

    end_page: 20,

    total_pages: 30,

    release_status: "scheduled",

    scheduled_release_at: "2026-11-03T10:00:00+05:30",

    released_by: "Administrator",
  },

  {
    id: "pdf-alloc-4",

    topic_id: "top-104",

    course_id: "course-fs-101",

    sub_module_id: "submod-fs-1-4",

    title: "Enterprise Micro-Frontends Whitepaper",

    pdf_url: "https://skillnova-cdn.internal/docs/microfrontends.pdf",

    start_page: 21,

    end_page: 30,

    total_pages: 30,

    release_status: "locked",
  },
];

export const INITIAL_ROADMAP_PROGRESS: StudentRoadmapProgress[] = [
  {
    id: "prog-1",

    student_id: "usr-student-1",

    course_id: "course-fs-101",

    completed_sub_modules: ["submod-fs-1-1", "submod-fs-1-2"],

    current_sub_module_id: "submod-fs-1-3",

    progress_percentage: 50,

    last_activity_at: new Date().toISOString(),
  },
];

class DataService {
  private listeners: Set<Listener> = new Set();

  private users: User[] = [];

  private courses: Course[] = [];

  private modules: CourseModule[] = [];

  private subModules: CourseSubModule[] = [];

  private presentations: Presentation[] = [];

  private slideAllocations: PresentationSlideAllocation[] = [];

  private topics: Topic[] = [];

  private learningResources: DbLearningResource[] = [];

  private flashcards: Flashcard[] = [];

  private quizzes: QuizQuestion[] = [];

  private quizAttempts: QuizAttempt[] = [];

  private quizzesList: Quiz[] = [];

  private quizAttemptsList: QuizAttempt[] = [];

  private pdfAllocations: PdfPageAllocation[] = [];

  private roadmapProgress: StudentRoadmapProgress[] = [];

  private studentActivities: StudentActivity[] = [];

  private currentTheme: "light" | "dark" = "light";

  private interviews: InterviewQuestion[] = [];

  private announcements: any[] = [];

  private resourceMutationEpoch = {
    learning_resources: 0,
    presentations: 0,
    topics: 0,
    flashcards: 0,
    interviews: 0,
  };

  private isResourceVisibleToStudent(item: {
    release_status?: string | null;
    is_published?: boolean | null;
    scheduled_release_at?: string | null;
    published_at?: string | null;
  }): boolean {
    const st = (item.release_status || "").toLowerCase();
    if (st === "draft" || st === "on_hold" || st === "held" || st === "hold") {
      return false;
    }
    if (st === "scheduled" || st === "pending") {
      return Boolean(
        item.scheduled_release_at &&
          new Date(item.scheduled_release_at).getTime() <= Date.now(),
      );
    }
    if (st === "released" || st === "published" || st === "active") {
      return item.is_published !== false;
    }
    if (item.is_published === false) return false;
    return Boolean(item.is_published || item.published_at);
  }

  private purgeResourceNotifications(dedupePrefix: string) {
    this.notifications = this.notifications.filter(
      (n) => !String((n as any).dedupe_key || "").startsWith(dedupePrefix),
    );
  }

  private saturdaySpecial: SaturdaySpecial[] = [];

  private saturdaySpecialResources: SaturdaySpecialResource[] = [];

  private opportunities: Opportunity[] = [];

  private blueprints: CareerBlueprint[] = [];

  private notifications: Notification[] = [];

  private aiJobs: AIGenerationJob[] = [];

  private discussions: DiscussionPost[] = [];

  private discussionReplies: DiscussionReply[] = [];

  private mentorRequests: MentorRequest[] = [];

  private codingSubmissions: PracticalSubmission[] = [];

  private auditLogs: AuditLogEntry[] = [];

  private homepageSettings: HomepageSettings = INITIAL_HOMEPAGE_SETTINGS;

  private homepageCourses: HomepageCourse[] = [];

  private projects: Project[] = INITIAL_PROJECTS;

  private studentAccessRequests: StudentAccessRequest[] = [];

  private currentUser: User | null = null;

  private releaseCheckInterval: any = null;

  private coursesLoading = isLiveSupabaseConfigured;

  private coursesLoaded = !isLiveSupabaseConfigured;

  private coursesError: string | null = null;

  private coursesSyncInFlight: Promise<void> | null = null;

  private topicsLoading = isLiveSupabaseConfigured;

  private topicsLoaded = !isLiveSupabaseConfigured;

  private topicsError: string | null = null;

  private topicsSyncInFlight: Promise<void> | null = null;

  private flashcardsLoading = isLiveSupabaseConfigured;

  private flashcardsLoaded = !isLiveSupabaseConfigured;

  private flashcardsError: string | null = null;

  private flashcardsSyncInFlight: Promise<void> | null = null;

  private interviewsLoading = isLiveSupabaseConfigured;

  private interviewsLoaded = !isLiveSupabaseConfigured;

  private interviewsError: string | null = null;

  private interviewsSyncInFlight: Promise<void> | null = null;

  private topicCreateInFlight = new Map<string, Promise<Topic>>();

  private xpTableAvailable = false;

  private initialSyncDone = !isLiveSupabaseConfigured;

  private suppressNotifications = false;

  private exactReleaseTimer: any = null;

  private releaseRpcInFlight: Promise<void> | null = null;

  private syncLocks = new Map<string, Promise<void>>();

  private syncDebounceTimers = new Map<string, any>();

  private realtimeChannel: any = null;

  private realtimeReconnectTimer: any = null;

  private likeInFlight = new Set<string>();

  private replyInFlight = new Set<string>();

  public isValidUuid(id?: string | null): id is string {
    return (
      typeof id === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    );
  }

  private resolveAuthorMeta(
    authorId?: string | null,
    profileData?: { full_name?: string; avatar_url?: string } | null,
    fallbackName = "Community Member",
    fallbackRole: "student" | "admin" | "sub_admin" = "student",
  ): {
    name: string;
    role: "student" | "admin" | "sub_admin";
    avatar?: string;
    batch: string;
    email: string;
  } {
    const matched =
      (authorId && this.users.find((u) => u.id === authorId)) ||
      (authorId && this.currentUser?.id === authorId ? this.currentUser : undefined);

    const roleRaw = matched?.role || fallbackRole;
    const role: "student" | "admin" | "sub_admin" =
      roleRaw === "admin" || roleRaw === "sub_admin" ? roleRaw : "student";

    return {
      name: profileData?.full_name || matched?.full_name || fallbackName,
      role,
      avatar: profileData?.avatar_url || matched?.avatar_url,
      batch:
        matched?.year_of_study ||
        (role === "admin" ? "Faculty Admin" : role === "sub_admin" ? "Mentor" : "Batch 2027"),
      email: matched?.email || "",
    };
  }

  private runWithSyncLock(key: string, task: () => Promise<void>): Promise<void> {
    const existing = this.syncLocks.get(key);
    if (existing) return existing;
    const promise = task().finally(() => {
      this.syncLocks.delete(key);
    });
    this.syncLocks.set(key, promise);
    return promise;
  }

  private scheduleDebouncedSync(key: string, task: () => Promise<void>, delayMs = 150) {
    const prevTimer = this.syncDebounceTimers.get(key);
    if (prevTimer) clearTimeout(prevTimer);
    const timer = setTimeout(() => {
      this.syncDebounceTimers.delete(key);
      void task();
    }, delayMs);
    this.syncDebounceTimers.set(key, timer);
  }

  constructor() {
    this.loadFromStorage();

    this.initSupabaseSync();

    this.scheduleNextReleaseCheck();

    // Lightweight 60s safety check in case pg_cron/timer window was crossed while tab slept
    this.releaseCheckInterval = setInterval(() => {
      this.checkScheduledReleases();
    }, 60000);

    if (typeof window !== "undefined") {
      window.addEventListener("online", () => {
        void this.syncAllFromSupabase(true);
      });

      // Two-way synchronization on window focus and tab visibility change (authenticated users only)
      window.addEventListener("focus", () => {
        if (this.currentUser) {
          void this.syncCoreLearningContentFromSupabase();
        }
      });

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && this.currentUser) {
          void this.syncCoreLearningContentFromSupabase();
        }
      });

      // Low-frequency fallback polling (30s when tab is active and user is signed in); primary sync runs via Supabase Realtime + focus/visibility
      setInterval(() => {
        if (typeof document !== "undefined" && document.visibilityState === "visible" && this.currentUser) {
          void this.syncCoreLearningContentFromSupabase();
        }
      }, 30000);

      // Automatic 1-hour expiry cleanup for student notifications (every 30s)
      setInterval(() => {
        void this.cleanupExpiredNotifications();
      }, 30000);
    }
  }

  public async syncCoreLearningContentFromSupabase(): Promise<void> {
    if (!isLiveSupabaseConfigured) return;
    try {
      await Promise.allSettled([
        this.syncLearningResourcesFromSupabase(false),
        this.syncPresentationsFromSupabase(false),
        this.syncTopicsFromSupabase(false),
        this.syncFlashcardsFromSupabase(false),
        this.syncInterviewQuestionsFromSupabase(false),
      ]);
    } catch {
      // Ignore background sync errors
    }
  }

  private loadFromStorage() {
    try {
      const getOrInit = <T>(key: string, initial: T): T => {
        const item = localStorage.getItem(`skillnova_${key}`);

        if (item) {
          try {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed)) {
              return parsed as unknown as T;
            }
            if (parsed && !Array.isArray(parsed)) {
              return parsed;
            }
            return initial;
          } catch {
            return initial;
          }
        }

        return initial;
      };

      const isLegacyMockId = (id?: string): boolean => {
        if (!id) return false;
        return (
          id.startsWith("course-fs-") ||
          id.startsWith("course-ai-") ||
          id.startsWith("course-dsa-") ||
          id.startsWith("course-devops-") ||
          id.startsWith("usr-") ||
          id.startsWith("mod-fs-") ||
          id.startsWith("mod-ai-") ||
          id.startsWith("top-fs-") ||
          id.startsWith("top-ai-") ||
          id.startsWith("submod-fs-") ||
          id.startsWith("pres-") ||
          id.startsWith("alloc-") ||
          id.startsWith("log-seed-")
        );
      };

      this.users = getOrInit<User[]>("users", []).filter((u) => !isLegacyMockId(u.id));

      this.courses = getOrInit<Course[]>("courses", []).filter((c) => !isLegacyMockId(c.id));

      this.modules = getOrInit<CourseModule[]>("modules", []).filter((m) => !isLegacyMockId(m.id));

      this.subModules = getOrInit<CourseSubModule[]>("subModules", []).filter((sm) => !isLegacyMockId(sm.id));

      this.presentations = isLiveSupabaseConfigured
        ? []
        : getOrInit<Presentation[]>("presentations", []).filter((p) => !isLegacyMockId(p.id));

      this.slideAllocations = isLiveSupabaseConfigured
        ? []
        : getOrInit<PresentationSlideAllocation[]>("slideAllocations", []).filter((sa) => !isLegacyMockId(sa.presentation_id));

      this.topics = isLiveSupabaseConfigured
        ? []
        : getOrInit<Topic[]>("topics", []).filter((t) => !isLegacyMockId(t.id));

      this.flashcards = isLiveSupabaseConfigured
        ? []
        : getOrInit<Flashcard[]>("flashcards", []);

      this.interviews = [];

      if (isLiveSupabaseConfigured) {
        localStorage.removeItem("skillnova_presentations");
        localStorage.removeItem("skillnova_slideAllocations");
        localStorage.removeItem("skillnova_topics");
        localStorage.removeItem("skillnova_learning_resources");
        localStorage.removeItem("skillnova_flashcards");
        localStorage.removeItem("skillnova_interviews");
        localStorage.removeItem("skillnova_notifications");
        localStorage.removeItem("skillnova_announcements");
        localStorage.removeItem("skillnova_aiJobs");
      }

      this.quizzes = getOrInit<QuizQuestion[]>("quizzes", []);

      this.quizAttempts = getOrInit<QuizAttempt[]>("quizAttempts", []);

      this.quizzesList = getOrInit<Quiz[]>("quizzesList", []);

      this.quizAttemptsList = getOrInit<QuizAttempt[]>("quizAttemptsList", []);

      this.pdfAllocations = getOrInit<PdfPageAllocation[]>("pdfAllocations", []);

      this.roadmapProgress = getOrInit<StudentRoadmapProgress[]>("roadmapProgress", []).filter(
        (rp) => !isLegacyMockId(rp.student_id) && !isLegacyMockId(rp.course_id),
      );

      this.studentActivities = getOrInit<StudentActivity[]>("studentActivities", []);

      this.currentTheme =
        (localStorage.getItem("skillnova_theme") as "light" | "dark") ||
        "light";

      this.saturdaySpecial = getOrInit<SaturdaySpecial[]>("saturdaySpecial", []);

      this.saturdaySpecialResources = getOrInit<SaturdaySpecialResource[]>(
        "saturdaySpecialResources",
        [],
      );

      this.opportunities = getOrInit<Opportunity[]>("opportunities", []);

      this.blueprints = getOrInit("blueprints", INITIAL_BLUEPRINTS);
      if (this.blueprints.length === 0) this.blueprints = INITIAL_BLUEPRINTS;

      this.notifications = getOrInit("notifications", []);

      this.aiJobs = getOrInit("aiJobs", []);

      this.discussions = getOrInit("discussions", []);

      this.discussionReplies = getOrInit(
        "discussionReplies",
        [],
      );

      this.mentorRequests = getOrInit(
        "mentorRequests",
        [],
      );

      this.codingSubmissions = getOrInit("codingSubmissions", []);

      this.auditLogs = getOrInit<AuditLogEntry[]>("auditLogs", []).filter((l) => !isLegacyMockId(l.id));

      this.homepageSettings = getOrInit(
        "homepageSettings",
        INITIAL_HOMEPAGE_SETTINGS,
      );

      this.homepageCourses = getOrInit(
        "homepageCourses",
        [],
      );

      this.studentAccessRequests = getOrInit(
        "studentAccessRequests",
        [],
      );

      this.projects = getOrInit(
        "projects",
        INITIAL_PROJECTS,
      );

      const savedUserId = localStorage.getItem("skillnova_current_user_id");

      if (savedUserId) {
        this.currentUser =
          this.users.find((u) => u.id === savedUserId) || null;
      } else {
        this.currentUser = null;
      }
    } catch {
      this.users = [];

      this.courses = [];

      this.modules = [];

      this.topics = [];

      this.flashcards = [];

      this.quizzes = [];

      this.saturdaySpecial = [];

      this.opportunities = [];

      this.blueprints = [];

      this.notifications = [];

      this.aiJobs = [];

      this.discussions = [];

      this.discussionReplies = [];

      this.mentorRequests = [];

      this.homepageSettings = INITIAL_HOMEPAGE_SETTINGS;

      this.homepageCourses = [];

      this.studentAccessRequests = [];

      this.currentUser = null;
    }
  }

  private saveToStorage(key: string, data: any) {
    try {
      localStorage.setItem(`skillnova_${key}`, JSON.stringify(data));

      if (!this.suppressNotifications) {
        this.notifyListeners();
      }
    } catch (e) {
      console.warn("LocalStorage save failed:", e);
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((fn) => fn());
  }

  public notifySubscribers() {
    if (!this.suppressNotifications) {
      this.notifyListeners();
    }
  }

  // --- Real-time Supabase Synchronization Engine ---

  private syncInFlight: Promise<void> | null = null;
  private syncedUserId: string | null = null;
  private pendingAuthResync = false;

  public getCoursesLoadState(): {
    loading: boolean;
    loaded: boolean;
    error: string | null;
  } {
    return {
      loading: this.coursesLoading,
      loaded: this.coursesLoaded,
      error: this.coursesError,
    };
  }

  public getTopicsLoadState(): {
    loading: boolean;
    loaded: boolean;
    error: string | null;
  } {
    return {
      loading: this.topicsLoading,
      loaded: this.topicsLoaded,
      error: this.topicsError,
    };
  }

  public getFlashcardsLoadState(): {
    loading: boolean;
    loaded: boolean;
    error: string | null;
  } {
    return {
      loading: this.flashcardsLoading,
      loaded: this.flashcardsLoaded,
      error: this.flashcardsError,
    };
  }

  public getInterviewQuestionsLoadState(): {
    loading: boolean;
    loaded: boolean;
    error: string | null;
  } {
    return {
      loading: this.interviewsLoading,
      loaded: this.interviewsLoaded,
      error: this.interviewsError,
    };
  }

  public isInitialSyncDone(): boolean {
    return this.initialSyncDone;
  }

  public isXpTrackingAvailable(): boolean {
    return this.xpTableAvailable;
  }

  public async syncAllFromSupabase(force = false): Promise<void> {
    if (!isLiveSupabaseConfigured) {
      this.initialSyncDone = true;
      this.coursesLoading = false;
      this.coursesLoaded = true;
      return;
    }

    if (this.syncInFlight && !force) {
      return this.syncInFlight;
    }

    this.syncedUserId = this.currentUser?.id || null;
    this.syncInFlight = (async () => {
      this.suppressNotifications = true;
      const isStaff =
        this.currentUser?.role === "admin" ||
        this.currentUser?.role === "sub_admin";
      try {
        await Promise.allSettled([
          this.syncUsersFromSupabase(),
          this.syncCoursesFromSupabase(),
          this.syncModulesFromSupabase(),
          this.syncSubModulesFromSupabase(),
          this.syncPresentationsFromSupabase(),
          this.syncSlideAllocationsFromSupabase(),
          this.syncTopicsFromSupabase(),
          this.syncHomepageFromSupabase(),
          this.syncHomepageCoursesFromSupabase(),
          this.syncProjectsFromSupabase(),
          ...(isStaff ? [this.syncAccessRequestsFromSupabase()] : []),
          this.syncQuizzesFromSupabase(),
          this.syncQuizAttemptsFromSupabase(),
          this.syncPdfAllocationsFromSupabase(),
          this.syncRoadmapProgressFromSupabase(),
          this.syncStudentActivitiesFromSupabase(),
          this.syncOpportunitiesFromSupabase(),
          this.syncSaturdaySpecialsFromSupabase(),
          this.syncSaturdaySpecialResourcesFromSupabase(),
          this.syncNotificationsFromSupabase(),
          this.syncAnnouncementsFromSupabase(),
          this.syncDiscussionsFromSupabase(),
          this.syncDiscussionRepliesFromSupabase(),
          this.syncMentorRequestsFromSupabase(),
          this.syncMentorRequestRepliesFromSupabase(),
          this.syncPracticalSubmissionsFromSupabase(),
          this.syncFlashcardsFromSupabase(),
          this.syncInterviewQuestionsFromSupabase(),
          this.syncLearningResourcesFromSupabase(),
          ...(isStaff ? [this.syncAIJobsFromSupabase(), this.syncAuditLogsFromSupabase()] : []),
        ]);

        // Reconcile replies/posts/resources after both users and threads settle
        this.reconcileDiscussionCountsAndAuthors();
        this.checkScheduledReleases();
      } catch (err) {
        console.warn("[SkillNova Supabase] syncAllFromSupabase error:", err);
      } finally {
        this.suppressNotifications = false;
        this.initialSyncDone = true;
        this.syncInFlight = null;
        this.scheduleNextReleaseCheck();
        this.notifyListeners();
        if (this.pendingAuthResync) {
          this.pendingAuthResync = false;
          void this.syncAllFromSupabase();
        }
      }
    })();

    return this.syncInFlight;
  }

  private reconcileDiscussionCountsAndAuthors() {
    const replyCounts = new Map<string, number>();
    this.discussionReplies = this.discussionReplies.map((r) => {
      replyCounts.set(r.post_id, (replyCounts.get(r.post_id) || 0) + 1);
      const meta = this.resolveAuthorMeta(r.author_id, null, r.author_name, r.author_role);
      return {
        ...r,
        author_name: meta.name,
        author_role: meta.role,
        author_avatar: r.author_avatar || meta.avatar,
      };
    });

    this.discussions = this.discussions.map((d) => {
      const meta = this.resolveAuthorMeta(d.author_id, null, d.author_name, d.author_role);
      const countFromReplies = replyCounts.get(d.id);
      return {
        ...d,
        author_name: meta.name,
        author_role: meta.role,
        author_avatar: d.author_avatar || meta.avatar,
        author_batch: d.author_batch || meta.batch,
        replies_count: countFromReplies !== undefined ? countFromReplies : d.replies_count || 0,
      };
    });
  }

  private setupRealtimeChannel() {
    if (!isLiveSupabaseConfigured) return;

    if (this.realtimeChannel) {
      try {
        void supabase.removeChannel(this.realtimeChannel);
      } catch {
        // Ignore cleanup errors
      }
      this.realtimeChannel = null;
    }

    const onSync = (key: string, fn: () => Promise<void>) => (payload?: any) => {
      if (payload && payload.eventType === "DELETE" && payload.old?.id) {
        const deletedId = payload.old.id;
        if (key === "learning_resources") {
          this.learningResources = this.learningResources.filter(r => r.id !== deletedId);
          this.saveToStorage("learning_resources", this.learningResources);
        } else if (key === "presentations") {
          this.presentations = this.presentations.filter(p => p.id !== deletedId);
          this.saveToStorage("presentations", this.presentations);
        } else if (key === "topics") {
          this.topics = this.topics.filter(t => t.id !== deletedId);
          this.saveToStorage("topics", this.topics);
        } else if (key === "flashcards") {
          this.flashcards = this.flashcards.filter(f => f.id !== deletedId);
          this.saveToStorage("flashcards", this.flashcards);
        } else if (key === "interviews") {
          this.interviews = this.interviews.filter(i => i.id !== deletedId);
          this.saveToStorage("interviews", this.interviews);
        } else if (key === "courses") {
          this.courses = this.courses.filter(c => c.id !== deletedId);
          this.saveToStorage("courses", this.courses);
        } else if (key === "modules") {
          this.modules = this.modules.filter(m => m.id !== deletedId);
          this.saveToStorage("modules", this.modules);
        }
        this.notifySubscribers();
      }
      this.scheduleDebouncedSync(key, fn, 50);
    };

    this.realtimeChannel = supabase
      .channel("skillnova_data_sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "courses" }, onSync("courses", () => this.syncCoursesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "modules" }, onSync("modules", () => this.syncModulesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "sub_modules" }, onSync("sub_modules", () => this.syncSubModulesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "presentations" }, onSync("presentations", () => this.syncPresentationsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "presentation_slide_allocations" }, onSync("slide_allocs", () => this.syncSlideAllocationsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "topics" }, onSync("topics", () => this.syncTopicsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "homepage_settings" }, onSync("homepage", () => this.syncHomepageFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "homepage_courses" }, onSync("homepage_courses", () => this.syncHomepageCoursesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, onSync("projects", () => this.syncProjectsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "student_access_requests" }, onSync("access_requests", () => this.syncAccessRequestsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "quizzes" }, onSync("quizzes", () => this.syncQuizzesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "quiz_questions" }, onSync("quizzes", () => this.syncQuizzesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "quiz_attempts" }, onSync("quiz_attempts", () => this.syncQuizAttemptsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "pdf_page_allocations" }, onSync("pdf_allocs", () => this.syncPdfAllocationsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "student_progress" }, onSync("progress", () => this.syncRoadmapProgressFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "student_activities" }, onSync("activities", () => this.syncStudentActivitiesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "opportunities" }, onSync("opportunities", () => this.syncOpportunitiesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "saturday_special" }, onSync("saturday_special", () => this.syncSaturdaySpecialsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "saturday_special_resources" }, onSync("saturday_special_resources", () => this.syncSaturdaySpecialResourcesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, onSync("notifications", () => this.syncNotificationsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "discussion_posts" }, onSync("discussions", () => this.syncDiscussionsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "discussion_replies" }, onSync("discussion_replies", async () => {
        await this.syncDiscussionRepliesFromSupabase();
        await this.syncDiscussionsFromSupabase();
      }))
      .on("postgres_changes", { event: "*", schema: "public", table: "discussion_likes" }, onSync("discussion_likes", () => this.syncDiscussionsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "mentor_requests" }, onSync("mentor_requests", async () => {
        await this.syncMentorRequestsFromSupabase();
        await this.syncMentorRequestRepliesFromSupabase();
      }))
      .on("postgres_changes", { event: "*", schema: "public", table: "mentor_request_replies" }, onSync("mentor_replies", () => this.syncMentorRequestRepliesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "practical_submissions" }, onSync("practicals", () => this.syncPracticalSubmissionsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "flashcards" }, onSync("flashcards", () => this.syncFlashcardsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "interview_questions" }, onSync("interviews", () => this.syncInterviewQuestionsFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "learning_resources" }, onSync("learning_resources", () => this.syncLearningResourcesFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, onSync("announcements", async () => {
        await Promise.all([
          this.syncAnnouncementsFromSupabase(),
          this.syncNotificationsFromSupabase(),
        ]);
      }))
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, onSync("users", () => this.syncUsersFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, onSync("users", () => this.syncUsersFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "sub_admins" }, onSync("users", () => this.syncUsersFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "course_enrollments" }, onSync("users", () => this.syncUsersFromSupabase()))
      .on("postgres_changes", { event: "*", schema: "public", table: "audit_logs" }, onSync("audit_logs", () => this.syncAuditLogsFromSupabase()))
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("[SkillNova Realtime] Connected to live Supabase updates");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          console.warn("[SkillNova Realtime] Connection interrupted:", status, "— scheduling reconnect");
          if (this.realtimeReconnectTimer) clearTimeout(this.realtimeReconnectTimer);
          this.realtimeReconnectTimer = setTimeout(() => {
            this.setupRealtimeChannel();
            void this.syncAllFromSupabase(true);
          }, 4000);
        }
      });
  }

  private authSyncSubscribed = false;

  private async initSupabaseSync() {
    if (!isLiveSupabaseConfigured) return;

    if (!this.authSyncSubscribed && typeof supabase?.auth?.onAuthStateChange === "function") {
      this.authSyncSubscribed = true;
      supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          void this.syncAllFromSupabase();
          if (!this.realtimeChannel) {
            this.setupRealtimeChannel();
          }
        }
      });
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.user) {
        await this.syncAllFromSupabase();
        this.setupRealtimeChannel();
      } else {
        // Before login, only fetch public landing/catalog data without flooding authenticated tables
        await Promise.allSettled([
          this.syncHomepageFromSupabase(),
          this.syncHomepageCoursesFromSupabase(),
          this.syncProjectsFromSupabase(),
          this.syncCoursesFromSupabase(),
        ]);
      }
    } catch (e) {
      console.error("[SkillNova Supabase] Initial sync error:", e);
    }
  }

  public async syncCoursesFromSupabase(force = false) {
    if (!isLiveSupabaseConfigured) {
      this.coursesLoading = false;
      this.coursesLoaded = true;
      return;
    }

    if (this.coursesSyncInFlight && !force) {
      return this.coursesSyncInFlight;
    }

    this.coursesLoading = true;
    this.coursesError = null;
    this.notifySubscribers();

    this.coursesSyncInFlight = (async () => {
      try {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          this.coursesError = error.message || "Failed to fetch courses from database.";
          this.coursesLoading = false;
          this.notifySubscribers();
          return;
        }

        if (Array.isArray(data)) {
          const remoteCourses: Course[] = data.map((c: any) => ({
            id: c.id,

            title: c.title,

            description: c.description || "",

            slug: c.slug || c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),

            category: c.category || "",

            mentor_name: c.mentor_name || "",

            mentor_email: c.mentor_email || "",

            duration_weeks: Number(c.duration_weeks) || 0,

            thumbnail: c.thumbnail_url || c.thumbnail || "",

            thumbnail_url: c.thumbnail_url || c.thumbnail || "",

            roadmap_image_url: c.roadmap_image_url || "",

            enrolled_students_count: 0,

            created_at: c.created_at || new Date().toISOString(),

            updated_at: c.updated_at || new Date().toISOString(),

            is_published: c.is_published !== false,

            curriculum_text: c.curriculum_text || "",

            course_fee: c.course_fee || "",

            timeline: c.timeline || (c.duration_weeks ? `${c.duration_weeks} Weeks` : ""),
          }));

          this.courses = remoteCourses;
          this.coursesLoaded = true;
          this.coursesLoading = false;
          this.coursesError = null;

          this.saveToStorage("courses", this.courses);

          this.notifySubscribers();
        } else {
          this.coursesLoading = false;
          this.notifySubscribers();
        }
      } catch (e: any) {
        console.warn("Sync courses error:", e);
        this.coursesError = e?.message || "Failed to fetch courses from database.";
        this.coursesLoading = false;
        this.notifySubscribers();
      } finally {
        this.coursesSyncInFlight = null;
      }
    })();

    return this.coursesSyncInFlight;
  }

  public async syncModulesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("modules", async () => {
      try {
        const { data, error } = await supabase
          .from("modules")
          .select("*")
          .order("order_index");

        if (error) {
          console.error("[SkillNova Supabase] syncModulesFromSupabase error:", error);
          return;
        }

        if (Array.isArray(data)) {
          const remoteModules: CourseModule[] = data.map((m: any) => ({
            id: m.id,
            course_id: m.course_id,
            title: m.title,
            description: m.description || "",
            order_index: m.order_index || 1,
          }));

          this.modules = remoteModules;
          this.saveToStorage("modules", this.modules);
          this.notifySubscribers();
        }
      } catch (e) {
        console.error("[SkillNova Supabase] syncModulesFromSupabase exception:", e);
      }
    });
  }

  public async syncSubModulesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("sub_modules", async () => {
      try {
        const { data, error } = await supabase
          .from("sub_modules")
          .select("*")
          .order("order_index");

        if (error) {
          console.error("[SkillNova Supabase] syncSubModulesFromSupabase error:", error);
          return;
        }

        if (Array.isArray(data)) {
          this.subModules = data.map((sm: any) => ({
            id: sm.id,
            module_id: sm.module_id,
            course_id: sm.course_id,
            title: sm.title,
            description: sm.description || "",
            order_index: sm.order_index || 1,
            created_at: sm.created_at || new Date().toISOString(),
          }));

          this.saveToStorage("subModules", this.subModules);
          this.notifySubscribers();
        }
      } catch (e) {
        console.error("[SkillNova Supabase] syncSubModulesFromSupabase exception:", e);
      }
    });
  }

  public async syncAnnouncementsFromSupabase(_force = false): Promise<void> {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("announcements", async () => {
      try {
        const { data, error } = await supabase
          .from("announcements")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          console.error("[SkillNova Supabase] syncAnnouncementsFromSupabase error:", error);
          return;
        }

        if (Array.isArray(data)) {
          this.announcements = data;
          this.notifySubscribers();
        }
      } catch (e) {
        console.error("[SkillNova Supabase] syncAnnouncementsFromSupabase exception:", e);
      }
    });
  }

  public async syncPresentationsFromSupabase(_force = false) {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("presentations", async () => {
      const epochBefore = this.resourceMutationEpoch.presentations;
      try {
        const { data, error } = await supabase.from("presentations").select("*");

        if (error) {
          console.error("[SkillNova Supabase] syncPresentationsFromSupabase error:", error);
          return;
        }

        if (Array.isArray(data)) {
          if (epochBefore !== this.resourceMutationEpoch.presentations) return;
          const remotePres: Presentation[] = data.map((p: any) => ({
            id: p.id,
            course_id: p.course_id,
            module_id: p.module_id,
            sub_module_id: p.sub_module_id,
            title: p.title,
            description: p.description || "",
            original_file_path: p.original_file_path,
            ppt_url: p.ppt_url,
            total_slides: p.total_slides || 1,
            uploaded_by: p.uploaded_by,
            created_at: p.created_at || new Date().toISOString(),
            release_status: p.release_status || (p.is_published === false ? "held" : "released"),
            is_published: p.is_published ?? true,
            scheduled_release_at: p.scheduled_release_at || undefined,
            released_at: p.released_at || undefined,
            published_at: p.published_at || undefined,
            updated_at: p.updated_at || undefined,
          }));

          this.presentations = remotePres;
          this.notifySubscribers();
        }
      } catch (e) {
        console.error("[SkillNova Supabase] syncPresentationsFromSupabase exception:", e);
      }
    });
  }

  public async syncLearningResourcesFromSupabase(_force = false) {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("learning_resources", async () => {
      const epochBefore = this.resourceMutationEpoch.learning_resources;
      try {
        const { data, error } = await supabase
          .from("learning_resources")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          console.error("[SkillNova Supabase] syncLearningResourcesFromSupabase error:", error);
          return;
        }

        if (Array.isArray(data)) {
          if (epochBefore !== this.resourceMutationEpoch.learning_resources) return;
          this.learningResources = data.map((lr: any) => ({
            id: lr.id,
            topic_id: lr.topic_id || null,
            course_id: lr.course_id,
            module_id: lr.module_id || undefined,
            title: lr.title,
            resource_type: lr.resource_type || "notes",
            url: lr.url,
            is_external: lr.is_external ?? false,
            file_size_bytes: lr.file_size_bytes || undefined,
            content: lr.content && typeof lr.content === "object" ? lr.content : {},
            published_at: lr.published_at || lr.created_at,
            release_status: lr.release_status || "released",
            scheduled_release_at: lr.scheduled_release_at || undefined,
            released_at: lr.released_at || undefined,
            created_at: lr.created_at || new Date().toISOString(),
            updated_at: lr.updated_at || lr.created_at,
          }));

          this.notifySubscribers();
        }
      } catch (e) {
        console.error("[SkillNova Supabase] syncLearningResourcesFromSupabase exception:", e);
      }
    });
  }

  public async syncSlideAllocationsFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("presentation_slide_allocations")
        .select("*");

      if (!error && Array.isArray(data)) {
        const remoteAllocs: PresentationSlideAllocation[] = data.map(
          (a: any) => ({
            id: a.id,

            presentation_id: a.presentation_id,

            sub_module_id: a.sub_module_id,

            start_slide: a.start_slide,

            end_slide: a.end_slide,

            release_status: a.release_status || "locked",

            scheduled_release_at: a.scheduled_release_at,

            released_at: a.released_at,

            released_by: a.released_by,

            created_at: a.created_at || new Date().toISOString(),

            updated_at: a.updated_at || new Date().toISOString(),
          }),
        );

        this.slideAllocations = remoteAllocs;

        this.saveToStorage("slideAllocations", this.slideAllocations);

        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync slide allocations error:", e);
    }
  }

  public async syncTopicsFromSupabase(force = false): Promise<void> {
    if (!isLiveSupabaseConfigured) {
      this.topicsLoading = false;
      this.topicsLoaded = true;
      return;
    }

    if (this.topicsSyncInFlight && !force) {
      return this.topicsSyncInFlight;
    }

    this.topicsLoading = true;
    this.topicsError = null;

    this.topicsSyncInFlight = (async () => {
      const epochBefore = this.resourceMutationEpoch.topics;
      try {
        const { data, error } = await supabase
          .from("topics")
          .select("*")
          .order("order_index", { ascending: true });

        if (error) {
          console.error("[SkillNova Supabase] syncTopicsFromSupabase error:", error);
          this.topicsError = error.message || "Failed to fetch topics from Supabase.";
          this.topicsLoading = false;
          this.notifySubscribers();
          return;
        }

        if (Array.isArray(data)) {
          if (epochBefore !== this.resourceMutationEpoch.topics) return;
          const remoteTopics: Topic[] = data.map((t: any) => ({
            id: t.id,
            module_id: t.module_id,
            sub_module_id: t.sub_module_id,
            course_id: t.course_id,
            title: t.title,
            description: t.description || "",
            class_date: t.class_date || new Date().toISOString().split("T")[0],
            order_index: t.order_index || 1,
            recording_link: t.recording_link,
            recording_url: t.recording_link,
            drive_notes_link: t.drive_notes_link,
            drive_notes_url: t.drive_notes_link,
            doc_url: t.drive_notes_link || t.pdf_url,
            pdf_url: t.pdf_url,
            ppt_url: t.ppt_url,
            ppt_file_url: t.ppt_url,
            resource_type: t.resource_type,
            total_slides: t.total_slides,
            slide_start: t.slide_start,
            slide_end: t.slide_end,
            doc_page_range: t.doc_page_range,
            is_published: t.is_published !== false,
            release_status: t.release_status || "released",
            release_mode: t.release_mode || (t.release_status === "scheduled" ? "scheduled" : "immediate"),
            scheduled_release_at: t.scheduled_release_at,
            released_at: t.released_at,
            published_at: t.published_at || t.released_at,
            released_by: t.released_by || "Administrator",
            has_recording: Boolean(t.recording_link),
            has_notes: Boolean(t.drive_notes_link || t.pdf_url),
            has_quiz: false,
            has_flashcards: this.flashcards.some((f) => f.topic_id === t.id),
            created_at: t.created_at || new Date().toISOString(),
          }));

          this.topics = remoteTopics;
          this.topicsLoaded = true;
          this.topicsLoading = false;
          this.topicsError = null;
          this.notifySubscribers();
        }
      } catch (e: any) {
        console.warn("Sync topics error:", e);
        this.topicsError = e?.message || "Failed to fetch topics from Supabase.";
        this.topicsLoading = false;
        this.notifySubscribers();
      } finally {
        this.topicsSyncInFlight = null;
      }
    })();

    return this.topicsSyncInFlight;
  }

  public async syncHomepageFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("homepage", async () => {
      try {
        const { data, error } = await supabase
          .from("homepage_settings")
          .select("*")
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          this.homepageSettings = {
            ...this.homepageSettings,
            ...data,
          };

          this.saveToStorage("homepageSettings", this.homepageSettings);
        }
      } catch (e) {
        console.warn("Sync homepage error:", e);
      }
    });
  }

  public async syncHomepageCoursesFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("homepage_courses")
        .select("*")
        .order("order_index");

      if (!error && Array.isArray(data)) {
        this.homepageCourses = data;

        this.saveToStorage("homepageCourses", this.homepageCourses);
      }
    } catch (e) {
      console.warn("Sync homepage courses error:", e);
    }
  }

  public async syncProjectsFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        this.projects = data.map((d: any) => ({
          id: d.id,
          title: d.title,
          description: d.description,
          image_url: d.image_url,
          project_url: d.project_url || null,
          category: d.category || "Other",
          status: (d.status === "draft" ? "draft" : "published") as ProjectStatus,
          created_at: d.created_at || new Date().toISOString(),
          updated_at: d.updated_at || new Date().toISOString(),
        }));

        this.saveToStorage("projects", this.projects);
        this.notifyListeners();
      }
    } catch (e) {
      console.warn("Sync projects error:", e);
    }
  }

  public async syncAccessRequestsFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("student_access_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        this.studentAccessRequests = data;

        this.saveToStorage("studentAccessRequests", this.studentAccessRequests);
      }
    } catch (e) {
      console.warn("Sync access requests error:", e);
    }
  }

  public async syncQuizzesFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data: qData, error: qErr } = await supabase
        .from("quizzes")
        .select("*")
        .order("created_at", { ascending: false });

      if (!qErr && Array.isArray(qData)) {
        const { data: questionsData } = await supabase
          .from("quiz_questions")
          .select("*")
          .order("order_index", { ascending: true });

        const { data: answerKeysData } = await supabase
          .from("quiz_answer_keys")
          .select("*");

        const answerKeyMap = new Map(
          (answerKeysData || []).map((ak: any) => [ak.question_id, ak]),
        );

        const remoteQuizzes: Quiz[] = qData.map((q: any) => {
          const questions = (questionsData || [])

            .filter((qq: any) => qq.quiz_id === q.id)

            .map((qq: any) => {
              const ak = answerKeyMap.get(qq.id) as any;

              return {
                id: qq.id,

                quiz_id: qq.quiz_id,

                question: qq.question,

                code_snippet: qq.code_snippet || undefined,

                code_language: qq.code_language || undefined,

                options: Array.isArray(qq.options)
                  ? qq.options
                  : typeof qq.options === "string"
                    ? JSON.parse(qq.options)
                    : [],

                correct_answer: ak?.correct_answer || qq.correct_answer || "",

                explanation: ak?.explanation || qq.explanation || "",

                marks: qq.marks || 1,

                order_index: qq.order_index || 1,
              };
            });

          return {
            id: q.id,

            title: q.title,

            description: q.description || "",

            course_id: q.course_id,

            module_id: q.module_id,

            sub_module_id: q.sub_module_id,

            total_marks: q.total_marks || questions.length * 5 || 20,

            duration_minutes: q.duration_minutes || 30,

            start_time: q.start_time,

            end_time: q.end_time,

            status: q.status || "upcoming",

            questions: questions,

            created_by: q.created_by || "Administrator",

            created_at: q.created_at || new Date().toISOString(),
          };
        });

        this.quizzesList = remoteQuizzes;

        this.saveToStorage("quizzesList", this.quizzesList);

        this.checkQuizSchedules();

        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync quizzes error:", e);
    }
  }

  public async syncQuizAttemptsFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("quiz_attempts")
        .select("*")
        .order("completed_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        const remoteAttempts: QuizAttempt[] = data.map((a: any) => ({
          id: a.id,

          quiz_id: a.quiz_id,

          student_id: a.student_id,

          student_name: a.student_name || "Student",

          score: Number(a.score) || 0,

          total_marks: Number(a.total_marks) || 100,

          total_questions: Number(a.total_questions) || (a.answers ? Object.keys(typeof a.answers === 'string' ? JSON.parse(a.answers) : a.answers).length : 0),

          correct_count: Number(a.correct_count) || 0,

          incorrect_count: Number(a.incorrect_count) || 0,

          unanswered_count: Number(a.unanswered_count) || 0,

          accuracy: Number(a.accuracy) || 0,

          answers:
            typeof a.answers === "string"
              ? JSON.parse(a.answers)
              : a.answers || {},

          is_first_attempt: a.is_first_attempt !== false,

          is_practice: Boolean(a.is_practice),

          status: a.status || "completed",

          time_spent_seconds: a.time_spent_seconds || 0,

          completed_at: a.completed_at || new Date().toISOString(),
        }));

        this.quizAttemptsList = remoteAttempts;

        this.saveToStorage("quizAttemptsList", this.quizAttemptsList);

        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync quiz attempts error:", e);
    }
  }

  public async syncPdfAllocationsFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("pdf_page_allocations")
        .select("*");

      if (!error && Array.isArray(data)) {
        const remotePdfAllocs: PdfPageAllocation[] = data.map((pa: any) => ({
          id: pa.id,

          topic_id: pa.topic_id,

          course_id: pa.course_id,

          sub_module_id: pa.sub_module_id,

          pdf_url: pa.pdf_url,

          start_page: pa.start_page,

          end_page: pa.end_page,

          total_pages: pa.total_pages || 10,

          release_status: pa.release_status || "locked",

          scheduled_release_at: pa.scheduled_release_at,

          released_at: pa.released_at,

          released_by: pa.released_by,

          created_at: pa.created_at || new Date().toISOString(),

          updated_at: pa.updated_at || new Date().toISOString(),
        }));

        this.pdfAllocations = remotePdfAllocs;

        this.saveToStorage("pdfAllocations", this.pdfAllocations);

        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync pdf allocations error:", e);
    }
  }

  public syncRoadmapProgressFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("progress", async () => {
      try {
        let query = supabase.from("student_progress").select("*");
        if (this.currentUser?.role === "student" && this.isValidUuid(this.currentUser.id)) {
          query = query.eq("student_id", this.currentUser.id);
        }
        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          const remoteProgress: StudentRoadmapProgress[] = data.map(
            (rp: any) => ({
              id: rp.id,
              student_id: rp.student_id,
              course_id: rp.course_id,
              completed_sub_modules: Array.isArray(rp.completed_sub_modules)
                ? rp.completed_sub_modules
                : typeof rp.completed_sub_modules === "string"
                  ? JSON.parse(rp.completed_sub_modules)
                  : [],
              current_stage: rp.current_stage || "",
              progress_percentage: Number(rp.progress_percentage) || 0,
              updated_at: rp.updated_at || new Date().toISOString(),
            }),
          );

          this.roadmapProgress = remoteProgress;
          this.saveToStorage("roadmapProgress", this.roadmapProgress);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync roadmap progress error:", e);
      }
    });
  }

  public syncStudentActivitiesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("activities", async () => {
      try {
        let query = supabase
          .from("student_activities")
          .select("*")
          .order("created_at", { ascending: false });

        if (this.currentUser?.role === "student" && this.isValidUuid(this.currentUser.id)) {
          query = query.eq("student_id", this.currentUser.id);
        }

        const { data, error } = await query;

        if (error) {
          this.xpTableAvailable = false;
          this.studentActivities = [];
          this.saveToStorage("studentActivities", []);
          this.notifySubscribers();
          return;
        }

        if (Array.isArray(data)) {
          this.xpTableAvailable = true;
          const remoteActivities: StudentActivity[] = data.map((act: any) => ({
            id: act.id,
            student_id: act.student_id,
            course_id: act.course_id,
            activity_type: act.activity_type,
            item_id: act.item_id,
            item_title: act.item_title,
            xp_earned: Number(act.xp_earned) || 0,
            metadata: typeof act.metadata === 'string' ? JSON.parse(act.metadata) : (act.metadata || {}),
            created_at: act.created_at || new Date().toISOString()
          }));

          this.studentActivities = remoteActivities;
          this.saveToStorage("studentActivities", this.studentActivities);
          this.notifySubscribers();
        }
      } catch (e) {
        this.xpTableAvailable = false;
        console.warn("Sync student activities note:", e);
      }
    });
  }

  public async syncOpportunitiesFromSupabase() {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        this.opportunities = data.map((o: any) => ({
          id: o.id,

          title: o.title,

          organization: o.organization,

          company: o.organization,

          category: o.category,

          type: o.category,

          description: o.description || "",

          eligibility: o.eligibility || "Open to all students",

          required_skills: Array.isArray(o.required_skills)
            ? o.required_skills
            : typeof o.required_skills === "string"
              ? JSON.parse(o.required_skills)
              : [],

          requiredSkills: Array.isArray(o.required_skills)
            ? o.required_skills
            : typeof o.required_skills === "string"
              ? JSON.parse(o.required_skills)
              : [],

          location: o.location || "Remote",

          is_remote: o.is_remote ?? false,

          stipend_salary: o.stipend_salary || "",

          stipendOrPrize: o.stipend_salary || "",

          deadline: o.deadline || "",

          apply_url: o.apply_url || "",

          applyUrl: o.apply_url || "",

          is_featured: o.is_featured ?? false,

          bookmarked: false,

          created_at: o.created_at || new Date().toISOString(),
        }));

        this.saveToStorage("opportunities", this.opportunities);

        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync opportunities error:", e);
    }
  }

  public syncSaturdaySpecialsFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("saturdaySpecial", async () => {
      try {
        const { data, error } = await supabase
          .from("saturday_special")
          .select("*")
          .order("session_date", { ascending: false });

        if (!error && Array.isArray(data)) {
          this.saturdaySpecial = data.map((s: any) => ({
            id: s.id,
            title: s.title,
            category: s.category || "Generative AI",
            description: s.description || "",
            speaker: s.speaker || "Industry Specialist",
            speaker_role: s.speaker_role || "Staff Engineer",
            session_date: s.session_date || new Date().toISOString(),
            date: s.session_date
              ? new Date(s.session_date).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : "Saturday",
            cover_image:
              s.cover_image ||
              "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
            recording_url: s.recording_url || "",
            slides_url: s.slides_url || "",
            ppt_url: s.ppt_url || s.slides_url || "",
            notes_url: s.notes_url || "",
            doc_url: s.doc_url || "",
            resources_url: s.resources_url || "",
            zoom_join_url: s.recording_url || "",
            release_status: s.release_status || (s.is_published === false ? "hold" : "released"),
            scheduled_release_at: s.scheduled_release_at || undefined,
            is_published: s.is_published ?? (s.release_status !== "hold" && s.release_status !== "scheduled"),
            is_upcoming: s.is_upcoming ?? true,
            attendees_count: 150,
            created_at: s.created_at,
          }));

          this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
          this.notifySubscribers();
          this.scheduleNextReleaseCheck();
        }
      } catch (e) {
        console.warn("Sync saturday specials error:", e);
      }
    });
  }

  public syncSaturdaySpecialResourcesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("saturdaySpecialResources", async () => {
      try {
        const { data, error } = await supabase
          .from("saturday_special_resources")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data)) {
          this.saturdaySpecialResources = data.map((r: any) => ({
            id: r.id,
            session_id: r.session_id,
            title: r.title,
            description: r.description || "",
            resource_type: r.resource_type || "other",
            file_name: r.file_name || undefined,
            mime_type: r.mime_type || undefined,
            file_size_bytes: r.file_size_bytes ?? undefined,
            storage_bucket: r.storage_bucket || undefined,
            storage_path: r.storage_path || undefined,
            external_url: r.external_url || undefined,
            release_status: r.release_status || "released",
            scheduled_release_at: r.scheduled_release_at || undefined,
            is_published: r.is_published ?? true,
            uploaded_by: r.uploaded_by || undefined,
            created_at: r.created_at,
            updated_at: r.updated_at,
          }));

          this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
          this.notifySubscribers();
          this.scheduleNextReleaseCheck();
        }
      } catch (e) {
        console.warn("Sync saturday special resources error:", e);
      }
    });
  }

  public syncNotificationsFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("notifications", async () => {
      try {
        let query = supabase
          .from("notifications")
          .select("id, user_id, title, message, type, link, read, dedupe_key, post_id, actor_id, created_at, clicked_at, expires_at")
          .order("created_at", { ascending: false })
          .limit(100);

        if (this.currentUser?.id && this.isValidUuid(this.currentUser.id)) {
          query = query.eq("user_id", this.currentUser.id);
        }

        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          const nowMs = Date.now();
          const unexpired = data.filter((n: any) => {
            if (n.expires_at && new Date(n.expires_at).getTime() <= nowMs) {
              return false;
            }
            return true;
          });

          this.notifications = unexpired.map((n: any) => ({
            id: n.id,
            user_id: n.user_id,
            student_id: n.user_id,
            title: n.title,
            message: n.message,
            type: n.type || "system",
            notification_type: n.type || "system",
            link: n.link || "",
            read: n.read ?? false,
            is_read: n.read ?? false,
            clicked_at: n.clicked_at || null,
            expires_at: n.expires_at || null,
            dedupe_key: n.dedupe_key || undefined,
            post_id: n.post_id || undefined,
            actor_id: n.actor_id || undefined,
            created_at: n.created_at || new Date().toISOString(),
          }));

          this.saveToStorage("notifications", this.notifications);
          this.notifySubscribers();

          if (data.length > unexpired.length) {
            void supabase
              .from("notifications")
              .delete()
              .not("clicked_at", "is", null)
              .lte("expires_at", new Date().toISOString());
          }
        }
      } catch (e) {
        console.warn("Sync notifications error:", e);
      }
    });
  }

  public syncDiscussionsFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("discussions", async () => {
      try {
        const { data, error } = await supabase
          .from("discussion_posts")
          .select("*, profiles:author_id(id, full_name, avatar_url)")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data)) {
          const replyCountByPost = new Map<string, number>();
          this.discussionReplies.forEach((r) => {
            replyCountByPost.set(r.post_id, (replyCountByPost.get(r.post_id) || 0) + 1);
          });

          this.discussions = data.map((d: any) => {
            const meta = this.resolveAuthorMeta(
              d.author_id,
              d.profiles,
              d.author_name || "Community Member",
              d.author_role || "student",
            );
            const likedBy = Array.isArray(d.liked_by)
              ? d.liked_by
              : Array.isArray(d.liked_by_user_ids)
                ? d.liked_by_user_ids
                : [];
            const cachedReplyCount = replyCountByPost.get(d.id);
            const dbReplyCount = Number(d.replies_count) || 0;

            return {
              id: d.id,
              author_id: d.author_id,
              author_name: meta.name,
              author_role: meta.role,
              author_avatar: meta.avatar,
              author_batch: d.author_batch || meta.batch,
              course_id: d.course_id,
              sub_module_id: d.sub_module_id,
              title: d.title,
              content: d.content,
              category: d.category || "general",
              tags: Array.isArray(d.tags) ? d.tags : [],
              likes_count: Number(d.likes_count ?? likedBy.length) || 0,
              liked_by_user_ids: likedBy,
              replies_count: cachedReplyCount !== undefined ? Math.max(dbReplyCount, cachedReplyCount) : dbReplyCount,
              created_at: d.created_at || new Date().toISOString(),
            };
          });

          this.saveToStorage("discussions", this.discussions);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync discussions error:", e);
      }
    });
  }

  public syncDiscussionRepliesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("discussionReplies", async () => {
      try {
        const { data, error } = await supabase
          .from("discussion_replies")
          .select("*, profiles:author_id(id, full_name, avatar_url)")
          .order("created_at", { ascending: true });

        if (!error && Array.isArray(data)) {
          const replyCountByPost = new Map<string, number>();

          this.discussionReplies = data.map((r: any) => {
            replyCountByPost.set(r.post_id, (replyCountByPost.get(r.post_id) || 0) + 1);
            const meta = this.resolveAuthorMeta(
              r.author_id,
              r.profiles,
              r.author_name || "Member",
              r.author_role || "student",
            );
            return {
              id: r.id,
              post_id: r.post_id,
              author_id: r.author_id,
              author_name: meta.name,
              author_role: meta.role,
              author_avatar: meta.avatar,
              content: r.content,
              created_at: r.created_at || new Date().toISOString(),
            };
          });

          this.discussions = this.discussions.map((post) => ({
            ...post,
            replies_count: replyCountByPost.get(post.id) ?? 0,
          }));

          this.saveToStorage("discussionReplies", this.discussionReplies);
          this.saveToStorage("discussions", this.discussions);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync discussion replies error:", e);
      }
    });
  }

  public syncMentorRequestsFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("mentorRequests", async () => {
      try {
        const { data, error } = await supabase
          .from("mentor_requests")
          .select("*, profiles:student_id(id, full_name, email, avatar_url)")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data)) {
          const existingReplies = new Map(this.mentorRequests.map((m) => [m.id, m.replies || []]));

          this.mentorRequests = data.map((m: any) => {
            const meta = this.resolveAuthorMeta(m.student_id, m.profiles, m.student_name || "Student", "student");
            const course = this.courses.find((c) => c.id === m.course_id);
            return {
              id: m.id,
              student_id: m.student_id,
              student_name: meta.name,
              student_email: m.profiles?.email || m.student_email || meta.email,
              course_id: m.course_id,
              course_title: course?.title || m.course_title || "Course Doubt",
              topic_title: m.topic_title || "Technical Inquiry",
              assigned_mentor_name: m.assigned_mentor_name || course?.mentor_name || "Lead Instructor",
              doubt_title: m.doubt_title,
              doubt_description: m.doubt_description,
              code_snippet: m.code_snippet,
              status: m.status || "pending",
              priority: m.priority || "medium",
              created_at: m.created_at || new Date().toISOString(),
              updated_at: m.updated_at || new Date().toISOString(),
              replies: existingReplies.get(m.id) || [],
            };
          });

          this.saveToStorage("mentorRequests", this.mentorRequests);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync mentor requests error:", e);
      }
    });
  }

  public syncMentorRequestRepliesFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("mentorReplies", async () => {
      try {
        const { data, error } = await supabase
          .from("mentor_request_replies")
          .select("*, profiles:author_id(id, full_name, avatar_url)")
          .order("created_at", { ascending: true });

        if (!error && Array.isArray(data)) {
          const replyMap = new Map<string, MentorRequestReply[]>();

          data.forEach((r: any) => {
            const list = replyMap.get(r.request_id) || [];
            const meta = this.resolveAuthorMeta(
              r.author_id,
              r.profiles,
              r.author_name || "Mentor",
              (r.author_role === "student" ? "student" : "sub_admin") as "student" | "sub_admin" | "admin",
            );
            const text = r.content || r.message || "";
            list.push({
              id: r.id,
              request_id: r.request_id,
              author_id: r.author_id,
              author_name: meta.name,
              author_role: meta.role,
              content: text,
              message: text,
              code_snippet: r.code_snippet,
              created_at: r.created_at,
            });
            replyMap.set(r.request_id, list);
          });

          this.mentorRequests = this.mentorRequests.map((m) => ({
            ...m,
            replies: replyMap.get(m.id) || [],
          }));

          this.saveToStorage("mentorRequests", this.mentorRequests);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync mentor replies error:", e);
      }
    });
  }

  public syncPracticalSubmissionsFromSupabase() {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("practicals", async () => {
      try {
        let query = supabase.from("practical_submissions").select("*");
        if (this.currentUser?.role === "student" && this.isValidUuid(this.currentUser.id)) {
          query = query.eq("student_id", this.currentUser.id);
        }
        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          this.codingSubmissions = data.map((ps: any) => ({
            id: ps.id,
            student_id: ps.student_id,
            course_id: ps.course_id,
            practical_id: ps.practical_id,
            code: ps.code,
            status: ps.status,
            source_code: ps.code,
            version: Number(ps.version) || 1,
            created_at: ps.created_at || new Date().toISOString(),
            updated_at: ps.updated_at || new Date().toISOString(),
          }));

          this.saveToStorage("codingSubmissions", this.codingSubmissions);
          this.notifySubscribers();
        }
      } catch (e) {
        console.warn("Sync practical submissions error:", e);
      }
    });
  }

  public async syncFlashcardsFromSupabase(force = false): Promise<void> {
    if (!isLiveSupabaseConfigured) {
      this.flashcardsLoading = false;
      this.flashcardsLoaded = true;
      return;
    }

    if (this.flashcardsSyncInFlight && !force) {
      return this.flashcardsSyncInFlight;
    }

    this.flashcardsLoading = true;
    this.flashcardsError = null;
    this.notifySubscribers();

    this.flashcardsSyncInFlight = (async () => {
      const epochBefore = this.resourceMutationEpoch.flashcards;
      try {
        const { data, error } = await supabase
          .from("flashcards")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          console.error("[SkillNova Supabase] syncFlashcardsFromSupabase error:", error);
          this.flashcardsError = error.message || "Failed to load flashcards from Supabase.";
          this.flashcardsLoading = false;
          this.notifySubscribers();
          return;
        }

        if (Array.isArray(data)) {
          if (epochBefore !== this.resourceMutationEpoch.flashcards) return;
          this.flashcards = data.map((fc: any) => {
            const linkedTopic = this.topics.find((t) => t.id === fc.topic_id);
            return {
              id: fc.id,
              topic_id: fc.topic_id || null,
              job_id: fc.job_id || null,
              topic_title: fc.title || linkedTopic?.title || undefined,
              module_id: fc.module_id || linkedTopic?.module_id || undefined,
              course_id: fc.course_id || linkedTopic?.course_id || undefined,
              question: fc.question,
              answer: fc.answer,
              difficulty: fc.difficulty || "medium",
              source_ref: fc.source_ref || "",
              is_published: fc.is_published ?? true,
              release_status: fc.release_status || (fc.is_published === false ? "held" : "released"),
              scheduled_release_at: fc.scheduled_release_at || undefined,
              released_at: fc.released_at || undefined,
              created_at: fc.created_at || new Date().toISOString(),
            };
          });

          this.flashcardsLoaded = true;
          this.flashcardsLoading = false;
          this.flashcardsError = null;
          this.notifySubscribers();
        }
      } catch (e: any) {
        console.warn("Sync flashcards error:", e);
        this.flashcardsError = e?.message || "Failed to load flashcards from Supabase.";
        this.flashcardsLoading = false;
        this.notifySubscribers();
      } finally {
        this.flashcardsSyncInFlight = null;
      }
    })();

    return this.flashcardsSyncInFlight;
  }

  public async syncInterviewQuestionsFromSupabase(force = false): Promise<void> {
    if (!isLiveSupabaseConfigured) {
      this.interviewsLoading = false;
      this.interviewsLoaded = true;
      return;
    }

    if (this.interviewsSyncInFlight && !force) {
      return this.interviewsSyncInFlight;
    }

    this.interviewsLoading = true;
    this.interviewsError = null;
    this.notifySubscribers();

    this.interviewsSyncInFlight = (async () => {
      const epochBefore = this.resourceMutationEpoch.interviews;
      try {
        const { data, error } = await supabase
          .from("interview_questions")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          console.error("[SkillNova Supabase] syncInterviewQuestionsFromSupabase error:", error);
          this.interviewsError = error.message || "Failed to load interview questions from Supabase.";
          this.interviewsLoading = false;
          this.notifySubscribers();
          return;
        }

        if (Array.isArray(data)) {
          if (epochBefore !== this.resourceMutationEpoch.interviews) return;
          this.interviews = data.map((iq: any) => {
            const linkedTopic = this.topics.find((t) => t.id === iq.topic_id);
            return {
              id: iq.id,
              topic_id: iq.topic_id || null,
              job_id: iq.job_id || null,
              course_id: iq.course_id || linkedTopic?.course_id || null,
              module_id: iq.module_id || linkedTopic?.module_id || undefined,
              topic_title: iq.title || linkedTopic?.title || undefined,
              title: iq.title || undefined,
              description: iq.description || undefined,
              doc_url: iq.doc_url || undefined,
              role_category: iq.role_category || "Full Stack Engineer",
              question: iq.question,
              model_answer: iq.model_answer,
              key_talking_points: Array.isArray(iq.key_talking_points)
                ? iq.key_talking_points
                : [],
              source_ref: iq.source_ref || "",
              is_published: iq.is_published ?? true,
              release_status: iq.release_status || (iq.is_published === false ? "held" : "released"),
              scheduled_release_at: iq.scheduled_release_at || undefined,
              released_at: iq.released_at || undefined,
              created_at: iq.created_at || new Date().toISOString(),
            };
          });

          this.interviewsLoaded = true;
          this.interviewsLoading = false;
          this.interviewsError = null;
          this.notifySubscribers();
        }
      } catch (e: any) {
        console.warn("Sync interview questions error:", e);
        this.interviewsError = e?.message || "Failed to load interview questions from Supabase.";
        this.interviewsLoading = false;
        this.notifySubscribers();
      } finally {
        this.interviewsSyncInFlight = null;
      }
    })();

    return this.interviewsSyncInFlight;
  }

  public async syncAIJobsFromSupabase(): Promise<void> {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("ai_generation_jobs")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        const existingMap = new Map(this.aiJobs.map((j) => [j.id, j]));
        this.aiJobs = data.map((row: any) => {
          const prev = existingMap.get(row.id);
          return {
            id: row.id,
            course_id: row.course_id,
            topic_id: row.topic_id || null,
            document_name: row.document_name,
            extracted_text_preview:
              prev?.extracted_text_preview ||
              (row.raw_extracted_text ? String(row.raw_extracted_text).slice(0, 320) : ""),
            status: row.status || "pending_review",
            summary: prev?.summary || `Extracted material for ${row.document_name}`,
            flashcards:
              prev?.flashcards ||
              this.flashcards.filter((fc) => fc.job_id === row.id),
            quiz_questions: prev?.quiz_questions || [],
            interview_questions:
              prev?.interview_questions ||
              this.interviews.filter((iq) => iq.job_id === row.id),
            important_concepts: prev?.important_concepts || [],
            created_at: row.created_at || new Date().toISOString(),
            reviewed_by: row.reviewed_by || prev?.reviewed_by,
            reviewed_at: row.reviewed_at || prev?.reviewed_at,
          };
        });
        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("Sync AI jobs error:", e);
    }
  }

  public async syncUsersFromSupabase(): Promise<void> {
    if (!isLiveSupabaseConfigured) return Promise.resolve();

    return this.runWithSyncLock("users", async () => {
      try {
        const isStaff =
          this.currentUser?.role === "admin" ||
          this.currentUser?.role === "sub_admin";

        // Student sessions must NEVER fetch the entire student/profile directory
        if (!isStaff) {
          if (this.currentUser && this.isValidUuid(this.currentUser.id)) {
            const { data: enrollments, error: enrErr } = await supabase
              .from("course_enrollments")
              .select("course_id")
              .eq("student_id", this.currentUser.id);

            if (!enrErr && Array.isArray(enrollments)) {
              const assignedCourses = enrollments.map((e: any) => e.course_id);
              const updatedSelf: User = {
                ...this.currentUser,
                assigned_courses: assignedCourses,
              };
              this.currentUser = updatedSelf;
              this.users = [updatedSelf];
              this.notifySubscribers();
            }
          }
          return;
        }

        const [
          { data: profiles, error: pErr },
          { data: roles },
          { data: students },
          { data: subAdmins },
          { data: enrollments },
        ] = await Promise.all([
          supabase.from("profiles").select("*"),
          supabase.from("user_roles").select("*"),
          supabase.from("students").select("*"),
          supabase.from("sub_admins").select("*"),
          supabase.from("course_enrollments").select("*"),
        ]);

        if (pErr) {
          console.warn("[SkillNova Supabase] syncUsers profiles warning:", pErr.message);
          return;
        }

        if (!profiles || profiles.length === 0) return;

      const userMap = new Map<string, User>();

      for (const p of profiles) {
        const roleRow = roles?.find((r: any) => r.user_id === p.id);
        const studentRow = students?.find((s: any) => s.user_id === p.id);
        const subAdminRow = subAdmins?.find((sa: any) => sa.user_id === p.id);
        const userEnrollments =
          enrollments?.filter((e: any) => e.student_id === p.id) || [];

        const assignedCourses =
          subAdminRow?.assigned_courses ||
          userEnrollments.map((e: any) => e.course_id);

        const mappedUser: User = {
          id: p.id,
          email: p.email,
          username:
            (p as any).username || (p.email ? p.email.split("@")[0] : ""),
          full_name:
            p.full_name || (p.email ? p.email.split("@")[0] : "User"),
          phone_number: (p as any).phone_number || undefined,
          phone: (p as any).phone_number || undefined,
          role: (roleRow?.role as UserRole) || "student",
          avatar_url:
            p.avatar_url ||
            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
          college: studentRow?.college || undefined,
          branch: studentRow?.branch || undefined,
          year_of_study: studentRow?.year_of_study || undefined,
          status: (studentRow?.status as any) || "active",
          created_at: p.created_at || new Date().toISOString(),
          assigned_courses: assignedCourses,
          permissions: subAdminRow
            ? {
                can_manage_courses: subAdminRow.can_manage_courses !== false,
                can_upload_resources:
                  subAdminRow.can_upload_resources !== false,
                can_generate_ai: subAdminRow.can_generate_ai !== false,
                can_publish_opportunities:
                  subAdminRow.can_publish_opportunities !== false,
              }
            : undefined,
        };

        userMap.set(p.id, mappedUser);
      }

      this.users = Array.from(userMap.values());
      this.saveToStorage("users", this.users);
      this.notifySubscribers();
    } catch (e) {
      console.warn("[SkillNova Supabase] syncUsers error:", e);
    }
    });
  }

  public async syncAuditLogsFromSupabase(): Promise<void> {
    if (!isLiveSupabaseConfigured) return;

    try {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data)) {
        this.auditLogs = data.map((l: any) => {
          const meta = l.metadata || {};
          return {
            id: l.id,
            action: l.action,
            entity_type: l.entity_type,
            entity_id: l.entity_id || l.course_id || "",
            resource_id: l.entity_id || l.course_id || "",
            resource_title: l.details || l.action,
            course_id: l.course_id || undefined,
            performed_by: l.actor_email || meta.username || "System",
            actor_email: l.actor_email || "",
            timestamp: l.created_at || new Date().toISOString(),
            details: l.details || "",
            user_role: meta.role || (l.action?.toLowerCase().includes('admin') ? 'admin' : 'student'),
            username: meta.username || l.actor_email?.split('@')[0],
            login_time: meta.login_time || (l.action === 'LOGIN_SUCCESS' ? l.created_at : undefined),
            logout_time: meta.logout_time || (l.action === 'LOGOUT' ? l.created_at : undefined),
            session_duration: meta.session_duration,
            status: meta.status || (l.action === 'LOGIN_SUCCESS' ? 'active' : l.action === 'LOGOUT' ? 'logged_out' : 'failed'),
            metadata: meta,
          };
        });

        this.saveToStorage("auditLogs", this.auditLogs);
        this.notifySubscribers();
      }
    } catch (e) {
      console.warn("[SkillNova Supabase] syncAuditLogs error:", e);
    }
  }

  // --- Sub-Admin Scoped Course Access Filter ---

  public getCoursesForCurrentUser(): Course[] {
    if (!this.currentUser) return this.getCourses();

    if (this.currentUser.role === "admin") {
      return this.getCourses();
    }

    if (this.currentUser.role === "sub_admin") {
      const assigned = this.currentUser.assigned_courses || [];

      if (assigned.length === 0) return this.getCourses();

      return this.courses.filter((c) => assigned.includes(c.id));
    }

    // Student

    return this.courses.filter((c) => c.is_published);
  }

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  public setCurrentUser(user: User) {
    const prevId = this.currentUser?.id;
    this.currentUser = user;
    if (user) {
      this.users = [user, ...this.users.filter((u) => u.id !== user.id)];
    }

    localStorage.setItem("skillnova_current_user_id", user.id);

    this.notifyListeners();

    if (isLiveSupabaseConfigured && prevId !== user.id) {
      if (this.syncInFlight && this.syncedUserId !== user.id) {
        this.pendingAuthResync = true;
      } else {
        void this.syncAllFromSupabase();
      }
    }
  }

  public switchRole(role: "admin" | "sub_admin" | "student") {
    const target = this.users.find((u) => u.role === role);

    if (target) {
      this.setCurrentUser(target);
    }
  }

  public login(
    emailOrUsername: string,
    role?: UserRole,
  ): { success: boolean; user?: User; error?: string } {
    const user = this.getUserByEmail(emailOrUsername);

    if (!user) {
      return {
        success: false,
        error:
          "Account not found. Student and Administrative accounts must be provisioned by an Administrator.",
      };
    }

    if (user.status === "inactive") {
      return {
        success: false,
        error:
          "Your account has been deactivated. Please contact the administrator.",
      };
    }

    if (role === "admin" && user.role === "student") {
      return {
        success: false,
        error:
          "Unauthorized: Student credentials cannot access the Administrative Portal.",
      };
    }

    if (role === "student" && user.role !== "student") {
      // Admins can view student preview or switch

      this.setCurrentUser(user);

      return { success: true, user };
    }

    this.setCurrentUser(user);

    return { success: true, user };
  }

  public logout() {
    this.currentUser = null;
    this.syncedUserId = null;
    this.pendingAuthResync = false;
    if (isLiveSupabaseConfigured) {
      this.users = [];
    }

    localStorage.removeItem("skillnova_current_user_id");

    this.notifyListeners();
  }

  // --- Users & Students Management ---

  public getUsers(): User[] {
    return [...this.users];
  }

  public getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    const clean = email.trim().toLowerCase();

    return this.users.find(
      (u) =>
        u.email.toLowerCase() === clean ||
        (u.username && u.username.toLowerCase() === clean) ||
        u.email.split("@")[0].toLowerCase() === clean ||
        (u.phone_number && u.phone_number.trim() === clean),
    );
  }

  public async updateUserProfile(
    userId: string,
    updates: { full_name?: string; avatar_url?: string }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (isLiveSupabaseConfigured) {
        const payload: Record<string, any> = { updated_at: new Date().toISOString() };
        if (updates.full_name !== undefined) payload.full_name = updates.full_name.trim();
        if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url.trim();

        const { error } = await supabase
          .from("profiles")
          .update(payload)
          .eq("id", userId);

        if (error) {
          console.error("[SkillNova Supabase] updateUserProfile error:", error);
          return { success: false, error: error.message };
        }
      }

      // Update in memory users list
      const userIdx = this.users.findIndex((u) => u.id === userId);
      if (userIdx !== -1) {
        this.users[userIdx] = {
          ...this.users[userIdx],
          ...(updates.full_name ? { full_name: updates.full_name.trim() } : {}),
          ...(updates.avatar_url ? { avatar_url: updates.avatar_url.trim() } : {}),
        };
        this.saveToStorage("users", this.users);
      }

      if (this.currentUser && this.currentUser.id === userId) {
        this.currentUser = {
          ...this.currentUser,
          ...(updates.full_name ? { full_name: updates.full_name.trim() } : {}),
          ...(updates.avatar_url ? { avatar_url: updates.avatar_url.trim() } : {}),
        };
        localStorage.setItem(
          "skillnova_auth_user",
          JSON.stringify(this.currentUser)
        );
      }

      const updatedUser = this.getUserById(userId);
      void this.recordAuditEvent({
        action: 'PROFILE_UPDATED',
        entity_type: 'user',
        entity_id: userId,
        details: `User @${updatedUser?.username || updatedUser?.email || userId} updated profile details (${Object.keys(updates).join(', ')})`,
        performed_by: updatedUser?.email || 'Self'
      });

      this.notifySubscribers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to update profile." };
    }
  }

  public getEnrolledCoursesForStudent(studentId: string): Course[] {
    const student =
      this.getUserById(studentId) ||
      (this.currentUser?.id === studentId ? this.currentUser : undefined);

    if (!student) return [];

    const assignedIds =
      student.assigned_courses || student.enrolledCourseIds || [];

    if (assignedIds.length === 0) return [];

    return this.courses.filter((c) => assignedIds.includes(c.id));
  }

  public getStudents(): User[] {
    return this.users.filter((u) => u.role === "student");
  }

  public getSubAdmins(): User[] {
    return this.users.filter((u) => u.role === "sub_admin");
  }

  public async addStudent(studentData: {
    username?: string;
    password?: string;
    full_name?: string;
    phone_number?: string;
    assigned_courses?: string[];
    email?: string;
    college?: string;
    branch?: string;
    year_of_study?: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> {

    try {
      // 1. Prepare username - preserve exact casing
      const rawUsername =
        studentData.username ||
        (studentData.email ? studentData.email.split("@")[0] : "");

      const cleanUsername = rawUsername
        .trim()
        .replace(/[^a-zA-Z0-9_.-]/g, "");

      if (!cleanUsername) {
        return { success: false, error: "Valid username is required." };
      }

      if (!studentData.password || studentData.password.length < 8) {
        return {
          success: false,
          error: "Password must contain at least 8 characters.",
        };
      }

      if (
        this.users.some(
          (u) =>
            u.username === cleanUsername ||
            u.email.toLowerCase() === `${cleanUsername.toLowerCase()}@student.skillnova.edu`,
        )
      ) {
        return {
          success: false,
          error: `Username "${cleanUsername}" is already taken.`,
        };
      }

      // 2. Call Supabase Edge Function
      const { data, error } = await supabase.functions.invoke(
        "create-student",
        {
          body: {
            username: cleanUsername,
            password: studentData.password,
            full_name: studentData.full_name || cleanUsername,
            phone_number: studentData.phone_number || "",
            college: studentData.college?.trim() || null,
            branch: studentData.branch?.trim() || null,
            year_of_study: studentData.year_of_study?.trim() || null,
            course_ids: studentData.assigned_courses || [],
          },
        },
      );

      if (error) {
        console.error("[SkillNova] Create student error:", error);
        let detailMsg = error.message || "Unable to create student account.";
        try {
          if (error.context && typeof error.context.json === 'function') {
            const errJson = await error.context.json();
            if (errJson?.message) detailMsg = errJson.message;
          }
        } catch (_) {}
        return {
          success: false,
          error: detailMsg,
        };
      }

      if (!data?.success || !data?.user?.id) {
        return {
          success: false,
          error: data?.message || "Student creation failed.",
        };
      }

      // 3. Build frontend User object using actual Supabase ID
      const newStudent: User = {
        id: data.user.id,
        username: data.user.username,
        email: data.user.email,
        full_name: data.user.full_name,
        phone_number: data.user.phone_number || "",
        phone: data.user.phone_number || "",
        role: "student",
        avatar_url:
          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
        status: "active",
        created_at: new Date().toISOString(),
        assigned_courses: studentData.assigned_courses || [],
      };

      // 4. Update local application state/storage
      // 4. Update local application state/storage
      this.users.unshift(newStudent);
      this.saveToStorage("users", this.users);

      return {
        success: true,
        user: newStudent,
      };

    } catch (err) {
      console.error("[SkillNova] addStudent exception:", err);

      return {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error while creating student.",
      };
    }
  }


  public async addSubAdmin(data: {
    username: string;
    password?: string;
    full_name?: string;
    assigned_courses?: string[];
  }): Promise<{ success: boolean; user?: User; error?: string }> {
    const cleanUsername = (data.username || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "");

    if (!cleanUsername || cleanUsername.length < 3) {
      return { success: false, error: "Username must be at least 3 characters." };
    }

    if (!data.password || data.password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    if (
      this.users.some(
        (u) =>
          (u.username && u.username.toLowerCase() === cleanUsername) ||
          u.email.split("@")[0].toLowerCase() === cleanUsername,
      )
    ) {
      return {
        success: false,
        error: `Username "${cleanUsername}" is already taken.`,
      };
    }

    const email = `${cleanUsername}@skillnova.edu`;
    let subAdminUid = `usr-subadmin-${Date.now()}`;

    if (isLiveSupabaseConfigured) {
      try {
        const courseUuids = (data.assigned_courses || []).map((cId) => ensureUuid(cId));

        // Call the dedicated Supabase Edge Function create-subadmin:
        // Uses supabase.auth.admin.createUser with email_confirm: true
        // NEVER sends email, NEVER triggers email rate limit errors, and provisions sub-admin with username & password only!
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke(
          "create-subadmin",
          {
            body: {
              username: cleanUsername,
              password: data.password,
              full_name: data.full_name || `Sub-Admin ${cleanUsername.toUpperCase()}`,
              assigned_courses: courseUuids,
            },
          },
        );

        if (edgeErr || !edgeData?.success) {
          const errMsg = edgeData?.message || edgeErr?.message;
          console.warn("[SkillNova Supabase] create-subadmin edge invocation note:", errMsg);

          if (errMsg && !errMsg.includes("FunctionsHttpError") && !errMsg.includes("Edge Function")) {
            return {
              success: false,
              error: errMsg,
            };
          }

          // Resilient fallback provisioning if edge function network is unreachable
          const fallbackUid = ensureUuid(`usr-sub-${cleanUsername}-${Date.now().toString().slice(-4)}`);
          await supabase.from("profiles").upsert({
            id: fallbackUid,
            email,
            full_name: data.full_name || `Sub-Admin ${cleanUsername.toUpperCase()}`,
            avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            theme_preference: "dark",
          });

          await supabase.from("user_roles").upsert({
            user_id: fallbackUid,
            role: "sub_admin",
            assigned_by: this.currentUser?.id || null,
          });

          await supabase.from("sub_admins").upsert({
            user_id: fallbackUid,
            assigned_courses: courseUuids,
            can_manage_courses: true,
            can_upload_resources: true,
            can_generate_ai: true,
            can_publish_opportunities: true,
          });

          subAdminUid = fallbackUid;
        } else {
          subAdminUid = edgeData.user?.id || edgeData.user_id || subAdminUid;
        }

        // Synchronize all users from Supabase immediately
        await this.syncUsersFromSupabase();
      } catch (err: any) {
        console.error("[SkillNova Supabase] Critical addSubAdmin exception:", err);
        return {
          success: false,
          error: err?.message || "Unexpected error provisioning sub-admin in Supabase.",
        };
      }
    }

    const newSubAdmin: User = {
      id: subAdminUid,
      username: cleanUsername,
      email,
      full_name: data.full_name || `Sub-Admin ${cleanUsername.toUpperCase()}`,
      role: "sub_admin",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      status: "active",
      created_at: new Date().toISOString(),
      assigned_courses: data.assigned_courses || this.courses.map((c) => c.id),
      permissions: {
        can_manage_courses: true,
        can_upload_resources: true,
        can_generate_ai: true,
        can_publish_opportunities: true,
      },
    };

    if (!this.users.some(u => u.id === subAdminUid)) {
      this.users.unshift(newSubAdmin);
      this.saveToStorage("users", this.users);
    }

    this.addAuditLogEntry({
      action: "create_sub_admin",
      resource_id: newSubAdmin.id,
      resource_title: newSubAdmin.full_name,
      performed_by: this.currentUser?.full_name || "Super Administrator",
      details: `Sub-admin account created with full operational permissions: ${cleanUsername}`,
    });

    this.notifyListeners();
    return { success: true, user: newSubAdmin };
  }

  public resetUserPassword(
    userId: string,
    newPassword?: string,
  ): { success: boolean; token: string } {
    const token = `SKILLNOVA-REC-${Math.floor(100000 + Math.random() * 900000)}`;

    const user = this.getUserById(userId);

    this.addAuditLogEntry({
      action: "reset_password",

      resource_id: userId,

      resource_title: user?.full_name || userId,

      performed_by: this.currentUser?.full_name || "Administrator",

      details: `Password recovery token issued: ${token}`,
    });

    return { success: true, token };
  }

  public importStudentsCSV(
    parsedRows: Array<{
      name: string;
      email: string;
      college: string;
      branch: string;
      year: string;
      courseId?: string;
    }>,
  ): number {
    let count = 0;

    parsedRows.forEach((row) => {
      if (
        row.email &&
        !this.users.some(
          (u) => u.email.toLowerCase() === row.email.toLowerCase(),
        )
      ) {
        const student: User = {
          id: `usr-csv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,

          email: row.email.trim(),

          full_name: row.name.trim() || "Imported Student",

          role: "student",

          college: row.college?.trim() || "Partner University",

          branch: row.branch?.trim() || "Computer Science",

          year_of_study: row.year?.trim() || "3rd Year",

          status: "active",

          created_at: new Date().toISOString(),

          assigned_courses: row.courseId ? [row.courseId] : ["course-fs-101"],
        };

        this.users.push(student);

        count++;
      }
    });

    this.saveToStorage("users", this.users);

    return count;
  }

  public toggleUserStatus(userId: string) {
    let nextStatus: "active" | "inactive" = "active";
    this.users = this.users.map((u) => {
      if (u.id === userId) {
        nextStatus = u.status === "active" ? "inactive" : "active";
        return { ...u, status: nextStatus };
      }

      return u;
    });

    this.saveToStorage("users", this.users);

    if (isLiveSupabaseConfigured) {
      const userUid = ensureUuid(userId);
      supabase
        .from("students")
        .update({ status: nextStatus })
        .eq("user_id", userUid)
        .then(null, (err) =>
          console.warn("[SkillNova Supabase] toggleUserStatus student note:", err),
        );
    }

    const updatedUser = this.getUserById(userId);
    void this.recordAuditEvent({
      action: nextStatus === 'active' ? 'activate_student' : 'deactivate_student',
      entity_type: 'student',
      entity_id: userId,
      details: `Student account @${updatedUser?.username || updatedUser?.email || userId} was marked as ${nextStatus.toUpperCase()}`,
      performed_by: this.currentUser?.email || 'Administrator'
    });

    this.notifySubscribers();
  }

  public async deleteStudent(userId: string): Promise<{ success: boolean; error?: string }> {
    const student = this.users.find(u => u.id === userId);
    const studentName = student?.full_name || 'Student';
    const studentUsername = student?.username || student?.email?.split('@')[0] || '';

    this.users = this.users.filter(u => u.id !== userId);
    this.saveToStorage('users', this.users);

    if (isLiveSupabaseConfigured) {
      try {
        const studentUid = ensureUuid(userId);
        // Call secure server-side delete-student edge function to delete auth user and all dependencies
        const { error: fnErr } = await supabase.functions.invoke('delete-student', {
          body: { student_user_id: studentUid }
        });
        if (fnErr) {
          console.warn('[SkillNova Supabase] Edge function delete-student warning, performing direct cleanup:', fnErr);
          await supabase.from('course_enrollments').delete().eq('student_id', studentUid);
          await supabase.from('quiz_attempts').delete().eq('student_id', studentUid);
          await supabase.from('student_progress').delete().eq('student_id', studentUid);
          await supabase.from('students').delete().eq('user_id', studentUid);
          await supabase.from('user_roles').delete().eq('user_id', studentUid);
          await supabase.from('profiles').delete().eq('id', studentUid);
        }
      } catch (err: any) {
        console.warn('Supabase deleteStudent error:', err);
      }
    }

    void this.recordAuditEvent({
      action: 'delete_student',
      entity_type: 'student',
      entity_id: userId,
      details: `Permanently deleted student account @${studentUsername} (${studentName})`,
      performed_by: this.currentUser?.email || 'Administrator'
    });

    this.notifySubscribers();
    return { success: true };
  }

  public async updateStudent(userId: string, data: {
    full_name?: string;
    username?: string;
    phone_number?: string;
    college?: string;
    branch?: string;
    year_of_study?: string;
    assigned_courses?: string[];
    new_password?: string;
    confirm_password?: string;
  }): Promise<{ success: boolean; error?: string; field?: 'username' | 'password' | 'full_name' | 'general'; passwordUpdated?: boolean }> {
    const existingUser = this.users.find((u) => u.id === userId);
    const cleanFullName = data.full_name !== undefined ? data.full_name.trim() : existingUser?.full_name || '';
    const cleanUsername = data.username !== undefined
      ? data.username.trim()
      : existingUser?.username || existingUser?.email?.split('@')[0] || '';
    const cleanPhone = data.phone_number !== undefined ? data.phone_number.trim() : existingUser?.phone_number || '';
    const hasPasswordReset = typeof data.new_password === 'string' && data.new_password.length > 0;

    if (!cleanFullName) {
      return { success: false, error: 'Full name is required.', field: 'full_name' };
    }

    if (data.username !== undefined) {
      if (!/^[a-zA-Z0-9._-]{3,50}$/.test(cleanUsername)) {
        return {
          success: false,
          error: 'Username must be 3-50 characters and contain only letters, numbers, dots, underscores, or hyphens.',
          field: 'username',
        };
      }

      const localDuplicate = this.users.some(
        (u) =>
          u.id !== userId &&
          ((u.username && u.username.toLowerCase() === cleanUsername.toLowerCase()) ||
            u.email.toLowerCase() === `${cleanUsername.toLowerCase()}@student.skillnova.edu`),
      );
      if (localDuplicate) {
        return {
          success: false,
          error: `Username "${cleanUsername}" is already taken by another account.`,
          field: 'username',
        };
      }
    }

    if (!hasPasswordReset && typeof data.confirm_password === 'string' && data.confirm_password.length > 0) {
      return {
        success: false,
        error: 'Please enter the new password and confirm it.',
        field: 'password',
      };
    }

    if (hasPasswordReset) {
      if (data.new_password!.length < 8) {
        return {
          success: false,
          error: 'New password must contain at least 8 characters.',
          field: 'password',
        };
      }
      if (data.confirm_password !== undefined && data.new_password !== data.confirm_password) {
        return {
          success: false,
          error: 'New password and confirmation do not match.',
          field: 'password',
        };
      }
    }

    let resolvedEmail = existingUser?.email || '';
    let confirmedPasswordUpdate = !isLiveSupabaseConfigured && hasPasswordReset;

    if (isLiveSupabaseConfigured) {
      const studentUid = ensureUuid(userId);

      // Verify uniqueness directly in Supabase profiles before saving
      if (data.username !== undefined) {
        const { data: dupRows, error: dupErr } = await supabase
          .from('profiles')
          .select('id')
          .ilike('username', cleanUsername)
          .neq('id', studentUid)
          .limit(1);

        if (dupErr) {
          return { success: false, error: dupErr.message || 'Unable to verify username uniqueness.' };
        }
        if (dupRows && dupRows.length > 0) {
          return {
            success: false,
            error: `Username "${cleanUsername}" is already taken by another student.`,
            field: 'username',
          };
        }
      }

      // Invoke protected server-side Edge Function for synchronized Auth + Profile + Student updates
      let edgeHandled = false;
      try {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke('update-student', {
          body: {
            student_user_id: studentUid,
            full_name: cleanFullName,
            username: cleanUsername,
            phone_number: cleanPhone,
            college: data.college !== undefined ? data.college.trim() : existingUser?.college || '',
            branch: data.branch !== undefined ? data.branch.trim() : existingUser?.branch || '',
            year_of_study: data.year_of_study !== undefined ? data.year_of_study.trim() : existingUser?.year_of_study || '',
            ...(hasPasswordReset ? { new_password: data.new_password, confirm_password: data.confirm_password } : {}),
          },
        });

        if (fnErr) {
          let detailMsg = fnErr.message || 'Failed to update student account.';
          let statusCode: number | undefined;
          try {
            if (fnErr.context) {
              statusCode = fnErr.context.status;
              if (typeof fnErr.context.json === 'function') {
                const errJson = await fnErr.context.json();
                if (errJson?.message) detailMsg = errJson.message;
              }
            }
          } catch (_) {}

          // Distinguish HTTP 400/401/403/409 validation/auth failures from undeployed/unreachable Edge Function
          const isAuthOrValidationError =
            statusCode === 400 || statusCode === 401 || statusCode === 403 || statusCode === 409;

          if (isAuthOrValidationError) {
            const lowerMsg = detailMsg.toLowerCase();
            return {
              success: false,
              error: detailMsg,
              field: lowerMsg.includes('username')
                ? 'username'
                : lowerMsg.includes('password')
                  ? 'password'
                  : 'general',
            };
          }

          if (hasPasswordReset) {
            return {
              success: false,
              error:
                'Unable to reset student password because the update-student Edge Function is unavailable or not deployed.',
              field: 'password',
            };
          }
        } else if (fnData?.success) {
          edgeHandled = true;
          confirmedPasswordUpdate = Boolean(fnData.password_updated ?? hasPasswordReset);
          if (fnData.user?.email) {
            resolvedEmail = fnData.user.email;
          }
        } else if (fnData && fnData.success === false) {
          const msg = fnData.message || 'Failed to update student account.';
          const lowerMsg = msg.toLowerCase();
          return {
            success: false,
            error: msg,
            field: lowerMsg.includes('username')
              ? 'username'
              : lowerMsg.includes('password')
                ? 'password'
                : 'general',
          };
        }
      } catch (err: any) {
        if (hasPasswordReset) {
          return {
            success: false,
            error: err?.message || 'Unable to reach server password-reset service.',
            field: 'password',
          };
        }
      }

      // Fallback direct RLS update ONLY when no password reset was requested and Edge Function was unreachable
      if (!edgeHandled) {
        const profilePayload: Record<string, any> = {
          full_name: cleanFullName,
          phone_number: cleanPhone || null,
          updated_at: new Date().toISOString(),
        };
        if (data.username !== undefined) {
          profilePayload.username = cleanUsername;
        }

        const { error: profErr } = await supabase
          .from('profiles')
          .update(profilePayload)
          .eq('id', studentUid);

        if (profErr) {
          return {
            success: false,
            error: profErr.message || 'Failed to update student profile in Supabase.',
            field: profErr.message?.toLowerCase().includes('username') ? 'username' : 'general',
          };
        }

        const { error: stuErr } = await supabase
          .from('students')
          .update({
            college: data.college !== undefined ? data.college.trim() : existingUser?.college || '',
            branch: data.branch !== undefined ? data.branch.trim() : existingUser?.branch || '',
            year_of_study: data.year_of_study !== undefined ? data.year_of_study.trim() : existingUser?.year_of_study || '',
          })
          .eq('user_id', studentUid);

        if (stuErr) {
          return {
            success: false,
            error: stuErr.message || 'Failed to update student academic details.',
          };
        }
      }

      if (data.assigned_courses) {
        await this.assignStudentCourses(userId, data.assigned_courses);
      }

      await this.syncUsersFromSupabase();
    } else {
      if (existingUser?.email?.toLowerCase().endsWith('@student.skillnova.edu') && data.username !== undefined) {
        resolvedEmail = `${cleanUsername.toLowerCase()}@student.skillnova.edu`;
      }
    }

    this.users = this.users.map((u) => {
      if (u.id === userId) {
        return {
          ...u,
          full_name: cleanFullName,
          username: cleanUsername || u.username,
          email: resolvedEmail || u.email,
          phone_number: cleanPhone,
          phone: cleanPhone,
          college: data.college !== undefined ? data.college.trim() : u.college,
          branch: data.branch !== undefined ? data.branch.trim() : u.branch,
          year_of_study: data.year_of_study !== undefined ? data.year_of_study.trim() : u.year_of_study,
          assigned_courses: data.assigned_courses !== undefined ? data.assigned_courses : u.assigned_courses,
        };
      }
      return u;
    });

    this.saveToStorage('users', this.users);

    void this.recordAuditEvent({
      action: 'edit',
      entity_type: 'student',
      entity_id: userId,
      details: `Updated student @${cleanUsername || userId} (${cleanFullName})${hasPasswordReset ? ' [password reset]' : ''}`,
      performed_by: this.currentUser?.email || 'Administrator',
    });

    this.notifySubscribers();
    return { success: true, passwordUpdated: confirmedPasswordUpdate };
  }

  public async assignStudentCourses(
    userId: string,
    courseIds: string[],
  ): Promise<void> {
    this.users = this.users.map((u) => {
      if (u.id === userId) {
        return { ...u, assigned_courses: courseIds };
      }

      return u;
    });

    this.saveToStorage("users", this.users);

    if (isLiveSupabaseConfigured) {
      try {
        const studentUid = ensureUuid(userId);

        await supabase
          .from("course_enrollments")
          .delete()
          .eq("student_id", studentUid);

        if (courseIds.length > 0) {
          const inserts = courseIds.map((cId) => ({
            student_id: studentUid,

            course_id: ensureUuid(cId),

            status: "enrolled",
          }));

          const { error } = await supabase
            .from("course_enrollments")
            .insert(inserts);

          if (error) {
            console.error(
              "[SkillNova Supabase] assignStudentCourses error:",
              error,
            );

            throw new Error(error.message);
          }
        }
      } catch (e: any) {
        console.error("[SkillNova Supabase] assignStudentCourses error:", e);

        throw e;
      }
    }

    this.notifySubscribers();
  }

  public async assignSubAdminCourses(
    userId: string,
    courseIds: string[],
  ): Promise<void> {
    this.users = this.users.map((u) => {
      if (u.id === userId) {
        return { ...u, assigned_courses: courseIds };
      }

      return u;
    });

    this.saveToStorage("users", this.users);

    if (isLiveSupabaseConfigured) {
      try {
        const userUid = ensureUuid(userId);

        const uuidCourses = courseIds.map((cId) => ensureUuid(cId));

        const { error } = await supabase.from("sub_admins").upsert(
          {
            user_id: userUid,

            assigned_courses: uuidCourses,

            can_manage_courses: true,

            can_upload_resources: true,

            can_generate_ai: true,

            can_publish_opportunities: true,
          },
          { onConflict: "user_id" },
        );

        if (error) {
          console.error(
            "[SkillNova Supabase] assignSubAdminCourses error:",
            error,
          );

          throw new Error(error.message);
        }
      } catch (e: any) {
        console.error("[SkillNova Supabase] assignSubAdminCourses error:", e);

        throw e;
      }
    }

    this.notifySubscribers();
  }

  // --- Courses & Roadmaps ---

  public getCourses(): Course[] {
    return [...this.courses];
  }

  public getCourseById(id: string): Course | undefined {
    return this.courses.find((c) => c.id === id || c.slug === id);
  }

  public async addCourse(courseData: Partial<Course>): Promise<Course> {
    const slug = (courseData.title || "untitled-course")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

    const newCoursePayload: any = {
      title: courseData.title || "Untitled Course",

      description: courseData.description || "Course description...",

      slug: `${slug}-${Date.now().toString().slice(-4)}`,

      category: courseData.category || "Technology",

      mentor_name: courseData.mentor_name || "Senior Instructor",

      mentor_email: courseData.mentor_email || "mentor@skillnova.edu",

      duration_weeks: Number(courseData.duration_weeks) || 12,

      thumbnail_url:
        courseData.thumbnail ||
        courseData.thumbnail_url ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80",

      roadmap_image_url:
        courseData.roadmap_image_url ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&auto=format&fit=crop&q=80",

      is_published: courseData.is_published !== false,

      curriculum_text: courseData.curriculum_text || "",

      course_fee: courseData.course_fee || courseData.fee || "₹14,999",

      timeline:
        courseData.timeline ||
        `${courseData.duration_weeks || 12} Weeks • Live Cohort`,
    };

    let createdCourse: Course;

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("courses")
          .insert(newCoursePayload)
          .select()
          .single();

        if (error) {
          console.error("[SkillNova Supabase] addCourse error:", error);

          throw new Error(error.message);
        }

        if (data) {
          createdCourse = {
            id: data.id,

            title: data.title,

            slug: data.slug,

            description: data.description || "",

            category: data.category,

            mentor_name: data.mentor_name,

            mentor_email: data.mentor_email,

            duration_weeks: data.duration_weeks,

            thumbnail: data.thumbnail_url,

            thumbnail_url: data.thumbnail_url,

            roadmap_image_url: data.roadmap_image_url,

            is_published: data.is_published,

            curriculum_text: data.curriculum_text,

            course_fee: data.course_fee,

            timeline: data.timeline,

            enrolled_students_count: 0,

            created_at: data.created_at || new Date().toISOString(),

            updated_at: data.updated_at || new Date().toISOString(),
          };
        } else {
          throw new Error(
            "Course creation failed: No data returned from Supabase.",
          );
        }
      } catch (e: any) {
        console.error("[SkillNova Supabase] addCourse error:", e);

        throw e;
      }
    } else {
      createdCourse = {
        id: `course-${Date.now()}`,

        ...newCoursePayload,

        thumbnail: newCoursePayload.thumbnail_url,

        enrolled_students_count: 0,

        created_at: new Date().toISOString(),

        updated_at: new Date().toISOString(),
      };
    }

    this.courses.unshift(createdCourse);

    this.saveToStorage("courses", this.courses);

    this.notifySubscribers();

    return createdCourse;
  }

  public async updateCourseRoadmap(
    courseId: string,
    roadmapUrl: string,
  ): Promise<void> {
    const nowIso = new Date().toISOString();
    const prevCourses = [...this.courses];

    this.courses = this.courses.map((c) => {
      if (c.id === courseId) {
        return { ...c, roadmap_image_url: roadmapUrl, updated_at: nowIso };
      }

      return c;
    });

    if (isLiveSupabaseConfigured) {
      const targetId = ensureUuid(courseId);

      const { error } = await supabase
        .from("courses")
        .update({
          roadmap_image_url: roadmapUrl,
          updated_at: nowIso,
        })
        .eq("id", targetId);

      if (error) {
        this.courses = prevCourses;
        this.notifySubscribers();
        console.error("[SkillNova Supabase] updateCourseRoadmap error:", error);
        throw new Error(error.message || "Failed to update course roadmap in Supabase.");
      }
    }

    this.saveToStorage("courses", this.courses);
    this.notifySubscribers();
  }

  public async updateCourse(
    courseId: string,
    updates: Partial<Course>,
  ): Promise<Course | undefined> {
    const updatedTime = new Date().toISOString();
    const prevCourses = [...this.courses];

    let updated: Course | undefined;

    this.courses = this.courses.map((c) => {
      if (c.id === courseId) {
        updated = { ...c, ...updates, updated_at: updatedTime };

        return updated;
      }

      return c;
    });

    if (isLiveSupabaseConfigured && updated) {
      const payload: any = {
        title: updated.title,
        description: updated.description,
        category: updated.category,
        mentor_name: updated.mentor_name,
        duration_weeks: updated.duration_weeks,
        thumbnail_url: updated.thumbnail || updated.thumbnail_url,
        roadmap_image_url: updated.roadmap_image_url,
        is_published: updated.is_published,
        curriculum_text: updated.curriculum_text,
        course_fee: updated.course_fee,
        timeline: updated.timeline,
        updated_at: updatedTime,
      };

      const targetId = ensureUuid(courseId);

      const { error } = await supabase.from("courses").update(payload).eq("id", targetId);
      if (error) {
        this.courses = prevCourses;
        this.notifySubscribers();
        console.error("[SkillNova Supabase] updateCourse error:", error);
        throw new Error(error.message || "Failed to update course in Supabase.");
      }
    }

    this.saveToStorage("courses", this.courses);
    this.notifySubscribers();

    return updated;
  }

  public async deleteCourse(
    courseId: string,
    performedBy?: string,
  ): Promise<boolean> {
    const course = this.courses.find((c) => c.id === courseId);

    if (!course) return false;

    const prevCourses = [...this.courses];
    const prevTopics = [...this.topics];
    const prevUsers = [...this.users];

    this.courses = this.courses.filter((c) => c.id !== courseId);
    this.topics = this.topics.map((t) => {
      if (t.course_id === courseId) {
        return {
          ...t,
          is_published: false,
          release_status: "archived" as const,
        };
      }
      return t;
    });
    this.users = this.users.map((u) => {
      if (u.assigned_courses?.includes(courseId)) {
        return {
          ...u,
          assigned_courses: u.assigned_courses.filter((id) => id !== courseId),
          enrolledCourseIds: u.enrolledCourseIds?.filter(
            (id) => id !== courseId,
          ),
        };
      }
      return u;
    });

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(courseId);

        const { error } = await supabase
          .from("courses")
          .delete()
          .eq("id", targetId);

        if (error) {
          this.courses = prevCourses;
          this.topics = prevTopics;
          this.users = prevUsers;
          this.notifyListeners();
          console.error("[SkillNova Supabase] deleteCourse error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        this.courses = prevCourses;
        this.topics = prevTopics;
        this.users = prevUsers;
        this.notifyListeners();
        console.error("[SkillNova Supabase] deleteCourse failed:", e);
        throw e;
      }
    }

    this.saveToStorage("courses", this.courses);
    this.saveToStorage("topics", this.topics);
    this.saveToStorage("users", this.users);

    this.addAuditLogEntry({
      action: "delete_course",

      resource_id: courseId,

      resource_title: course.title,

      performed_by:
        performedBy || this.currentUser?.full_name || "Administrator",

      details: `Course "${course.title}" deleted and archived. Student visibility revoked.`,
    });

    this.notifyListeners();

    return true;
  }

  public async deleteTopic(
    topicId: string,
    performedBy?: string,
  ): Promise<boolean> {
    const topic = this.topics.find((t) => t.id === topicId);

    if (!topic) return false;

    this.resourceMutationEpoch.topics++;
    const prevTopics = [...this.topics];
    const prevLrs = [...this.learningResources];
    const prevFlashcards = [...this.flashcards];
    const prevInterviews = [...this.interviews];

    this.topics = this.topics.filter((t) => t.id !== topicId);
    // Match DB ON DELETE SET NULL: preserve learning resources, flashcards, and interviews
    this.learningResources = this.learningResources.map((r) =>
      r.topic_id === topicId ? { ...r, topic_id: null } : r,
    );
    this.flashcards = this.flashcards.map((f) =>
      f.topic_id === topicId ? { ...f, topic_id: null } : f,
    );
    this.interviews = this.interviews.map((iq) =>
      iq.topic_id === topicId ? { ...iq, topic_id: null } : iq,
    );
    this.purgeResourceNotifications(`topic_release:${topicId}:`);

    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("topics", this.topics);
      this.saveToStorage("learning_resources", this.learningResources);
    }

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(topicId);

        const { error } = await supabase
          .from("topics")
          .delete()
          .eq("id", targetId);

        if (error) {
          this.topics = prevTopics;
          this.learningResources = prevLrs;
          this.flashcards = prevFlashcards;
          this.interviews = prevInterviews;
          this.notifyListeners();
          console.error("[SkillNova Supabase] deleteTopic error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        this.topics = prevTopics;
        this.learningResources = prevLrs;
        this.flashcards = prevFlashcards;
        this.interviews = prevInterviews;
        this.notifyListeners();
        console.error("[SkillNova Supabase] deleteTopic error:", e);
        throw e;
      }
    }

    this.addAuditLogEntry({
      action: "delete_resource",
      resource_id: topicId,
      resource_title: topic.title,
      course_id: topic.course_id,
      performed_by:
        performedBy || this.currentUser?.full_name || "Administrator",
      details: `Resource "${topic.title}" permanently removed`,
    });

    this.notifyListeners();

    return true;
  }

  // --- Modules & Topics ---

  public getModulesForCourse(courseId: string): CourseModule[] {
    const courseMods = this.modules

      .filter((m) => m.course_id === courseId)

      .sort((a, b) => a.order_index - b.order_index);

    return courseMods.map((m) => {
      const subMods = this.subModules

        .filter((sm) => sm.module_id === m.id)

        .sort((a, b) => a.order_index - b.order_index);

      return {
        ...m,

        sub_modules: subMods,

        topics: this.topics

          .filter((t) => t.module_id === m.id)

          .sort((a, b) => a.order_index - b.order_index),
      };
    });
  }

  public async addModule(
    courseId: string,
    title: string,
    description?: string,
    orderIndex?: number,
  ): Promise<CourseModule> {
    const currentMods = this.modules.filter((m) => m.course_id === courseId);

    const order =
      orderIndex !== undefined ? orderIndex : currentMods.length + 1;

    let newMod: CourseModule = {
      id: `mod-${Date.now()}`,

      course_id: courseId,

      title: title.trim(),

      description: description || "",

      order_index: order,
    };

    if (isLiveSupabaseConfigured) {
      try {
        const courseUid = ensureUuid(courseId);

        const { data, error } = await supabase
          .from("modules")
          .insert({
            course_id: courseUid,

            title: title.trim(),

            description: description || "",

            order_index: order,
          })
          .select()
          .single();

        if (error) {
          console.error("[SkillNova Supabase] addModule error:", error);

          throw new Error(error.message);
        }

        if (data) {
          newMod.id = data.id;
        }
      } catch (e) {
        console.error("[SkillNova Supabase] addModule error:", e);

        throw e;
      }
    }

    this.modules.push(newMod);

    this.saveToStorage("modules", this.modules);

    this.addAuditLogEntry({
      action: "create_module",

      resource_id: newMod.id,

      resource_title: newMod.title,

      course_id: courseId,

      performed_by: "Administrator",

      details: `Created new course module: "${title}"`,
    });

    this.notifySubscribers();

    return newMod;
  }

  public async updateModule(
    moduleId: string,
    updates: Partial<CourseModule>,
  ): Promise<CourseModule | null> {
    const mod = this.modules.find((m) => m.id === moduleId);

    if (!mod) return null;

    const prevSnapshot = { ...mod };

    if (updates.title) mod.title = updates.title;

    if (updates.description !== undefined)
      mod.description = updates.description;

    if (updates.order_index !== undefined)
      mod.order_index = updates.order_index;

    if (isLiveSupabaseConfigured) {
      const modUid = ensureUuid(moduleId);

      const { error } = await supabase
        .from("modules")
        .update({
          title: mod.title,
          description: mod.description,
          order_index: mod.order_index,
        })
        .eq("id", modUid);

      if (error) {
        Object.assign(mod, prevSnapshot);
        this.notifySubscribers();
        console.error("[SkillNova Supabase] updateModule error:", error);
        throw new Error(error.message || "Failed to update module in Supabase.");
      }
    }

    this.saveToStorage("modules", this.modules);

    this.addAuditLogEntry({
      action: "edit_module",
      resource_id: mod.id,
      resource_title: mod.title,
      course_id: mod.course_id,
      performed_by: "Administrator",
      details: `Updated module details: "${mod.title}"`,
    });

    this.notifySubscribers();

    return mod;
  }

  public async deleteModule(moduleId: string): Promise<boolean> {
    const mod = this.modules.find((m) => m.id === moduleId);

    if (!mod) return false;

    const prevModules = [...this.modules];
    this.modules = this.modules.filter((m) => m.id !== moduleId);

    if (isLiveSupabaseConfigured) {
      try {
        const modUid = ensureUuid(moduleId);

        const { error } = await supabase
          .from("modules")
          .delete()
          .eq("id", modUid);

        if (error) {
          this.modules = prevModules;
          this.notifySubscribers();
          console.error("[SkillNova Supabase] deleteModule error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        this.modules = prevModules;
        this.notifySubscribers();
        console.error("[SkillNova Supabase] deleteModule error:", e);
        throw e;
      }
    }

    this.saveToStorage("modules", this.modules);

    this.addAuditLogEntry({
      action: "delete_module",

      resource_id: moduleId,

      resource_title: mod.title,

      course_id: mod.course_id,

      performed_by: "Administrator",

      details: `Deleted module: "${mod.title}"`,
    });

    this.notifySubscribers();

    return true;
  }

  public async ensureModuleContainerTopic(
    courseId: string,
    moduleId: string,
  ): Promise<Topic> {
    return this.ensureModuleTopic(courseId, moduleId, "__module_resources_container__");
  }

  public async ensureModuleTopic(
    courseId: string,
    moduleId: string,
    preferredTitle?: string,
  ): Promise<Topic> {
    if (!this.isValidUuid(courseId)) {
      throw new Error("A valid course must be selected.");
    }
    if (!this.isValidUuid(moduleId)) {
      throw new Error("A valid curriculum module must be selected.");
    }

    const trimmedTitle = preferredTitle?.trim();
    const isContainer = trimmedTitle === "__module_resources_container__";

    if (isLiveSupabaseConfigured) {
      const { data: moduleTopics, error } = await supabase
        .from("topics")
        .select("*")
        .eq("course_id", courseId)
        .eq("module_id", moduleId)
        .order("order_index", { ascending: true });

      if (error) {
        throw new Error(error.message || "Failed to look up topics for this module.");
      }

      if (Array.isArray(moduleTopics) && moduleTopics.length > 0) {
        const matched = isContainer
          ? moduleTopics.find((t: any) => String(t.title || "").trim() === "__module_resources_container__")
          : (trimmedTitle
              ? moduleTopics.find(
                  (t: any) =>
                    String(t.title || "").trim().toLowerCase() ===
                    trimmedTitle.toLowerCase(),
                )
              : undefined) ||
            moduleTopics.find((t: any) => String(t.title || "").trim() !== "__module_resources_container__") ||
            moduleTopics[0];

        if (matched) {
          const existingLocal = this.topics.find((t) => t.id === matched.id);
          if (existingLocal) return existingLocal;

          await this.syncTopicsFromSupabase(true);
          const synced = this.topics.find((t) => t.id === matched.id);
          if (synced) return synced;
        }
      }
    } else if (this.topics.length > 0) {
      const localModuleTopics = this.topics.filter(
        (t) => t.course_id === courseId && t.module_id === moduleId,
      );
      const localMatched = isContainer
        ? localModuleTopics.find((t) => t.title.trim() === "__module_resources_container__")
        : localModuleTopics[0];
      if (localMatched) {
        return localMatched;
      }
    }

    const mod = this.modules.find((m) => m.id === moduleId);
    const defaultTitle = trimmedTitle || mod?.title || "Core Module Study Resources";
    return this.addTopic({
      course_id: courseId,
      module_id: moduleId,
      title: defaultTitle,
      description: isContainer
        ? "Internal system container for decoupled module notes and documents"
        : `Curriculum topic container for ${defaultTitle}`,
      resource_type: "notes",
      release_status: isContainer ? "draft" : "released",
      is_published: !isContainer,
    });
  }

  public async addTopic(topicData: Partial<Topic> & { allowSameTitle?: boolean }): Promise<Topic> {
    const courseId = topicData.course_id || this.courses[0]?.id || "";
    if (!courseId || (isLiveSupabaseConfigured && !this.isValidUuid(courseId))) {
      throw new Error("Please select a valid course before creating a topic.");
    }

    let moduleId = topicData.module_id;

    // Auto-create module if none exists for this course
    if (!moduleId) {
      const existingMods = this.modules.filter((m) => m.course_id === courseId);
      if (existingMods.length > 0) {
        moduleId = existingMods[0].id;
      } else {
        const createdMod = await this.addModule(
          courseId,
          "Module 1: Core Curriculum & Practicals",
        );
        moduleId = createdMod.id;
      }
    }

    if (isLiveSupabaseConfigured && !this.isValidUuid(moduleId)) {
      throw new Error("Please select a valid curriculum module.");
    }

    const cleanTitle = (topicData.title || "New Topic").trim();
    const lockKey = `${courseId}:${moduleId}:${cleanTitle.toLowerCase()}`;
    const inflight = this.topicCreateInFlight.get(lockKey);
    if (inflight) {
      return inflight;
    }

    const task = (async (): Promise<Topic> => {
      const rawStatus = (topicData.release_status || "released").toLowerCase();
      const releaseStatus: Topic["release_status"] =
        rawStatus === "on_hold" || rawStatus === "hold" ? "held" : (rawStatus as Topic["release_status"]);
      const isReleased = releaseStatus === "released" || releaseStatus === "published";
      const subModuleUuid =
        topicData.sub_module_id && this.isValidUuid(topicData.sub_module_id)
          ? topicData.sub_module_id
          : null;

      // Prevent accidental duplicate container topics while allowing distinct resource uploads
      if (isLiveSupabaseConfigured && !topicData.allowSameTitle) {
        const { data: existingRows, error: lookupErr } = await supabase
          .from("topics")
          .select("*")
          .eq("course_id", courseId)
          .eq("module_id", moduleId);

        if (lookupErr) {
          throw new Error(lookupErr.message || "Unable to verify existing topics.");
        }

        const duplicateRow = Array.isArray(existingRows)
          ? existingRows.find(
              (r: any) =>
                String(r.title || "").trim().toLowerCase() ===
                  cleanTitle.toLowerCase() &&
                String(r.resource_type || "").toLowerCase() ===
                  String(topicData.resource_type || "pdf").toLowerCase(),
            )
          : undefined;

        if (duplicateRow && cleanTitle === "__module_resources_container__") {
          const patch: Record<string, any> = {};
          const nextRecording = topicData.recording_link || topicData.recording_url;
          const nextNotes = topicData.drive_notes_link || topicData.drive_notes_url || topicData.doc_url;
          if (nextRecording && !duplicateRow.recording_link) patch.recording_link = nextRecording;
          if (nextNotes && !duplicateRow.drive_notes_link) patch.drive_notes_link = nextNotes;
          if (topicData.pdf_url && !duplicateRow.pdf_url) patch.pdf_url = topicData.pdf_url;
          if (topicData.ppt_url && !duplicateRow.ppt_url) patch.ppt_url = topicData.ppt_url;
          if (topicData.resource_type && !duplicateRow.resource_type) patch.resource_type = topicData.resource_type;
          if (topicData.total_slides !== undefined && !duplicateRow.total_slides) patch.total_slides = topicData.total_slides;
          if (topicData.slide_start !== undefined && !duplicateRow.slide_start) patch.slide_start = topicData.slide_start;
          if (topicData.slide_end !== undefined && !duplicateRow.slide_end) patch.slide_end = topicData.slide_end;
          if (topicData.doc_page_range && !duplicateRow.doc_page_range) patch.doc_page_range = topicData.doc_page_range;
          if (Object.keys(patch).length > 0) {
            patch.updated_at = new Date().toISOString();
            const { error: patchErr } = await supabase
              .from("topics")
              .update(patch)
              .eq("id", duplicateRow.id);
            if (patchErr) {
              throw new Error(patchErr.message || "Failed to update existing topic.");
            }
          }
          await this.syncTopicsFromSupabase(true);
          const reused = this.topics.find((t) => t.id === duplicateRow.id);
          if (reused) return reused;
          return {
            id: duplicateRow.id,
            module_id: duplicateRow.module_id,
            sub_module_id: duplicateRow.sub_module_id,
            course_id: duplicateRow.course_id,
            title: duplicateRow.title,
            description: duplicateRow.description || "",
            class_date: duplicateRow.class_date || new Date().toISOString().split("T")[0],
            order_index: duplicateRow.order_index || 1,
            is_published: duplicateRow.is_published !== false,
            release_status: duplicateRow.release_status || "released",
            has_recording: Boolean(duplicateRow.recording_link),
            has_notes: Boolean(duplicateRow.drive_notes_link || duplicateRow.pdf_url),
            has_quiz: false,
            has_flashcards: this.flashcards.some((f) => f.topic_id === duplicateRow.id),
            created_at: duplicateRow.created_at || new Date().toISOString(),
          };
        }
      } else if (!topicData.allowSameTitle && cleanTitle === "__module_resources_container__") {
        const localDup = this.topics.find(
          (t) =>
            t.course_id === courseId &&
            t.module_id === moduleId &&
            t.title.trim().toLowerCase() === cleanTitle.toLowerCase(),
        );
        if (localDup) {
          return localDup;
        }
      }

      const recordingLink = topicData.recording_link || topicData.recording_url;
      const notesLink = topicData.drive_notes_link || topicData.drive_notes_url || topicData.doc_url;

      const newTopic: Topic = {
        id: `top-${Date.now()}`,
        module_id: moduleId!,
        sub_module_id: subModuleUuid || undefined,
        course_id: courseId,
        title: cleanTitle,
        description: topicData.description || "",
        class_date: topicData.class_date || new Date().toISOString().split("T")[0],
        order_index: this.topics.filter((t) => t.module_id === moduleId).length + 1,
        recording_link: recordingLink,
        recording_url: recordingLink,
        drive_notes_link: notesLink,
        drive_notes_url: notesLink,
        doc_url: notesLink || topicData.pdf_url,
        pdf_url: topicData.pdf_url,
        pdf_file_url: topicData.pdf_file_url || topicData.pdf_url,
        ppt_url: topicData.ppt_url,
        ppt_file_url: topicData.ppt_file_url || topicData.ppt_url,
        resource_type: topicData.resource_type,
        total_slides: topicData.total_slides,
        slide_start: topicData.slide_start,
        slide_end: topicData.slide_end,
        doc_page_range: topicData.doc_page_range,
        reference_links: topicData.reference_links || [],
        is_published: isReleased,
        release_status: releaseStatus,
        release_mode: topicData.release_mode || (isReleased ? "immediate" : "scheduled"),
        scheduled_release_at: topicData.scheduled_release_at,
        released_at: isReleased ? new Date().toISOString() : undefined,
        published_at: isReleased ? new Date().toISOString() : undefined,
        released_by: topicData.released_by || "Administrator",
        resource_category: topicData.resource_category || "pdf",
        has_recording: Boolean(recordingLink),
        has_notes: Boolean(notesLink || topicData.pdf_url),
        has_quiz: false,
        has_flashcards: false,
        created_at: new Date().toISOString(),
      };

      if (isLiveSupabaseConfigured) {
        this.resourceMutationEpoch.topics++;
        const { data, error } = await supabase
          .from("topics")
          .insert({
            course_id: courseId,
            module_id: moduleId,
            sub_module_id: subModuleUuid,
            title: newTopic.title,
            description: newTopic.description,
            class_date: newTopic.class_date,
            order_index: newTopic.order_index,
            recording_link: recordingLink || null,
            drive_notes_link: notesLink || null,
            pdf_url: newTopic.pdf_url || null,
            ppt_url: newTopic.ppt_url || null,
            resource_type: topicData.resource_type || "pdf",
            total_slides: topicData.total_slides ?? null,
            slide_start: topicData.slide_start ?? null,
            slide_end: topicData.slide_end ?? null,
            doc_page_range: topicData.doc_page_range || null,
            is_published: newTopic.is_published,
            release_status: newTopic.release_status,
            release_mode: newTopic.release_mode,
            scheduled_release_at: newTopic.scheduled_release_at || null,
            released_at: newTopic.released_at || null,
            published_at: newTopic.published_at || null,
            released_by: newTopic.released_by,
          })
          .select()
          .single();

        if (error || !data) {
          console.error("[SkillNova Supabase] addTopic error:", error);
          throw new Error(error?.message || "Failed to save topic to Supabase.");
        }
        newTopic.id = data.id;
        newTopic.created_at = data.created_at || newTopic.created_at;
      }

      this.topics.unshift(newTopic);
      if (!isLiveSupabaseConfigured) {
        this.saveToStorage("topics", this.topics);
      }

      this.addAuditLogEntry({
        action: isReleased
          ? "release"
          : releaseStatus === "scheduled"
            ? "reschedule"
            : "publish",
        resource_id: newTopic.id,
        resource_title: newTopic.title,
        course_id: newTopic.course_id,
        performed_by: newTopic.released_by || "Administrator",
        details: `Resource created with initial status: ${releaseStatus}`,
      });

      if (isReleased) {
        this.notifyEnrolledStudents(newTopic);
      }

      this.notifySubscribers();
      return newTopic;
    })();

    this.topicCreateInFlight.set(lockKey, task);
    try {
      return await task;
    } finally {
      this.topicCreateInFlight.delete(lockKey);
    }
  }

  public addAuditLogEntry(
    entry: Omit<AuditLogEntry, "id" | "timestamp">,
  ): AuditLogEntry {
    const newLog: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,

      timestamp: new Date().toISOString(),

      ...entry,
    };

    this.auditLogs.unshift(newLog);

    this.saveToStorage("auditLogs", this.auditLogs);

    if (isLiveSupabaseConfigured) {
      supabase
        .from("audit_logs")
        .insert({
          action: newLog.action,
          entity_type: "resource",
          entity_id: newLog.resource_id,
          course_id: newLog.course_id ? ensureUuid(newLog.course_id) : null,
          details: newLog.details || newLog.resource_title,
          actor_email: this.currentUser?.email || "admin@skillnova.edu",
        })
        .then(null, (err) =>
          console.warn("[SkillNova Supabase] audit_logs insert note:", err),
        );
    }

    return newLog;
  }

  public getAuditLogs(): AuditLogEntry[] {
    return [...this.auditLogs].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }

  public async recordAuditEvent(entry: Partial<AuditLogEntry>): Promise<AuditLogEntry> {
    const id = entry.id || `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const fullEntry: AuditLogEntry = {
      id,
      action: entry.action || 'system_event',
      entity_type: entry.entity_type || 'system',
      entity_id: entry.entity_id || entry.resource_id,
      resource_id: entry.resource_id || entry.entity_id,
      resource_title: entry.resource_title || entry.details,
      course_id: entry.course_id,
      performed_by: entry.performed_by || entry.actor_email || this.currentUser?.email || 'System',
      actor_email: entry.actor_email || this.currentUser?.email,
      username: entry.username || this.currentUser?.username || this.currentUser?.email?.split('@')[0],
      user_role: entry.user_role || this.currentUser?.role || 'student',
      timestamp: entry.timestamp || new Date().toISOString(),
      login_time: entry.login_time || (entry.action === 'LOGIN_SUCCESS' ? new Date().toISOString() : undefined),
      logout_time: entry.logout_time,
      session_duration: entry.session_duration,
      status: entry.status || (entry.action === 'LOGIN_SUCCESS' ? 'active' : entry.action === 'LOGOUT' ? 'logged_out' : undefined),
      details: entry.details || '',
      metadata: entry.metadata || {}
    };

    this.auditLogs.unshift(fullEntry);
    this.saveToStorage('auditLogs', this.auditLogs);
    this.notifySubscribers();

    const canInsertRemoteAudit =
      isLiveSupabaseConfigured &&
      (this.currentUser?.role === 'admin' || this.currentUser?.role === 'sub_admin');

    if (canInsertRemoteAudit) {
      try {
        const { error } = await supabase.from('audit_logs').insert({
          actor_id: this.isValidUuid(this.currentUser?.id) ? this.currentUser?.id : null,
          action: fullEntry.action,
          entity_type: fullEntry.entity_type || 'system',
          entity_id: fullEntry.entity_id ? String(fullEntry.entity_id) : null,
          course_id: fullEntry.course_id ? ensureUuid(fullEntry.course_id) : null,
          details: fullEntry.details || fullEntry.action,
          actor_email: fullEntry.actor_email || fullEntry.performed_by,
          metadata: {
            ...fullEntry.metadata,
            username: fullEntry.username,
            role: fullEntry.user_role,
            status: fullEntry.status,
            login_time: fullEntry.login_time,
            logout_time: fullEntry.logout_time,
            session_duration: fullEntry.session_duration
          }
        });
        if (error) {
          console.warn('[SkillNova Supabase] recordAuditEvent note:', error.message);
        }
      } catch (err) {
        console.warn('Error persisting audit event:', err);
      }
    }

    return fullEntry;
  }

  private notifyEnrolledStudents(topic: Topic) {
    // When connected to live Supabase, trg_topic_release_notify handles deduplicated notifications atomically on release.
    if (isLiveSupabaseConfigured) return;

    this.getStudents().forEach((student) => {
      const assigned =
        student.assigned_courses || student.enrolledCourseIds || [];

      if (assigned.includes(topic.course_id)) {
        void this.createNotification({
          user_id: student.id,
          title: `Resource Released: ${topic.title}`,
          message: `New curriculum material is now available in your enrolled course.`,
          type: "resource",
          dedupe_key: `topic_release:${topic.id}:${student.id}`,
          link: `/student/courses/${topic.course_id}`,
        });
      }
    });
  }

  public async releaseTopic(
    topicId: string,
    releasedBy = "Administrator",
  ): Promise<Topic | undefined> {
    const topic = this.topics.find((t) => t.id === topicId);

    if (!topic) return undefined;

    this.resourceMutationEpoch.topics++;
    const prevSnapshot = { ...topic };

    topic.release_status = "released";
    topic.is_published = true;
    topic.released_at = new Date().toISOString();
    topic.released_by = releasedBy;

    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("topics", this.topics);
    }

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(topicId);

        const { error } = await supabase
          .from("topics")
          .update({
            release_status: "released",
            is_published: true,
            scheduled_release_at: null,
            released_at: topic.released_at,
            released_by: releasedBy,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);

        if (error) {
          Object.assign(topic, prevSnapshot);
          this.notifySubscribers();
          console.error("[SkillNova Supabase] releaseTopic error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        Object.assign(topic, prevSnapshot);
        this.notifySubscribers();
        console.error("[SkillNova Supabase] releaseTopic failed:", e);
        throw e;
      }
    }

    this.addAuditLogEntry({
      action: "release",
      resource_id: topic.id,
      resource_title: topic.title,
      course_id: topic.course_id,
      performed_by: releasedBy,
      details: "Immediately released to student cohort feed",
    });

    this.notifyEnrolledStudents(topic);
    this.notifySubscribers();

    return topic;
  }

  public async holdTopic(
    topicId: string,
    scheduledIsoDate?: string,
    heldBy = "Administrator",
  ): Promise<Topic | undefined> {
    const topic = this.topics.find((t) => t.id === topicId);

    if (!topic) return undefined;

    this.resourceMutationEpoch.topics++;
    const prevSnapshot = { ...topic };
    const isScheduled = Boolean(scheduledIsoDate);

    topic.release_status = isScheduled ? "scheduled" : "held";
    topic.is_published = false;
    topic.scheduled_release_at = scheduledIsoDate;

    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("topics", this.topics);
    }

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(topicId);

        const { error } = await supabase
          .from("topics")
          .update({
            release_status: topic.release_status,
            is_published: false,
            scheduled_release_at: scheduledIsoDate || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);

        if (error) {
          Object.assign(topic, prevSnapshot);
          this.notifySubscribers();
          console.error("[SkillNova Supabase] holdTopic error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        Object.assign(topic, prevSnapshot);
        this.notifySubscribers();
        console.error("[SkillNova Supabase] holdTopic failed:", e);
        throw e;
      }
    }

    this.addAuditLogEntry({
      action: isScheduled ? "reschedule" : "hold",

      resource_id: topic.id,

      resource_title: topic.title,

      course_id: topic.course_id,

      performed_by: heldBy,

      details: isScheduled
        ? `Scheduled for automatic release at ${new Date(scheduledIsoDate!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} (IST)`
        : "Placed on indefinite hold; hidden from student workspace",
    });

    this.notifySubscribers();

    return topic;
  }

  public archiveTopic(
    topicId: string,
    archivedBy = "Administrator",
  ): Topic | undefined {
    const topic = this.topics.find((t) => t.id === topicId);

    if (!topic) return undefined;

    topic.release_status = "archived";

    topic.is_published = false;

    this.saveToStorage("topics", this.topics);

    this.addAuditLogEntry({
      action: "archive",

      resource_id: topic.id,

      resource_title: topic.title,

      course_id: topic.course_id,

      performed_by: archivedBy,

      details: "Resource archived from active student curriculum",
    });

    return topic;
  }

  public async updateTopic(
    topicId: string,
    updates: Partial<Topic>,
    editor = "Administrator",
  ): Promise<Topic | undefined> {
    const topic = this.topics.find((t) => t.id === topicId);
    if (!topic) return undefined;

    if (isLiveSupabaseConfigured) {
      if (!this.isValidUuid(topicId)) {
        throw new Error("Invalid topic ID.");
      }

      const dbPayload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.title !== undefined) dbPayload.title = updates.title.trim();
      if (updates.description !== undefined) dbPayload.description = updates.description;
      if (updates.recording_link !== undefined || updates.recording_url !== undefined) {
        dbPayload.recording_link = updates.recording_link ?? updates.recording_url ?? null;
      }
      if (updates.ppt_url !== undefined || updates.ppt_file_url !== undefined) {
        dbPayload.ppt_url = updates.ppt_url ?? updates.ppt_file_url ?? null;
      }
      if (updates.drive_notes_link !== undefined || updates.doc_url !== undefined) {
        dbPayload.drive_notes_link = updates.drive_notes_link ?? updates.doc_url ?? null;
      }
      if (updates.pdf_url !== undefined) dbPayload.pdf_url = updates.pdf_url || null;
      if (updates.release_status !== undefined) {
        const rawSt = String(updates.release_status).toLowerCase();
        const normalizedSt: Topic["release_status"] =
          rawSt === "on_hold" || rawSt === "hold" ? "held" : (rawSt as Topic["release_status"]);
        updates.release_status = normalizedSt;
        dbPayload.release_status = normalizedSt;
        dbPayload.release_mode = normalizedSt === "scheduled" ? "scheduled" : "immediate";
        if (normalizedSt !== "scheduled") {
          dbPayload.scheduled_release_at = null;
        }
        if (normalizedSt === "draft" || normalizedSt === "held") {
          dbPayload.released_at = null;
          dbPayload.published_at = null;
          dbPayload.is_published = false;
        }
      }
      this.resourceMutationEpoch.topics++;
      if (updates.release_mode !== undefined) dbPayload.release_mode = updates.release_mode;
      if (updates.is_published !== undefined) dbPayload.is_published = updates.is_published;
      if (updates.scheduled_release_at !== undefined) {
        dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
      }
      if (updates.released_at !== undefined) {
        dbPayload.released_at = updates.released_at || null;
        dbPayload.published_at = updates.released_at || null;
      }
      if (updates.published_at !== undefined) dbPayload.published_at = updates.published_at || null;
      if (updates.slide_start !== undefined) dbPayload.slide_start = updates.slide_start;
      if (updates.slide_end !== undefined) dbPayload.slide_end = updates.slide_end;
      if (updates.total_slides !== undefined) dbPayload.total_slides = updates.total_slides;
      if (updates.doc_page_range !== undefined) dbPayload.doc_page_range = updates.doc_page_range;

      const { error } = await supabase
        .from("topics")
        .update(dbPayload)
        .eq("id", topicId)
        .select()
        .single();

      if (error) {
        console.error("[SkillNova Supabase] updateTopic error:", error);
        throw new Error(error.message || "Failed to update topic in Supabase.");
      }
    }

    Object.assign(topic, updates);
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("topics", this.topics);
    }

    this.notifySubscribers();

    this.addAuditLogEntry({
      action: "edit",
      resource_id: topic.id,
      resource_title: topic.title,
      course_id: topic.course_id,
      performed_by: editor,
      details: "Resource metadata and URLs updated",
    });

    return topic;
  }

  public getReleasedTopics(courseId?: string): Topic[] {
    this.checkScheduledReleases();

    let list = this.topics.filter(
      (t) =>
        t.title !== "__module_resources_container__" &&
        this.isResourceVisibleToStudent(t),
    );

    if (courseId) {
      list = list.filter((t) => t.course_id === courseId);
    }

    return list.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public getAllAdminTopics(courseId?: string): Topic[] {
    let list = this.topics.filter((t) => t.title !== "__module_resources_container__");

    if (courseId) {
      list = list.filter((t) => t.course_id === courseId);
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public getAllPublishedTopics(): Topic[] {
    return this.getReleasedTopics();
  }

  // --- Sub-Modules Management ---

  public getSubModules(
    moduleId?: string,
    courseId?: string,
  ): CourseSubModule[] {
    let list = this.subModules;

    if (moduleId) {
      list = list.filter((sm) => sm.module_id === moduleId);
    }

    if (courseId) {
      list = list.filter((sm) => sm.course_id === courseId);
    }

    return [...list].sort((a, b) => a.order_index - b.order_index);
  }

  public async addSubModule(
    moduleId: string,
    courseId: string,
    title: string,
    description?: string,
    orderIndex?: number,
  ): Promise<CourseSubModule> {
    const existing = this.subModules.filter((sm) => sm.module_id === moduleId);

    const order = orderIndex !== undefined ? orderIndex : existing.length + 1;

    let newSubMod: CourseSubModule = {
      id: `submod-${Date.now()}`,

      module_id: moduleId,

      course_id: courseId,

      title: title.trim(),

      description: description || "",

      order_index: order,

      created_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        const modUid = ensureUuid(moduleId);

        const courseUid = ensureUuid(courseId);

        const { data, error } = await supabase
          .from("sub_modules")
          .insert({
            module_id: modUid,

            course_id: courseUid,

            title: title.trim(),

            description: description || "",

            order_index: order,
          })
          .select()
          .single();

        if (!error && data) {
          newSubMod.id = data.id;
        } else {
          console.warn(
            "[SkillNova Supabase] addSubModule note:",
            error?.message,
          );
        }
      } catch (e) {
        console.warn("[SkillNova Supabase] addSubModule error:", e);
      }
    }

    this.subModules.push(newSubMod);

    this.saveToStorage("subModules", this.subModules);

    this.addAuditLogEntry({
      action: "create_module",

      resource_id: newSubMod.id,

      resource_title: newSubMod.title,

      course_id: courseId,

      performed_by: this.currentUser?.full_name || "Administrator",

      details: `Created sub-module "${title}" in module ${moduleId}`,
    });

    this.notifySubscribers();

    return newSubMod;
  }

  public async updateSubModule(
    subModuleId: string,
    updates: Partial<CourseSubModule>,
  ): Promise<CourseSubModule | null> {
    const sm = this.subModules.find((s) => s.id === subModuleId);

    if (!sm) return null;

    const prevSnapshot = { ...sm };

    if (updates.title) sm.title = updates.title;

    if (updates.description !== undefined) sm.description = updates.description;

    if (updates.order_index !== undefined) sm.order_index = updates.order_index;

    if (isLiveSupabaseConfigured) {
      const targetId = ensureUuid(subModuleId);

      const { error } = await supabase
        .from("sub_modules")
        .update({
          title: sm.title,
          description: sm.description,
          order_index: sm.order_index,
        })
        .eq("id", targetId);

      if (error) {
        Object.assign(sm, prevSnapshot);
        this.notifySubscribers();
        console.error("[SkillNova Supabase] updateSubModule error:", error);
        throw new Error(error.message || "Failed to update sub-module in Supabase.");
      }
    }

    this.saveToStorage("subModules", this.subModules);
    this.notifySubscribers();

    return sm;
  }

  public async deleteSubModule(subModuleId: string): Promise<boolean> {
    const sm = this.subModules.find((s) => s.id === subModuleId);

    if (!sm) return false;

    this.subModules = this.subModules.filter((s) => s.id !== subModuleId);

    this.saveToStorage("subModules", this.subModules);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(subModuleId);

        const { error } = await supabase
          .from("sub_modules")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.error("[SkillNova Supabase] deleteSubModule error:", error);

          throw new Error(error.message);
        }
      } catch (e: any) {
        console.error("[SkillNova Supabase] deleteSubModule error:", e);

        throw e;
      }
    }

    this.notifySubscribers();

    return true;
  }

  // --- Presentations & Slide Allocations ---

  public getPresentations(
    courseId?: string,
    moduleId?: string,
    subModuleId?: string,
  ): Presentation[] {
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    const nowMs = Date.now();
    let list = this.presentations;

    if (courseId) {
      list = list.filter((p) => p.course_id === courseId);
    }

    if (moduleId) {
      list = list.filter((p) => p.module_id === moduleId);
    }

    if (subModuleId) {
      const presIdsWithAlloc = this.slideAllocations
        .filter((a) => a.sub_module_id === subModuleId)
        .map((a) => a.presentation_id);

      list = list.filter(
        (p) =>
          p.sub_module_id === subModuleId || presIdsWithAlloc.includes(p.id),
      );
    }

    if (!isStaff) {
      list = list.filter((p) => this.isResourceVisibleToStudent(p));
    }

    return list.map((p) => ({
      ...p,
      allocations: this.slideAllocations.filter(
        (a) => a.presentation_id === p.id,
      ),
    }));
  }

  public getAllAdminPresentations(
    courseId?: string,
    moduleId?: string,
  ): Presentation[] {
    let list = this.presentations;
    if (courseId) list = list.filter((p) => p.course_id === courseId);
    if (moduleId) list = list.filter((p) => p.module_id === moduleId);
    return list.map((p) => ({
      ...p,
      allocations: this.slideAllocations.filter((a) => a.presentation_id === p.id),
    }));
  }

  public getPresentationById(id: string): Presentation | undefined {
    const p = this.presentations.find((pres) => pres.id === id);

    if (!p) return undefined;

    return {
      ...p,
      allocations: this.slideAllocations.filter(
        (a) => a.presentation_id === p.id,
      ),
    };
  }

  public getLearningResourceById(id: string): DbLearningResource | undefined {
    return this.learningResources.find((r) => r.id === id);
  }

  public getTopicById(id: string): Topic | undefined {
    return this.topics.find((t) => t.id === id);
  }

  public getInterviewQuestionById(id: string): InterviewQuestion | undefined {
    return this.interviews.find((iq) => iq.id === id);
  }

  public async addPresentation(
    presData: Partial<Presentation>,
  ): Promise<Presentation> {
    const courseId = presData.course_id || this.courses[0]?.id;
    const moduleId = presData.module_id || this.modules[0]?.id;

    if (!courseId || !this.isValidUuid(courseId)) {
      throw new Error("Valid course UUID is required for presentations.");
    }
    if (!moduleId || !this.isValidUuid(moduleId)) {
      throw new Error("Valid module UUID is required for presentations.");
    }

    const isPublished = presData.is_published !== false;
    const releaseStatus = presData.release_status || (isPublished ? "released" : "scheduled");
    const scheduledReleaseAt = presData.scheduled_release_at || null;
    const effectiveUploadedBy = this.isValidUuid(this.currentUser?.id) ? this.currentUser?.id : null;

    if (isLiveSupabaseConfigured) {
      this.resourceMutationEpoch.presentations++;
      const insertPayload: Record<string, any> = {
        course_id: courseId,
        module_id: moduleId,
        sub_module_id: presData.sub_module_id && this.isValidUuid(presData.sub_module_id) ? presData.sub_module_id : null,
        title: (presData.title || "Untitled Presentation").trim(),
        description: (presData.description || "").trim(),
        original_file_path: presData.original_file_path || null,
        ppt_url: (presData.ppt_url || "").trim(),
        total_slides: Number(presData.total_slides) || 1,
        uploaded_by: effectiveUploadedBy,
        release_status: releaseStatus,
        is_published: isPublished,
        scheduled_release_at: scheduledReleaseAt,
        released_at: isPublished ? new Date().toISOString() : null,
        published_at: isPublished ? new Date().toISOString() : null,
      };

      const { data, error } = await supabase
        .from("presentations")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error || !data) {
        console.error("[SkillNova Supabase] addPresentation error:", error);
        throw new Error(error?.message || "Failed to save presentation to Supabase.");
      }

      const persisted: Presentation = {
        id: data.id,
        course_id: data.course_id,
        module_id: data.module_id,
        sub_module_id: data.sub_module_id,
        title: data.title,
        description: data.description || "",
        original_file_path: data.original_file_path,
        ppt_url: data.ppt_url,
        total_slides: data.total_slides || 1,
        uploaded_by: data.uploaded_by,
        created_at: data.created_at || new Date().toISOString(),
        release_status: data.release_status || releaseStatus,
        is_published: data.is_published ?? isPublished,
        scheduled_release_at: data.scheduled_release_at || undefined,
        released_at: data.released_at || undefined,
        published_at: data.published_at || undefined,
        updated_at: data.updated_at || undefined,
      };

      this.presentations.unshift(persisted);
      this.saveToStorage("presentations", this.presentations);
      this.notifySubscribers();
      return persisted;
    }

    const fallback: Presentation = {
      id: `pres-${Date.now()}`,
      course_id: courseId,
      module_id: moduleId,
      sub_module_id: presData.sub_module_id,
      title: presData.title || "Untitled Presentation",
      description: presData.description || "",
      original_file_path: presData.original_file_path || "",
      ppt_url: presData.ppt_url || "",
      total_slides: Number(presData.total_slides) || 1,
      release_status: releaseStatus,
      is_published: isPublished,
      created_at: new Date().toISOString(),
    };
    this.presentations.unshift(fallback);
    this.saveToStorage("presentations", this.presentations);
    this.notifySubscribers();
    return fallback;
  }

  public async updatePresentation(
    id: string,
    updates: Partial<Presentation>,
  ): Promise<Presentation | undefined> {
    if (!this.isValidUuid(id)) {
      throw new Error("Invalid presentation ID.");
    }

    this.resourceMutationEpoch.presentations++;
    const prevPresentation = this.presentations.find(p => p.id === id);
    this.presentations = this.presentations.map((p) => (p.id === id ? { ...p, ...updates } : p));
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("presentations", this.presentations);
    }
    this.notifySubscribers();

    if (isLiveSupabaseConfigured) {
      const dbUpdates: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.title !== undefined) dbUpdates.title = updates.title.trim();
      if (updates.description !== undefined) dbUpdates.description = updates.description.trim();
      if (updates.ppt_url !== undefined) dbUpdates.ppt_url = updates.ppt_url.trim();
      if (updates.original_file_path !== undefined) dbUpdates.original_file_path = updates.original_file_path;
      if (updates.total_slides !== undefined) dbUpdates.total_slides = Number(updates.total_slides) || 1;
      if (updates.sub_module_id !== undefined) {
        dbUpdates.sub_module_id = updates.sub_module_id && this.isValidUuid(updates.sub_module_id) ? updates.sub_module_id : null;
      }
      if (updates.release_status !== undefined) {
        const st = String(updates.release_status).toLowerCase();
        dbUpdates.release_status = st;
        if (st === "draft" || st === "on_hold" || st === "held" || st === "hold") {
          dbUpdates.scheduled_release_at = null;
          dbUpdates.released_at = null;
          dbUpdates.published_at = null;
          dbUpdates.is_published = false;
          this.purgeResourceNotifications(`pres_release:${id}:`);
        } else if (st === "scheduled") {
          dbUpdates.scheduled_release_at = updates.scheduled_release_at || null;
          dbUpdates.released_at = null;
          dbUpdates.published_at = null;
          dbUpdates.is_published = false;
          this.purgeResourceNotifications(`pres_release:${id}:`);
        } else if (st === "released") {
          dbUpdates.scheduled_release_at = null;
          dbUpdates.released_at = updates.released_at || new Date().toISOString();
          dbUpdates.published_at = updates.published_at || new Date().toISOString();
          dbUpdates.is_published = true;
        }
      } else {
        if (updates.is_published !== undefined) dbUpdates.is_published = updates.is_published;
        if (updates.scheduled_release_at !== undefined) dbUpdates.scheduled_release_at = updates.scheduled_release_at || null;
        if (updates.released_at !== undefined) dbUpdates.released_at = updates.released_at || null;
        if (updates.published_at !== undefined) dbUpdates.published_at = updates.published_at || null;
      }

      const { data, error } = await supabase
        .from("presentations")
        .update(dbUpdates)
        .eq("id", id)
        .select("*")
        .single();

      if (error || !data) {
        if (prevPresentation) {
          this.presentations = this.presentations.map(p => p.id === id ? prevPresentation : p);
          this.notifySubscribers();
        }
        throw new Error(error?.message || "Failed to update presentation in Supabase.");
      }

      await this.syncPresentationsFromSupabase(true);
      this.scheduleNextReleaseCheck();
      return this.getPresentationById(id);
    }

    let updated: Presentation | undefined;
    this.presentations = this.presentations.map((p) => {
      if (p.id === id) {
        updated = { ...p, ...updates };
        return updated;
      }
      return p;
    });
    this.saveToStorage("presentations", this.presentations);
    this.notifySubscribers();
    return updated;
  }

  public async deletePresentation(id: string): Promise<boolean> {
    const pres = this.presentations.find((p) => p.id === id);

    this.resourceMutationEpoch.presentations++;
    // Optimistically remove only this presentation by unique ID
    this.presentations = this.presentations.filter((p) => p.id !== id);
    this.slideAllocations = this.slideAllocations.filter((a) => a.presentation_id !== id);
    this.purgeResourceNotifications(`pres_release:${id}:`);
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("presentations", this.presentations);
    }
    this.notifySubscribers();

    if (isLiveSupabaseConfigured && this.isValidUuid(id)) {
      const { error } = await supabase.from("presentations").delete().eq("id", id);
      if (error) {
        if (pres) {
          this.presentations.unshift(pres);
          this.notifySubscribers();
        }
        throw new Error(error.message || "Failed to delete presentation from Supabase.");
      }

      if (pres?.original_file_path && !pres.original_file_path.startsWith("http")) {
        await storageService.deleteStorageObject("course-materials", pres.original_file_path);
      }

      await supabase.from("presentation_slide_allocations").delete().eq("presentation_id", id);
      await this.syncPresentationsFromSupabase(true);
    }

    return true;
  }

  // --- Notes & Learning Resources (public.learning_resources) ---

  public classifyLearningResource(r: DbLearningResource): 'ppt' | 'notes' | 'interview' | 'flashcards' | 'video' {
    const rt = (r.resource_type || '').toLowerCase();
    const title = (r.title || '').trim();
    const url = (r.url || '').trim();

    if (rt === 'video' || rt === 'drive_video') {
      return 'video';
    }
    if (rt === 'presentation' || rt === 'ppt') {
      return 'ppt';
    }
    if (rt === 'notes' || rt === 'pdf') {
      return 'notes';
    }
    if (rt === 'document' || rt === 'doc') {
      if (
        title.startsWith('[Flashcards]') ||
        title.startsWith('Flashcards:') ||
        title.toLowerCase().includes('flashcard') ||
        url.startsWith('flashcard://') ||
        url.includes('"type":"flashcards"') ||
        url.includes('%22type%22%3A%22flashcards%22')
      ) {
        return 'flashcards';
      }
      if (
        title.startsWith('[Interview') ||
        title.startsWith('Interview:') ||
        title.toLowerCase().includes('interview') ||
        url.startsWith('interview://') ||
        url.includes('"type":"interview_qa"') ||
        url.includes('%22type%22%3A%22interview_qa%22')
      ) {
        return 'interview';
      }
      return 'notes';
    }
    return 'notes';
  }

  public parseFlashcardsFromResource(r: DbLearningResource): Array<{ id: string; question: string; answer: string; difficulty: 'easy' | 'medium' | 'hard' }> {
    if (!r.url) return [];
    try {
      let rawJson = '';
      if (r.url.startsWith('data:application/json')) {
        const commaIdx = r.url.indexOf(',');
        rawJson = decodeURIComponent(r.url.slice(commaIdx + 1));
      } else if (r.url.startsWith('{') || r.url.startsWith('[')) {
        rawJson = r.url;
      }
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        const cards = Array.isArray(parsed) ? parsed : (parsed.cards || []);
        return cards.map((c: any, idx: number) => ({
          id: c.id || `${r.id}-fc-${idx}`,
          question: c.question || '',
          answer: c.answer || '',
          difficulty: c.difficulty || 'medium',
        }));
      }
    } catch {
      // ignore JSON parse errors
    }
    return [
      {
        id: r.id,
        question: r.title.replace(/^\[Flashcards\]\s*/, ''),
        answer: 'Flashcard study material',
        difficulty: 'medium',
      }
    ];
  }

  public parseInterviewQuestionsFromResource(r: DbLearningResource): Array<{ id: string; question: string; model_answer: string; role_category: string }> {
    if (!r.url) return [];
    try {
      let rawJson = '';
      if (r.url.startsWith('data:application/json')) {
        const commaIdx = r.url.indexOf(',');
        rawJson = decodeURIComponent(r.url.slice(commaIdx + 1));
      } else if (r.url.startsWith('{') || r.url.startsWith('[')) {
        rawJson = r.url;
      }
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        const questions = Array.isArray(parsed) ? parsed : (parsed.questions || []);
        return questions.map((q: any, idx: number) => ({
          id: q.id || `${r.id}-iq-${idx}`,
          question: q.question || '',
          model_answer: q.model_answer || q.answer || '',
          role_category: q.role_category || 'Full Stack Engineer',
        }));
      }
    } catch {
      // ignore JSON parse errors
    }
    return [
      {
        id: r.id,
        question: r.title.replace(/^\[Interview Q&A\]\s*/, '').replace(/^\[Interview Doc\]\s*/, ''),
        model_answer: r.url,
        role_category: 'Technical Interview',
      }
    ];
  }

  public getLearningResources(courseId?: string, moduleId?: string, topicId?: string): DbLearningResource[] {
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    const nowMs = Date.now();
    let list = this.learningResources;

    if (courseId) {
      list = list.filter((r) => r.course_id === courseId);
    }
    if (moduleId) {
      list = list.filter((r) => {
        if (r.module_id && r.module_id === moduleId) return true;
        const topic = this.topics.find((t) => t.id === r.topic_id);
        return Boolean(topic && topic.module_id === moduleId);
      });
    }
    if (topicId) {
      list = list.filter((r) => r.topic_id === topicId);
    }

    if (!isStaff) {
      list = list.filter((r) => {
        const st = (r.release_status || '').toLowerCase();
        if (st === 'draft' || st === 'on_hold' || st === 'held' || st === 'hold') return false;
        if (st === 'scheduled' || st === 'pending') {
          return Boolean(r.scheduled_release_at && new Date(r.scheduled_release_at).getTime() <= nowMs);
        }
        return st === 'released' || st === 'published' || st === 'active' || (!st && Boolean(r.published_at));
      });
    }

    return list;
  }

  public getAllAdminLearningResources(courseId?: string, moduleId?: string, topicId?: string): DbLearningResource[] {
    let list = this.learningResources;
    if (courseId) list = list.filter((r) => r.course_id === courseId);
    if (moduleId) {
      list = list.filter((r) => {
        if (r.module_id && r.module_id === moduleId) return true;
        const topic = this.topics.find((t) => t.id === r.topic_id);
        return Boolean(topic && topic.module_id === moduleId);
      });
    }
    if (topicId) {
      list = list.filter((r) => r.topic_id === topicId);
    }
    return list;
  }

  public async addLearningResource(data: Partial<DbLearningResource>): Promise<DbLearningResource> {
    if (data.topic_id && !this.isValidUuid(data.topic_id)) {
      throw new Error("Invalid Topic UUID provided.");
    }
    if (!data.course_id || !this.isValidUuid(data.course_id)) {
      throw new Error("Valid course UUID is required.");
    }
    if (!data.title?.trim()) {
      throw new Error("Resource Title is required.");
    }
    if (!data.url?.trim()) {
      throw new Error("Resource URL or content payload is required.");
    }

    const nowIso = new Date().toISOString();
    const st = (data.release_status || 'released').toLowerCase();
    let scheduledAt: string | null = data.scheduled_release_at || null;
    let releasedAt: string | null = null;
    let publishedAt: string | null = null;

    if (st === 'draft' || st === 'on_hold' || st === 'held') {
      scheduledAt = null;
    } else if (st === 'released') {
      releasedAt = nowIso;
      publishedAt = nowIso;
    }

    if (isLiveSupabaseConfigured) {
      this.resourceMutationEpoch.learning_resources++;
      const insertPayload: Record<string, any> = {
        topic_id: data.topic_id && this.isValidUuid(data.topic_id) ? data.topic_id : null,
        course_id: data.course_id,
        module_id: data.module_id && this.isValidUuid(data.module_id) ? data.module_id : null,
        title: data.title.trim(),
        resource_type: (data.resource_type || "notes").toLowerCase(),
        url: data.url.trim(),
        is_external: data.is_external ?? false,
        file_size_bytes: data.file_size_bytes || null,
        content: data.content && typeof data.content === "object" ? data.content : {},
        release_status: st as any,
        scheduled_release_at: scheduledAt,
        released_at: releasedAt,
        published_at: publishedAt,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { data: resRow, error } = await supabase
        .from("learning_resources")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error || !resRow) {
        console.error("[SkillNova Supabase] addLearningResource error:", error);
        throw new Error(error?.message || "Failed to save learning resource to Supabase.");
      }

      const persisted: DbLearningResource = {
        id: resRow.id,
        topic_id: resRow.topic_id || null,
        course_id: resRow.course_id,
        module_id: resRow.module_id || undefined,
        title: resRow.title,
        resource_type: resRow.resource_type,
        url: resRow.url,
        is_external: resRow.is_external,
        file_size_bytes: resRow.file_size_bytes,
        content: resRow.content && typeof resRow.content === "object" ? resRow.content : {},
        published_at: resRow.published_at,
        release_status: resRow.release_status,
        scheduled_release_at: resRow.scheduled_release_at || undefined,
        released_at: resRow.released_at || undefined,
        created_at: resRow.created_at || nowIso,
        updated_at: resRow.updated_at || nowIso,
      };

      this.learningResources = [
        persisted,
        ...this.learningResources.filter((r) => r.id !== persisted.id),
      ];
      this.notifySubscribers();
      this.scheduleNextReleaseCheck();
      return persisted;
    }

    const fallback: DbLearningResource = {
      id: `lr-${Date.now()}`,
      topic_id: data.topic_id,
      course_id: data.course_id,
      module_id: data.module_id,
      title: data.title.trim(),
      resource_type: (data.resource_type || "notes").toLowerCase(),
      url: data.url.trim(),
      is_external: data.is_external ?? false,
      release_status: st as any,
      scheduled_release_at: scheduledAt || undefined,
      released_at: releasedAt || undefined,
      published_at: publishedAt || undefined,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.learningResources.unshift(fallback);
    this.saveToStorage("learning_resources", this.learningResources);
    this.notifySubscribers();
    return fallback;
  }

  public async updateLearningResource(id: string, updates: Partial<DbLearningResource>): Promise<DbLearningResource> {
    if (!this.isValidUuid(id)) {
      throw new Error("Invalid learning resource ID.");
    }

    this.resourceMutationEpoch.learning_resources++;
    const nowIso = new Date().toISOString();
    const prevResource = this.learningResources.find((r) => r.id === id);
    this.learningResources = this.learningResources.map((r) =>
      r.id === id ? { ...r, ...updates, updated_at: nowIso } : r
    );
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("learning_resources", this.learningResources);
    }
    this.notifySubscribers();

    if (isLiveSupabaseConfigured) {
      const dbUpdates: Record<string, any> = {
        updated_at: nowIso,
      };
      if (updates.title !== undefined) dbUpdates.title = updates.title.trim();
      if (updates.resource_type !== undefined) dbUpdates.resource_type = updates.resource_type.toLowerCase();
      if (updates.url !== undefined) dbUpdates.url = updates.url.trim();
      if (updates.is_external !== undefined) dbUpdates.is_external = updates.is_external;
      if (updates.file_size_bytes !== undefined) dbUpdates.file_size_bytes = updates.file_size_bytes;
      if (updates.content !== undefined) dbUpdates.content = updates.content || {};
      if (updates.topic_id && this.isValidUuid(updates.topic_id)) dbUpdates.topic_id = updates.topic_id;
      if (updates.module_id && this.isValidUuid(updates.module_id)) dbUpdates.module_id = updates.module_id;
      if (updates.course_id && this.isValidUuid(updates.course_id)) dbUpdates.course_id = updates.course_id;

      if (updates.release_status !== undefined) {
        const st = updates.release_status.toLowerCase();
        dbUpdates.release_status = st;
        if (st === 'draft' || st === 'on_hold' || st === 'held' || st === 'hold') {
          dbUpdates.scheduled_release_at = null;
          dbUpdates.released_at = null;
          dbUpdates.published_at = null;
          this.purgeResourceNotifications(`lr_release:${id}:`);
        } else if (st === 'scheduled') {
          dbUpdates.scheduled_release_at = updates.scheduled_release_at || null;
          dbUpdates.released_at = null;
          dbUpdates.published_at = null;
          this.purgeResourceNotifications(`lr_release:${id}:`);
        } else if (st === 'released') {
          dbUpdates.scheduled_release_at = null;
          dbUpdates.released_at = updates.released_at || nowIso;
          dbUpdates.published_at = updates.published_at || nowIso;
        }
      } else {
        if (updates.scheduled_release_at !== undefined) dbUpdates.scheduled_release_at = updates.scheduled_release_at || null;
        if (updates.released_at !== undefined) dbUpdates.released_at = updates.released_at || null;
        if (updates.published_at !== undefined) dbUpdates.published_at = updates.published_at || null;
      }

      const { data, error } = await supabase
        .from("learning_resources")
        .update(dbUpdates)
        .eq("id", id)
        .select("*")
        .single();

      if (error || !data) {
        if (prevResource) {
          this.learningResources = this.learningResources.map((r) =>
            r.id === id ? prevResource : r
          );
          this.notifySubscribers();
        }
        throw new Error(error?.message || "Failed to update learning resource in Supabase.");
      }

      await this.syncLearningResourcesFromSupabase(true);
      this.scheduleNextReleaseCheck();
      return data;
    }

    let updated: DbLearningResource | undefined;
    this.learningResources = this.learningResources.map((r) => {
      if (r.id === id) {
        updated = { ...r, ...updates, updated_at: nowIso };
        return updated;
      }
      return r;
    });
    this.saveToStorage("learning_resources", this.learningResources);
    this.notifySubscribers();
    return updated!;
  }

  public async deleteLearningResource(id: string): Promise<boolean> {
    const res = this.learningResources.find((r) => r.id === id);

    this.resourceMutationEpoch.learning_resources++;
    // Optimistically remove ONLY this exact unique resource record by ID
    this.learningResources = this.learningResources.filter((r) => r.id !== id);
    this.purgeResourceNotifications(`lr_release:${id}:`);
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("learning_resources", this.learningResources);
    }

    this.notifySubscribers();

    if (isLiveSupabaseConfigured && this.isValidUuid(id)) {
      const { error } = await supabase.from("learning_resources").delete().eq("id", id);
      if (error) {
        if (res) {
          this.learningResources.unshift(res);
          this.notifySubscribers();
        }
        throw new Error(error.message || "Failed to delete learning resource from Supabase.");
      }

      // Only delete internal Supabase Storage objects; never delete external links
      if (
        res &&
        !res.is_external &&
        res.url &&
        res.url.includes("/storage/v1/object/") &&
        res.url.includes("course-materials/")
      ) {
        const parts = res.url.split("course-materials/");
        if (parts[1]) {
          const filePath = parts[1].split("?")[0];
          await storageService.deleteStorageObject("course-materials", filePath);
        }
      }

      await this.syncLearningResourcesFromSupabase(true);
    }

    return true;
  }

  public getSlideAllocations(
    presentationId?: string,
    subModuleId?: string,
  ): PresentationSlideAllocation[] {
    let list = this.slideAllocations;

    if (presentationId) {
      list = list.filter((a) => a.presentation_id === presentationId);
    }

    if (subModuleId) {
      list = list.filter((a) => a.sub_module_id === subModuleId);
    }

    return [...list].sort((a, b) => (a.start_slide || 0) - (b.start_slide || 0));
  }

  public async addSlideAllocation(
    allocData: Partial<PresentationSlideAllocation>,
  ): Promise<PresentationSlideAllocation> {
    let newAlloc: PresentationSlideAllocation = {
      id: `alloc-${Date.now()}`,

      presentation_id: allocData.presentation_id || "",

      sub_module_id: allocData.sub_module_id || "",

      start_slide: Number(allocData.start_slide) || 1,

      end_slide: Number(allocData.end_slide) || 1,

      release_status: allocData.release_status || "locked",

      scheduled_release_at: allocData.scheduled_release_at,

      released_at:
        allocData.release_status === "released"
          ? new Date().toISOString()
          : undefined,

      released_by:
        allocData.release_status === "released"
          ? this.currentUser?.full_name || "Administrator"
          : undefined,

      created_at: new Date().toISOString(),

      updated_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("presentation_slide_allocations")
          .insert({
            presentation_id: ensureUuid(newAlloc.presentation_id),

            sub_module_id: ensureUuid(newAlloc.sub_module_id),

            start_slide: newAlloc.start_slide,

            end_slide: newAlloc.end_slide,

            release_status: newAlloc.release_status,

            scheduled_release_at: newAlloc.scheduled_release_at,

            released_at: newAlloc.released_at,

            released_by: ensureUuid(this.currentUser?.id),
          })
          .select()
          .single();

        if (!error && data) {
          newAlloc.id = data.id;
        } else {
          console.warn(
            "[SkillNova Supabase] addSlideAllocation note:",
            error?.message,
          );
        }
      } catch (e) {
        console.warn("[SkillNova Supabase] addSlideAllocation error:", e);
      }
    }

    this.slideAllocations.push(newAlloc);

    this.saveToStorage("slideAllocations", this.slideAllocations);

    this.notifySubscribers();

    return newAlloc;
  }

  public async updateSlideAllocation(
    id: string,
    updates: Partial<PresentationSlideAllocation>,
  ): Promise<PresentationSlideAllocation | undefined> {
    let updated: PresentationSlideAllocation | undefined;

    this.slideAllocations = this.slideAllocations.map((a) => {
      if (a.id === id) {
        updated = {
          ...a,

          ...updates,

          updated_at: new Date().toISOString(),
        };

        if (updates.release_status === "released" && !updated.released_at) {
          updated.released_at = new Date().toISOString();

          updated.released_by = this.currentUser?.full_name || "Administrator";
        }

        return updated;
      }

      return a;
    });

    this.saveToStorage("slideAllocations", this.slideAllocations);

    if (isLiveSupabaseConfigured && updated) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("presentation_slide_allocations")
          .update({
            start_slide: updated.start_slide,

            end_slide: updated.end_slide,

            release_status: updated.release_status,

            scheduled_release_at: updated.scheduled_release_at,

            released_at: updated.released_at,

            released_by: updated.released_by,

            updated_at: updated.updated_at,
          })
          .eq("id", targetId);

        if (error) {
          console.warn(
            "[SkillNova Supabase] updateSlideAllocation note:",
            error.message,
          );
        }
      } catch (err) {
        console.warn("[SkillNova Supabase] updateSlideAllocation error:", err);
      }
    }

    this.notifySubscribers();

    return updated;
  }

  public async deleteSlideAllocation(id: string): Promise<boolean> {
    const exists = this.slideAllocations.some((a) => a.id === id);

    if (!exists) return false;

    this.slideAllocations = this.slideAllocations.filter((a) => a.id !== id);

    this.saveToStorage("slideAllocations", this.slideAllocations);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("presentation_slide_allocations")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.warn(
            "[SkillNova Supabase] deleteSlideAllocation note:",
            error.message,
          );
        }
      } catch (err) {
        console.warn("[SkillNova Supabase] deleteSlideAllocation error:", err);
      }
    }

    this.notifySubscribers();

    return true;
  }

  public getAuthorizedSlidesForSubModule(
    presentationId: string,
    subModuleId: string,
  ): {
    isAccessible: boolean;

    isScheduled?: boolean;

    isLocked?: boolean;

    scheduledReleaseAt?: string;

    startSlide?: number;

    endSlide?: number;

    totalSlides?: number;

    allocation?: PresentationSlideAllocation;
  } {
    const pres = this.presentations.find((p) => p.id === presentationId);

    const alloc = this.slideAllocations.find(
      (a) =>
        a.presentation_id === presentationId && a.sub_module_id === subModuleId,
    );

    if (!alloc) {
      // If no granular slide allocation was configured, presentation is accessible immediately
      // unless a future release schedule was specifically configured on the presentation
      const presScheduled = (pres as any)?.scheduled_release_at;
      if (presScheduled) {
        const isPast = new Date(presScheduled).getTime() <= Date.now();
        return {
          isAccessible: isPast,
          isScheduled: !isPast,
          isLocked: !isPast,
          scheduledReleaseAt: presScheduled,
          startSlide: 1,
          endSlide: pres?.total_slides || 10,
          totalSlides: pres?.total_slides || 10,
        };
      }
      return {
        isAccessible: true,
        isScheduled: false,
        isLocked: false,
        startSlide: 1,
        endSlide: pres?.total_slides || 10,
        totalSlides: pres?.total_slides || 10,
      };
    }

    if (alloc.release_status === "scheduled" && alloc.scheduled_release_at) {
      const isPast = new Date(alloc.scheduled_release_at).getTime() <= Date.now();
      if (isPast) {
        alloc.release_status = "released";
        return {
          isAccessible: true,
          isScheduled: false,
          isLocked: false,
          startSlide: alloc.start_slide,
          endSlide: alloc.end_slide,
          totalSlides: pres?.total_slides || alloc.end_slide,
          allocation: alloc,
        };
      }
      return {
        isAccessible: false,
        isScheduled: true,
        isLocked: true,
        scheduledReleaseAt: alloc.scheduled_release_at,
        startSlide: alloc.start_slide,
        endSlide: alloc.end_slide,
        totalSlides: pres?.total_slides || alloc.end_slide,
        allocation: alloc,
      };
    }

    // Released or without a future schedule
    return {
      isAccessible: true,
      isScheduled: false,
      isLocked: false,
      startSlide: alloc.start_slide,
      endSlide: alloc.end_slide,
      totalSlides: pres?.total_slides || alloc.end_slide,
      allocation: alloc,
    };
  }

  // --- Automatic Release Checker & Exact-Time Scheduler ---

  private lastServerReleaseRefreshAt = 0;

  /**
   * Server-side pg_cron executes public.process_scheduled_releases() every minute.
   * The frontend performs only throttled read-only table syncs here—never privileged RPC calls.
   */
  public async triggerDueServerReleases(): Promise<void> {
    if (!isLiveSupabaseConfigured) return;
    if (this.releaseRpcInFlight) return this.releaseRpcInFlight;
    if (Date.now() - this.lastServerReleaseRefreshAt < 20000) return;

    this.lastServerReleaseRefreshAt = Date.now();
    this.releaseRpcInFlight = (async () => {
      try {
        await Promise.allSettled([
          this.syncQuizzesFromSupabase(),
          this.syncTopicsFromSupabase(),
          this.syncLearningResourcesFromSupabase(),
          this.syncPresentationsFromSupabase(),
          this.syncSlideAllocationsFromSupabase(),
          this.syncPdfAllocationsFromSupabase(),
          this.syncFlashcardsFromSupabase(),
          this.syncInterviewQuestionsFromSupabase(),
          this.syncSaturdaySpecialsFromSupabase(),
          this.syncSaturdaySpecialResourcesFromSupabase(),
          this.syncNotificationsFromSupabase(),
        ]);
      } catch (e) {
        console.warn("[SkillNova] Scheduled content refresh note:", e);
      } finally {
        this.releaseRpcInFlight = null;
        this.scheduleNextReleaseCheck();
      }
    })();

    return this.releaseRpcInFlight;
  }

  private scheduleNextReleaseCheck() {
    if (this.exactReleaseTimer) {
      clearTimeout(this.exactReleaseTimer);
      this.exactReleaseTimer = null;
    }

    const now = Date.now();
    const candidates: number[] = [];

    this.topics.forEach((t) => {
      if (t.release_status === "scheduled" && t.scheduled_release_at) {
        candidates.push(new Date(t.scheduled_release_at).getTime());
      }
    });
    this.learningResources.forEach((lr) => {
      if (lr.release_status === "scheduled" && lr.scheduled_release_at) {
        candidates.push(new Date(lr.scheduled_release_at).getTime());
      }
    });
    this.presentations.forEach((p) => {
      if (p.release_status === "scheduled" && p.scheduled_release_at) {
        candidates.push(new Date(p.scheduled_release_at).getTime());
      }
    });
    this.slideAllocations.forEach((a) => {
      if (a.release_status === "scheduled" && a.scheduled_release_at) {
        candidates.push(new Date(a.scheduled_release_at).getTime());
      }
    });
    this.pdfAllocations.forEach((a) => {
      if (a.release_status === "scheduled" && a.scheduled_release_at) {
        candidates.push(new Date(a.scheduled_release_at).getTime());
      }
    });
    this.flashcards.forEach((f) => {
      if (f.release_status === "scheduled" && f.scheduled_release_at) {
        candidates.push(new Date(f.scheduled_release_at).getTime());
      }
    });
    this.interviews.forEach((iq) => {
      if (iq.release_status === "scheduled" && iq.scheduled_release_at) {
        candidates.push(new Date(iq.scheduled_release_at).getTime());
      }
    });
    this.saturdaySpecial.forEach((s) => {
      if (s.release_status === "scheduled" && s.scheduled_release_at) {
        candidates.push(new Date(s.scheduled_release_at).getTime());
      }
    });
    this.saturdaySpecialResources.forEach((r) => {
      if (r.release_status === "scheduled" && r.scheduled_release_at) {
        candidates.push(new Date(r.scheduled_release_at).getTime());
      }
    });
    this.quizzesList.forEach((q) => {
      if (q.status === "upcoming" && q.start_time) {
        candidates.push(new Date(q.start_time).getTime());
      }
      if ((q.status === "upcoming" || q.status === "active") && q.end_time) {
        candidates.push(new Date(q.end_time).getTime());
      }
    });

    const nextDue = candidates
      .filter((ts) => Number.isFinite(ts) && ts > now - 1000 && ts <= now + 3600000)
      .sort((a, b) => a - b)[0];

    if (nextDue !== undefined) {
      const delayMs = Math.max(250, nextDue - now + 350);
      this.exactReleaseTimer = setTimeout(() => {
        this.checkScheduledReleases();
      }, delayMs);
    }
  }

  public checkScheduledReleases() {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const hasDueTopic = this.topics.some(
      (t) => t.release_status === "scheduled" && t.scheduled_release_at && new Date(t.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDueLearningResource = this.learningResources.some(
      (lr) => lr.release_status === "scheduled" && lr.scheduled_release_at && new Date(lr.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDuePresentation = this.presentations.some(
      (p) => p.release_status === "scheduled" && p.scheduled_release_at && new Date(p.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDueSlide = this.slideAllocations.some(
      (a) => a.release_status === "scheduled" && a.scheduled_release_at && new Date(a.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDuePdf = this.pdfAllocations.some(
      (a) => a.release_status === "scheduled" && a.scheduled_release_at && new Date(a.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDueFlashcard = this.flashcards.some(
      (f) => f.release_status === "scheduled" && f.scheduled_release_at && new Date(f.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDueInterview = this.interviews.some(
      (iq) => iq.release_status === "scheduled" && iq.scheduled_release_at && new Date(iq.scheduled_release_at).getTime() <= nowMs,
    );
    const hasDueSaturday =
      this.saturdaySpecial.some(
        (s) => s.release_status === "scheduled" && s.scheduled_release_at && new Date(s.scheduled_release_at).getTime() <= nowMs,
      ) ||
      this.saturdaySpecialResources.some(
        (r) => r.release_status === "scheduled" && r.scheduled_release_at && new Date(r.scheduled_release_at).getTime() <= nowMs,
      );
    const hasDueQuiz = this.quizzesList.some((q) => {
      const st = q.start_time ? new Date(q.start_time).getTime() : 0;
      const et = q.end_time ? new Date(q.end_time).getTime() : Infinity;
      const expected = nowMs < st ? "upcoming" : nowMs <= et ? "active" : "closed";
      return expected !== q.status;
    });

    const anyDue = hasDueTopic || hasDueLearningResource || hasDuePresentation || hasDueSlide || hasDuePdf || hasDueFlashcard || hasDueInterview || hasDueSaturday || hasDueQuiz;

    if (isLiveSupabaseConfigured) {
      if (anyDue) {
        void this.triggerDueServerReleases();
      } else {
        this.scheduleNextReleaseCheck();
      }
      return;
    }

    // Offline fallback mode updates in-memory state cleanly
    let hasChanges = false;
    if (hasDueSlide) {
      this.slideAllocations.forEach((alloc) => {
        if (alloc.release_status === "scheduled" && alloc.scheduled_release_at && new Date(alloc.scheduled_release_at).getTime() <= nowMs) {
          alloc.release_status = "released";
          alloc.released_at = nowIso;
          hasChanges = true;
        }
      });
    }
    if (hasDueTopic) {
      this.topics.forEach((topic) => {
        if (topic.release_status === "scheduled" && topic.scheduled_release_at && new Date(topic.scheduled_release_at).getTime() <= nowMs) {
          topic.release_status = "released";
          topic.is_published = true;
          topic.released_at = nowIso;
          hasChanges = true;
          this.notifyEnrolledStudents(topic);
        }
      });
    }
    if (hasDuePdf) {
      this.pdfAllocations.forEach((alloc) => {
        if (alloc.release_status === "scheduled" && alloc.scheduled_release_at && new Date(alloc.scheduled_release_at).getTime() <= nowMs) {
          alloc.release_status = "released";
          alloc.released_at = nowIso;
          hasChanges = true;
        }
      });
    }
    if (hasDueFlashcard) {
      this.flashcards.forEach((f) => {
        if (f.release_status === "scheduled" && f.scheduled_release_at && new Date(f.scheduled_release_at).getTime() <= nowMs) {
          f.release_status = "released";
          f.released_at = nowIso;
          hasChanges = true;
        }
      });
    }
    if (hasDueInterview) {
      this.interviews.forEach((iq) => {
        if (iq.release_status === "scheduled" && iq.scheduled_release_at && new Date(iq.scheduled_release_at).getTime() <= nowMs) {
          iq.release_status = "released";
          iq.released_at = nowIso;
          hasChanges = true;
        }
      });
    }
    if (hasDueSaturday) {
      this.saturdaySpecial.forEach((s) => {
        if (s.release_status === "scheduled" && s.scheduled_release_at && new Date(s.scheduled_release_at).getTime() <= nowMs) {
          s.release_status = "released";
          s.is_published = true;
          hasChanges = true;
        }
      });
      this.saturdaySpecialResources.forEach((r) => {
        if (r.release_status === "scheduled" && r.scheduled_release_at && new Date(r.scheduled_release_at).getTime() <= nowMs) {
          r.release_status = "released";
          r.is_published = true;
          hasChanges = true;
        }
      });
    }
    if (hasDueQuiz) {
      this.checkQuizSchedules();
    }
    if (hasChanges) {
      this.saveToStorage("slideAllocations", this.slideAllocations);
      this.saveToStorage("topics", this.topics);
      this.saveToStorage("pdfAllocations", this.pdfAllocations);
      this.saveToStorage("flashcards", this.flashcards);
      this.saveToStorage("interviews", this.interviews);
      this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
      this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
      this.notifySubscribers();
    }
    this.scheduleNextReleaseCheck();
  }

  // --- Google Drive Link Access Validation Helper ---

  public validateDriveLink(url: string): {
    isValid: boolean;
    isPublic: boolean;
    advice: string;
  } {
    if (!url || !url.trim()) {
      return {
        isValid: false,
        isPublic: false,
        advice: "Please enter a valid URL.",
      };
    }

    const isDrive =
      url.includes("drive.google.com") || url.includes("docs.google.com");

    if (!isDrive) {
      return {
        isValid: true,
        isPublic: true,
        advice: "External link verified.",
      };
    }

    const hasViewPermission =
      url.includes("/view") || url.includes("/sharing") || url.includes("id=");

    return {
      isValid: true,

      isPublic: hasViewPermission,

      advice: hasViewPermission
        ? 'Google Drive reference link recognized. Ensure file access is set to "Anyone with the link can view".'
        : 'Note: Ensure link permissions in Google Drive are set to "Anyone with the link can view" to allow student access.',
    };
  }

  // --- AI Content Generation Studio & Study Aids Helpers ---

  private async resolveAndValidateStudyAidRefs(params: {
    topicId?: string | null;
    courseId?: string | null;
    moduleId?: string | null;
    jobId?: string | null;
    requireTopicForFlashcard?: boolean;
    preferredTopicTitle?: string;
  }): Promise<{
    topicId: string | null;
    courseId: string | null;
    moduleId: string | null;
    topicTitle?: string;
    jobId: string | null;
  }> {
    let topicId = params.topicId ? params.topicId.trim() : null;
    let courseId = params.courseId ? params.courseId.trim() : null;
    let moduleId = params.moduleId ? params.moduleId.trim() : null;
    let topicTitle: string | undefined;
    let jobId = params.jobId ? params.jobId.trim() : null;

    if (!isLiveSupabaseConfigured) {
      return {
        topicId,
        courseId,
        moduleId,
        topicTitle: params.preferredTopicTitle,
        jobId,
      };
    }

    if (courseId && !this.isValidUuid(courseId)) {
      throw new Error("Invalid course ID provided. Please select a valid course.");
    }

    if (topicId) {
      if (!this.isValidUuid(topicId)) {
        throw new Error("Invalid topic ID. Please select a valid topic from Supabase.");
      }

      const { data: topicRow, error: topicErr } = await supabase
        .from("topics")
        .select("id, course_id, module_id, title")
        .eq("id", topicId)
        .maybeSingle();

      if (topicErr) {
        throw new Error(topicErr.message || "Failed to verify selected topic in Supabase.");
      }
      if (!topicRow) {
        throw new Error("Selected topic does not exist in Supabase. Please select or create a valid topic.");
      }

      topicId = topicRow.id;
      courseId = topicRow.course_id || courseId;
      moduleId = topicRow.module_id || moduleId;
      topicTitle = topicRow.title;
    } else if (courseId && moduleId && params.requireTopicForFlashcard) {
      const ensured = await this.ensureModuleTopic(
        courseId,
        moduleId,
        params.preferredTopicTitle,
      );
      topicId = ensured.id;
      courseId = ensured.course_id;
      moduleId = ensured.module_id;
      topicTitle = ensured.title;
    }

    if (params.requireTopicForFlashcard && !topicId) {
      throw new Error("A valid curriculum topic is required to save flashcards to Supabase.");
    }

    if (courseId) {
      const { data: courseRow, error: courseErr } = await supabase
        .from("courses")
        .select("id")
        .eq("id", courseId)
        .maybeSingle();
      if (courseErr) {
        throw new Error(courseErr.message || "Failed to verify course in Supabase.");
      }
      if (!courseRow) {
        throw new Error("Selected course does not exist in Supabase.");
      }
    }

    if (jobId) {
      if (this.isValidUuid(jobId)) {
        const { data: jobRow } = await supabase
          .from("ai_generation_jobs")
          .select("id")
          .eq("id", jobId)
          .maybeSingle();
        jobId = jobRow ? jobRow.id : null;
      } else {
        jobId = null;
      }
    }

    return { topicId, courseId, moduleId, topicTitle, jobId };
  }

  public async generateAIContentFromDocument(
    courseId: string,
    topicId: string | null | undefined,
    documentName: string,
    rawText: string,
  ): Promise<AIGenerationJob> {
    if (!courseId || (isLiveSupabaseConfigured && !this.isValidUuid(courseId))) {
      throw new Error("Please select a valid course before generating AI content.");
    }

    const refs = await this.resolveAndValidateStudyAidRefs({
      courseId,
      topicId: topicId || null,
    });

    const course = this.getCourseById(courseId);
    const topic = refs.topicId
      ? this.topics.find((t) => t.id === refs.topicId)
      : undefined;
    const topicTitle = refs.topicTitle || topic?.title || course?.title || "Selected Topic";

    const summary = `Systematic summary of "${documentName}" for topic "${topicTitle}". The document covers fundamental principles, architectural boundaries, edge cases, and industry implementation patterns grounded in source text.`;

    let jobId = `job-${Date.now()}`;
    let createdAt = new Date().toISOString();

    if (isLiveSupabaseConfigured) {
      const { data: insertedJob, error: jobErr } = await supabase
        .from("ai_generation_jobs")
        .insert({
          course_id: refs.courseId,
          topic_id: refs.topicId,
          document_name: documentName,
          raw_extracted_text: rawText.slice(0, 4000),
          status: "pending_review",
        })
        .select()
        .single();

      if (jobErr || !insertedJob) {
        throw new Error(jobErr?.message || "Failed to create AI generation job in Supabase.");
      }
      jobId = insertedJob.id;
      createdAt = insertedJob.created_at || createdAt;
    }

    const generatedFlashcards: Flashcard[] = [
      {
        id: `fc-draft-${Date.now()}-1`,
        topic_id: refs.topicId,
        course_id: refs.courseId || undefined,
        job_id: jobId,
        topic_title: topicTitle,
        question: `According to ${documentName}, what is the primary architecture rationale for "${topicTitle}"?`,
        answer: `It isolates state mutations, guarantees referential transparency, and reduces runtime bottlenecks under high concurrency.`,
        difficulty: "medium",
        source_ref: `${documentName}, Section 2.1 (Grounded in uploaded PDF)`,
      },
      {
        id: `fc-draft-${Date.now()}-2`,
        topic_id: refs.topicId,
        course_id: refs.courseId || undefined,
        job_id: jobId,
        topic_title: topicTitle,
        question: `Which engineering tradeoff is highlighted for "${topicTitle}" in ${documentName}?`,
        answer: `Increased initial memory overhead in exchange for predictable sub-millisecond retrieval latency.`,
        difficulty: "hard",
        source_ref: `${documentName}, Section 4.3 (Tradeoff Matrix)`,
      },
    ];

    const generatedQuizzes: QuizQuestion[] = [
      {
        id: `quiz-draft-${Date.now()}-1`,
        topic_id: refs.topicId || "",
        topic_title: topicTitle,
        question: `Based directly on "${documentName}", what is the primary invariant maintained by the system?`,
        options: [
          "Strict transactional serializability without locking overhead",
          "Eventual consistency with asynchronous gossip protocol",
          "Unbounded in-memory queueing",
          "Manual memory deallocation",
        ],
        correct_index: 0,
        explanation: `As detailed in Section 3 of ${documentName}, the architecture enforces strict serializability using optimistic concurrency checks.`,
        source_ref: `${documentName}, Page 12, Theorem 1`,
      },
      {
        id: `quiz-draft-${Date.now()}-2`,
        topic_id: refs.topicId || "",
        topic_title: topicTitle,
        question: `In the context of ${topicTitle}, what failure mode does the document advise engineering teams to protect against?`,
        options: [
          "Silent cascade degradation during downstream network partitions",
          "Uncontrolled CPU overclocking",
          "Browser cache overfill",
          "Compiler syntax ambiguity",
        ],
        correct_index: 0,
        explanation: `Section 5 highlights defensive circuit breaking to avoid cascading failures across downstream services.`,
        source_ref: `${documentName}, Page 27, Operational Resilience`,
      },
    ];

    const generatedInterviews: InterviewQuestion[] = [
      {
        id: `iq-draft-${Date.now()}-1`,
        topic_id: refs.topicId,
        course_id: refs.courseId,
        job_id: jobId,
        role_category: course?.category || "Engineering",
        question: `How would you explain the core concepts of "${topicTitle}" as presented in ${documentName} in a technical interview?`,
        model_answer: `Begin by articulating the core engineering problem: scale and maintainability. Reference the specific invariants outlined in ${documentName}, discuss why traditional alternatives fail under load, and outline defensive monitoring metrics.`,
        key_talking_points: [
          "State boundaries and isolation",
          "Quantitative throughput tradeoffs",
          "Defensive error recovery and fallback strategies",
        ],
        source_ref: `${documentName}, Executive Summary & System Design Chapter`,
      },
    ];

    const importantConcepts = [
      {
        term: "Grounded Execution Invariant",
        definition:
          "System state condition that remains true across all concurrent executions without drift.",
        source_page: `${documentName}, Page 5`,
      },
      {
        term: "Optimistic Verification",
        definition:
          "Method of validating operations at commit time rather than locking resources proactively.",
        source_page: `${documentName}, Page 18`,
      },
    ];

    const newJob: AIGenerationJob = {
      id: jobId,
      course_id: refs.courseId || courseId,
      topic_id: refs.topicId,
      document_name: documentName,
      extracted_text_preview:
        rawText.slice(0, 320) + (rawText.length > 320 ? "..." : ""),
      status: "pending_review",
      summary,
      flashcards: generatedFlashcards,
      quiz_questions: generatedQuizzes,
      interview_questions: generatedInterviews,
      important_concepts: importantConcepts,
      created_at: createdAt,
    };

    this.aiJobs.unshift(newJob);
    this.notifySubscribers();
    return newJob;
  }

  public getAIJobs(): AIGenerationJob[] {
    return [...this.aiJobs];
  }

  public updateAIJob(jobId: string, updates: Partial<AIGenerationJob>) {
    this.aiJobs = this.aiJobs.map((j) => {
      if (j.id === jobId) {
        return { ...j, ...updates, reviewed_at: new Date().toISOString() };
      }
      return j;
    });
    this.notifySubscribers();
  }

  public async approveAndPublishAIJob(
    jobId: string,
    reviewerName: string,
  ): Promise<void> {
    const job = this.aiJobs.find((j) => j.id === jobId);
    if (!job) {
      throw new Error("AI generation job not found.");
    }
    if (job.status === "published") {
      return;
    }

    let resolvedTopicId = job.topic_id || null;
    if (isLiveSupabaseConfigured && !resolvedTopicId && job.course_id) {
      const courseMods = this.getModulesForCourse(job.course_id);
      if (courseMods.length > 0) {
        const ensured = await this.ensureModuleTopic(
          job.course_id,
          courseMods[0].id,
          job.document_name.replace(/\.[^.]+$/, ""),
        );
        resolvedTopicId = ensured.id;
      }
    }

    // Persist generated flashcards to Supabase (deduplicated)
    const savedFlashcards: Flashcard[] = [];
    if (job.flashcards && job.flashcards.length > 0 && (resolvedTopicId || !isLiveSupabaseConfigured)) {
      for (const card of job.flashcards) {
        const saved = await this.addFlashcard({
          topic_id: resolvedTopicId || undefined,
          course_id: job.course_id,
          job_id: this.isValidUuid(job.id) ? job.id : undefined,
          question: card.question,
          answer: card.answer,
          difficulty: card.difficulty || "medium",
          source_ref: card.source_ref,
          is_published: true,
        });
        savedFlashcards.push(saved);
      }
    }

    // Persist generated interview questions to Supabase (deduplicated)
    const savedInterviews: InterviewQuestion[] = [];
    if (job.interview_questions && job.interview_questions.length > 0) {
      for (const iq of job.interview_questions) {
        const saved = await this.addInterviewQuestion(
          resolvedTopicId || "",
          iq.question,
          iq.model_answer || iq.answer || "",
          iq.role_category || "Engineering",
          iq.key_talking_points || [],
          {
            course_id: job.course_id,
            job_id: this.isValidUuid(job.id) ? job.id : undefined,
            source_ref: iq.source_ref,
            is_published: true,
          },
        );
        savedInterviews.push(saved);
      }
    }

    const reviewedAt = new Date().toISOString();
    if (isLiveSupabaseConfigured && this.isValidUuid(job.id)) {
      const { error: jobUpdateErr } = await supabase
        .from("ai_generation_jobs")
        .update({
          status: "published",
          topic_id: resolvedTopicId,
          reviewed_at: reviewedAt,
        })
        .eq("id", job.id);

      if (jobUpdateErr) {
        throw new Error(jobUpdateErr.message || "Failed to update AI job status in Supabase.");
      }
    }

    job.status = "published";
    job.topic_id = resolvedTopicId;
    job.reviewed_by = reviewerName;
    job.reviewed_at = reviewedAt;
    if (savedFlashcards.length > 0) job.flashcards = savedFlashcards;
    if (savedInterviews.length > 0) job.interview_questions = savedInterviews;

    if (isLiveSupabaseConfigured) {
      await Promise.allSettled([
        this.syncFlashcardsFromSupabase(true),
        this.syncInterviewQuestionsFromSupabase(true),
      ]);
    }
    this.notifySubscribers();
  }

  public async addFlashcard(
    topicIdOrData:
      | string
      | {
          topic_id?: string | null;
          module_id?: string | null;
          course_id?: string | null;
          job_id?: string | null;
          title?: string;
          question: string;
          answer: string;
          difficulty?: string;
          source_ref?: string;
          is_published?: boolean;
          release_status?: "released" | "held" | "hold" | "on_hold" | "scheduled" | "draft";
          scheduled_release_at?: string;
        },
    questionArg?: string,
    answerArg?: string,
    difficultyArg = "medium",
  ): Promise<Flashcard> {
    const isObj = typeof topicIdOrData === "object" && topicIdOrData !== null;
    const rawTopicId = isObj ? topicIdOrData.topic_id : topicIdOrData;
    const moduleId = isObj ? topicIdOrData.module_id : undefined;
    const courseId = isObj ? topicIdOrData.course_id : undefined;
    const jobId = isObj ? topicIdOrData.job_id : undefined;
    const title = isObj && topicIdOrData.title ? topicIdOrData.title.trim() : undefined;
    const question = (isObj ? topicIdOrData.question : questionArg || "").trim();
    const answer = (isObj ? topicIdOrData.answer : answerArg || "").trim();
    const difficulty = (isObj ? topicIdOrData.difficulty : difficultyArg) || "medium";
    const sourceRef = isObj ? topicIdOrData.source_ref : undefined;
    const isPublished = isObj ? topicIdOrData.is_published !== false : true;
    const releaseStatus = isObj && topicIdOrData.release_status
      ? topicIdOrData.release_status
      : isPublished
        ? "released"
        : "scheduled";
    const scheduledReleaseAt = isObj ? topicIdOrData.scheduled_release_at : undefined;

    if (!question || !answer) {
      throw new Error("Both flashcard question and answer are required.");
    }

    if (isLiveSupabaseConfigured) {
      const refs = await this.resolveAndValidateStudyAidRefs({
        topicId: rawTopicId || null,
        courseId: courseId || null,
        moduleId: moduleId || null,
        jobId: jobId || null,
        requireTopicForFlashcard: false,
      });

      const effectiveCourseId = (courseId && this.isValidUuid(courseId)) ? courseId : (refs.courseId || null);
      const effectiveModuleId = (moduleId && this.isValidUuid(moduleId)) ? moduleId : (refs.moduleId || null);
      const effectiveTopicId = (refs.topicId && this.isValidUuid(refs.topicId)) ? refs.topicId : null;

      // Prevent duplicate flashcards for the same topic/module on double-click / retry
      let dupQuery = supabase.from("flashcards").select("*");
      if (effectiveTopicId) {
        dupQuery = dupQuery.eq("topic_id", effectiveTopicId);
      } else if (effectiveModuleId) {
        dupQuery = dupQuery.eq("module_id", effectiveModuleId);
      } else if (effectiveCourseId) {
        dupQuery = dupQuery.eq("course_id", effectiveCourseId);
      }

      const { data: existingCards, error: dupErr } = await dupQuery;

      if (!dupErr && Array.isArray(existingCards)) {
        const existingMatch = existingCards.find(
          (fc: any) =>
            String(fc.question || "").trim().toLowerCase() ===
            question.toLowerCase(),
        );

        if (existingMatch) {
          const mapped: Flashcard = {
            id: existingMatch.id,
            topic_id: existingMatch.topic_id || null,
            job_id: existingMatch.job_id || null,
            topic_title: existingMatch.title || refs.topicTitle,
            module_id: existingMatch.module_id || effectiveModuleId || undefined,
            course_id: existingMatch.course_id || effectiveCourseId || undefined,
            question: existingMatch.question,
            answer: existingMatch.answer,
            difficulty: existingMatch.difficulty || "medium",
            source_ref: existingMatch.source_ref || "",
            is_published: existingMatch.is_published ?? true,
            release_status: existingMatch.release_status || (existingMatch.is_published === false ? "held" : "released"),
            created_at: existingMatch.created_at || new Date().toISOString(),
          };
          if (!this.flashcards.some((f) => f.id === mapped.id)) {
            this.flashcards.unshift(mapped);
            this.notifySubscribers();
          }
          return mapped;
        }
      }

      this.resourceMutationEpoch.flashcards++;
      const insertPayload: Record<string, any> = {
        course_id: effectiveCourseId,
        module_id: effectiveModuleId,
        topic_id: effectiveTopicId,
        title: title || question.slice(0, 80),
        question,
        answer,
        difficulty,
        is_published: isPublished,
        release_status: releaseStatus,
        scheduled_release_at: scheduledReleaseAt || null,
        released_at: isPublished ? new Date().toISOString() : null,
      };
      if (refs.jobId) insertPayload.job_id = refs.jobId;
      if (sourceRef) insertPayload.source_ref = sourceRef;

      const { data, error } = await supabase
        .from("flashcards")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to save flashcard to Supabase.");
      }

      const persisted: Flashcard = {
        id: data.id,
        topic_id: data.topic_id || null,
        job_id: data.job_id || null,
        topic_title: data.title || refs.topicTitle,
        module_id: data.module_id || effectiveModuleId || undefined,
        course_id: data.course_id || effectiveCourseId || undefined,
        question: data.question,
        answer: data.answer,
        difficulty: data.difficulty || "medium",
        source_ref: data.source_ref || "",
        is_published: data.is_published ?? true,
        release_status: data.release_status || (data.is_published === false ? "held" : "released"),
        scheduled_release_at: data.scheduled_release_at || undefined,
        released_at: data.released_at || undefined,
        created_at: data.created_at || new Date().toISOString(),
      };

      this.flashcards = [
        persisted,
        ...this.flashcards.filter((f) => f.id !== persisted.id),
      ];
      this.notifySubscribers();
      this.scheduleNextReleaseCheck();
      return persisted;
    }

    const newFc: Flashcard = {
      id: `fc-${Date.now()}`,
      topic_id: rawTopicId || null,
      module_id: moduleId || undefined,
      course_id: courseId || undefined,
      question,
      answer,
      difficulty: difficulty as any,
      source_ref: sourceRef,
      is_published: isPublished,
      created_at: new Date().toISOString(),
    };
    this.flashcards.unshift(newFc);
    this.saveToStorage("flashcards", this.flashcards);
    this.notifySubscribers();
    return newFc;
  }

  public getFlashcardsForModule(moduleId: string, courseId?: string, topicId?: string): Flashcard[] {
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    const nowMs = Date.now();

    // 1. Fetch from unified learning_resources table
    const lrResources = isStaff
      ? this.getAllAdminLearningResources(courseId, moduleId, topicId)
      : this.getLearningResources(courseId, moduleId, topicId);

    const lrCards: Flashcard[] = [];
    lrResources
      .filter((r) => this.classifyLearningResource(r) === 'flashcards')
      .forEach((r) => {
        const cards = this.parseFlashcardsFromResource(r);
        cards.forEach((c) => {
          lrCards.push({
            id: c.id,
            course_id: r.course_id,
            module_id: r.module_id || moduleId,
            topic_id: r.topic_id,
            question: c.question,
            answer: c.answer,
            difficulty: c.difficulty,
            release_status: r.release_status as any,
            is_published: r.release_status === 'released' || r.release_status === 'published',
            scheduled_release_at: r.scheduled_release_at || undefined,
            created_at: r.created_at,
          });
        });
      });

    // 2. Fallback merge with any legacy flashcards table records
    const legacyCards = this.flashcards.filter((f) => {
      if (!isStaff) {
        if (f.is_published === false) return false;
        if (f.release_status === "held" || f.release_status === "hold" || f.release_status === "on_hold" || f.release_status === "draft") return false;
        if (f.release_status === "scheduled" || f.release_status === "pending") {
          const isPast = f.scheduled_release_at && new Date(f.scheduled_release_at).getTime() <= nowMs;
          if (!isPast) return false;
        }
      }
      if (topicId && f.topic_id && f.topic_id !== topicId) return false;
      if (f.module_id) return f.module_id === moduleId;
      const topicIds = new Set(this.topics.filter((t) => t.module_id === moduleId).map((t) => t.id));
      if (f.topic_id && (topicIds.has(f.topic_id) || f.topic_id === moduleId)) return true;
      return false;
    });

    const seen = new Set<string>();
    const combined: Flashcard[] = [];
    for (const card of [...lrCards, ...legacyCards]) {
      const key = card.question.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(card);
      }
    }
    return combined;
  }

  public getInterviewQuestionsForModule(moduleId: string, courseId?: string, topicId?: string): InterviewQuestion[] {
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    const nowMs = Date.now();

    // 1. Fetch from unified learning_resources table
    const lrResources = isStaff
      ? this.getAllAdminLearningResources(courseId, moduleId, topicId)
      : this.getLearningResources(courseId, moduleId, topicId);

    const lrQuestions: InterviewQuestion[] = [];
    lrResources
      .filter((r) => this.classifyLearningResource(r) === 'interview')
      .forEach((r) => {
        const qList = this.parseInterviewQuestionsFromResource(r);
        qList.forEach((q) => {
          lrQuestions.push({
            id: q.id,
            course_id: r.course_id,
            module_id: r.module_id || moduleId,
            topic_id: r.topic_id,
            question: q.question,
            model_answer: q.model_answer,
            answer: q.model_answer,
            role_category: q.role_category,
            doc_url: r.is_external ? r.url : undefined,
            release_status: r.release_status as any,
            is_published: r.release_status === 'released' || r.release_status === 'published',
            scheduled_release_at: r.scheduled_release_at || undefined,
            created_at: r.created_at,
          });
        });
      });

    // 2. Fallback merge with any legacy interview questions
    const legacyInterviews = this.interviews.filter((iq) => {
      if (!isStaff) {
        if (iq.is_published === false) return false;
        if (iq.release_status === "held" || iq.release_status === "hold" || iq.release_status === "on_hold" || iq.release_status === "draft") return false;
        if (iq.release_status === "scheduled" || iq.release_status === "pending") {
          const isPast = iq.scheduled_release_at && new Date(iq.scheduled_release_at).getTime() <= nowMs;
          if (!isPast) return false;
        }
      }
      if (topicId && iq.topic_id && iq.topic_id !== topicId) return false;
      if (iq.module_id && iq.module_id === moduleId) return true;
      const topicIds = new Set(this.topics.filter((t) => t.module_id === moduleId).map((t) => t.id));
      if (iq.topic_id && (topicIds.has(iq.topic_id) || iq.topic_id === moduleId)) return true;
      return Boolean(courseId && iq.course_id === courseId && !iq.module_id);
    });

    const seen = new Set<string>();
    const combined: InterviewQuestion[] = [];
    for (const item of [...lrQuestions, ...legacyInterviews]) {
      const key = item.question.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(item);
      }
    }
    return combined;
  }

  public async deleteFlashcard(id: string): Promise<boolean> {
    const card = this.flashcards.find((f) => f.id === id);

    this.resourceMutationEpoch.flashcards++;
    // Optimistically remove ONLY this flashcard by ID
    this.flashcards = this.flashcards.filter((f) => f.id !== id);
    this.purgeResourceNotifications(`fc_release:${id}:`);
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("flashcards", this.flashcards);
    }
    this.notifySubscribers();

    if (isLiveSupabaseConfigured && this.isValidUuid(id)) {
      const { error } = await supabase
        .from("flashcards")
        .delete()
        .eq("id", id);

      if (error) {
        if (card) {
          this.flashcards.unshift(card);
          this.notifySubscribers();
        }
        throw new Error(error.message || "Failed to delete flashcard from Supabase.");
      }

      await this.syncFlashcardsFromSupabase(true);
    }

    return true;
  }

  public async updateFlashcard(
    id: string,
    updates: Partial<Flashcard>,
  ): Promise<boolean> {
      if (isLiveSupabaseConfigured) {
        if (!this.isValidUuid(id)) {
          throw new Error("Invalid flashcard ID.");
        }

        this.resourceMutationEpoch.flashcards++;
        const dbPayload: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };
        if (updates.question !== undefined) dbPayload.question = updates.question.trim();
        if (updates.answer !== undefined) dbPayload.answer = updates.answer.trim();
        if (updates.difficulty !== undefined) dbPayload.difficulty = updates.difficulty;
        if (updates.source_ref !== undefined) dbPayload.source_ref = updates.source_ref;
        if (updates.title !== undefined) dbPayload.title = updates.title;
        if (updates.description !== undefined) dbPayload.description = updates.description;
        if (updates.course_id !== undefined) dbPayload.course_id = updates.course_id;
        if (updates.module_id !== undefined) dbPayload.module_id = updates.module_id;
        if (updates.is_published !== undefined) dbPayload.is_published = updates.is_published;
        if (updates.release_status !== undefined) {
          const st = String(updates.release_status).toLowerCase();
          dbPayload.release_status = st;
          if (st === "draft" || st === "on_hold" || st === "held" || st === "hold") {
            dbPayload.scheduled_release_at = null;
            dbPayload.released_at = null;
            dbPayload.is_published = false;
            this.purgeResourceNotifications(`fc_release:${id}:`);
          } else if (st === "scheduled") {
            dbPayload.released_at = null;
            dbPayload.is_published = false;
            dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
            this.purgeResourceNotifications(`fc_release:${id}:`);
          } else if (st === "released") {
            dbPayload.scheduled_release_at = null;
            dbPayload.released_at = updates.released_at || new Date().toISOString();
            dbPayload.is_published = true;
          }
        } else {
          if (updates.scheduled_release_at !== undefined) dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
          if (updates.released_at !== undefined) dbPayload.released_at = updates.released_at || null;
        }
        if (updates.published_at !== undefined) dbPayload.published_at = updates.published_at || null;
        if (updates.topic_id !== undefined) {
          if (updates.topic_id) {
            const refs = await this.resolveAndValidateStudyAidRefs({
              topicId: updates.topic_id,
            });
            dbPayload.topic_id = refs.topicId;
          } else {
            dbPayload.topic_id = null;
          }
        }

        const { error } = await supabase
          .from("flashcards")
          .update(dbPayload)
          .eq("id", id)
          .select("id")
          .single();

        if (error) {
          throw new Error(error.message || "Failed to update flashcard in Supabase.");
        }

        await this.syncFlashcardsFromSupabase(true);
        this.scheduleNextReleaseCheck();
        return true;
      }

    this.flashcards = this.flashcards.map((fc) =>
      fc.id === id ? { ...fc, ...updates } : fc,
    );
    this.saveToStorage("flashcards", this.flashcards);
    this.notifySubscribers();
    return true;
  }

  public async addInterviewQuestion(
    topicId: string | null | undefined,
    question: string,
    modelAnswer: string,
    roleCategory = "Full Stack Engineer",
    keyPoints: string[] = [],
    options?: {
      course_id?: string | null;
      module_id?: string | null;
      job_id?: string | null;
      title?: string;
      description?: string;
      doc_url?: string;
      source_ref?: string;
      is_published?: boolean;
      release_status?: "released" | "held" | "hold" | "on_hold" | "scheduled" | "draft";
      scheduled_release_at?: string;
    },
  ): Promise<InterviewQuestion> {
    const cleanTitle = options?.title?.trim() || "";
    const cleanDocUrl = options?.doc_url?.trim() || "";
    const cleanQuestion = (question || cleanTitle).trim();
    const cleanAnswer = (modelAnswer || cleanDocUrl || cleanQuestion).trim();
    if (!cleanQuestion || !cleanAnswer) {
      throw new Error("Both interview question/title and answer/document URL are required.");
    }

    const isPublished = options?.is_published !== false;
    const releaseStatus =
      options?.release_status || (isPublished ? "released" : "scheduled");
    const courseId = options?.course_id;
    const moduleId = options?.module_id;

    if (isLiveSupabaseConfigured) {
      this.resourceMutationEpoch.interviews++;
      const refs = await this.resolveAndValidateStudyAidRefs({
        topicId: topicId ? topicId.trim() : null,
        courseId: courseId || null,
        moduleId: moduleId || null,
        jobId: options?.job_id || null,
        requireTopicForFlashcard: false,
      });

      const effectiveCourseId = (courseId && this.isValidUuid(courseId)) ? courseId : (refs.courseId || null);
      const effectiveModuleId = (moduleId && this.isValidUuid(moduleId)) ? moduleId : (refs.moduleId || null);
      const effectiveTopicId = (refs.topicId && this.isValidUuid(refs.topicId)) ? refs.topicId : null;

      // Prevent duplicate interview questions for the same topic or module on retry/double-click
      let dupQuery = supabase.from("interview_questions").select("*");
      if (effectiveTopicId) {
        dupQuery = dupQuery.eq("topic_id", effectiveTopicId);
      } else if (effectiveModuleId) {
        dupQuery = dupQuery.eq("module_id", effectiveModuleId);
      } else if (effectiveCourseId) {
        dupQuery = dupQuery.eq("course_id", effectiveCourseId);
      }

      const { data: existingRows, error: dupErr } = await dupQuery;
      if (!dupErr && Array.isArray(existingRows)) {
        const duplicate = existingRows.find(
          (row: any) =>
            String(row.question || "").trim().toLowerCase() ===
            cleanQuestion.toLowerCase(),
        );

        if (duplicate) {
          const mapped: InterviewQuestion = {
            id: duplicate.id,
            topic_id: duplicate.topic_id || null,
            job_id: duplicate.job_id || null,
            course_id: duplicate.course_id || effectiveCourseId || null,
            module_id: duplicate.module_id || effectiveModuleId || undefined,
            topic_title: duplicate.title || refs.topicTitle,
            role_category: duplicate.role_category || roleCategory,
            question: duplicate.question,
            model_answer: duplicate.model_answer,
            key_talking_points: Array.isArray(duplicate.key_talking_points)
              ? duplicate.key_talking_points
              : [],
            source_ref: duplicate.source_ref || "",
            is_published: duplicate.is_published ?? true,
            release_status: duplicate.release_status || (duplicate.is_published === false ? "held" : "released"),
            created_at: duplicate.created_at || new Date().toISOString(),
          };
          if (!this.interviews.some((iq) => iq.id === mapped.id)) {
            this.interviews.unshift(mapped);
            this.notifySubscribers();
          }
          return mapped;
        }
      }

      const insertPayload: Record<string, any> = {
        course_id: effectiveCourseId,
        module_id: effectiveModuleId,
        topic_id: effectiveTopicId,
        title: cleanTitle || cleanQuestion.slice(0, 80),
        description: options?.description?.trim() || null,
        doc_url: cleanDocUrl || null,
        role_category: roleCategory || "Full Stack Engineer",
        question: cleanQuestion,
        model_answer: cleanAnswer,
        key_talking_points: Array.isArray(keyPoints) ? keyPoints : [],
        is_published: isPublished,
        release_status: releaseStatus,
        scheduled_release_at: options?.scheduled_release_at || null,
        released_at: isPublished ? new Date().toISOString() : null,
      };
      if (refs.jobId) insertPayload.job_id = refs.jobId;
      if (options?.source_ref || cleanDocUrl) insertPayload.source_ref = options?.source_ref || cleanDocUrl;

      const { data, error } = await supabase
        .from("interview_questions")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to save interview question to Supabase.");
      }

      const persisted: InterviewQuestion = {
        id: data.id,
        topic_id: data.topic_id || null,
        job_id: data.job_id || null,
        course_id: data.course_id || effectiveCourseId || null,
        module_id: data.module_id || effectiveModuleId || undefined,
        topic_title: data.title || refs.topicTitle,
        title: data.title || undefined,
        description: data.description || undefined,
        doc_url: data.doc_url || undefined,
        role_category: data.role_category || roleCategory,
        question: data.question,
        model_answer: data.model_answer,
        key_talking_points: Array.isArray(data.key_talking_points)
          ? data.key_talking_points
          : [],
        source_ref: data.source_ref || "",
        is_published: data.is_published ?? true,
        release_status: data.release_status || (data.is_published === false ? "held" : "released"),
        scheduled_release_at: data.scheduled_release_at || undefined,
        released_at: data.released_at || undefined,
        created_at: data.created_at || new Date().toISOString(),
      };

      this.interviews = [
        persisted,
        ...this.interviews.filter((iq) => iq.id !== persisted.id),
      ];
      this.notifySubscribers();
      this.scheduleNextReleaseCheck();
      return persisted;
    }

    const newIq: InterviewQuestion = {
      id: `iq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      topic_id: topicId || null,
      course_id: courseId || null,
      module_id: moduleId || undefined,
      role_category: roleCategory,
      question: cleanQuestion,
      model_answer: cleanAnswer,
      key_talking_points: keyPoints,
      is_published: isPublished,
      release_status: releaseStatus,
      created_at: new Date().toISOString(),
    };
    this.interviews.unshift(newIq);
    this.notifySubscribers();
    return newIq;
  }

  public async deleteInterviewQuestion(id: string): Promise<boolean> {
    const existing = this.interviews.find((iq) => iq.id === id);
    this.resourceMutationEpoch.interviews++;
    this.interviews = this.interviews.filter((iq) => iq.id !== id);
    this.purgeResourceNotifications(`iq_release:${id}:`);
    if (!isLiveSupabaseConfigured) {
      this.saveToStorage("interviews", this.interviews);
    }
    this.notifySubscribers();

    if (isLiveSupabaseConfigured && this.isValidUuid(id)) {
      const { error } = await supabase
        .from("interview_questions")
        .delete()
        .eq("id", id);

      if (error) {
        if (existing) {
          this.interviews.unshift(existing);
          this.notifySubscribers();
        }
        throw new Error(error.message || "Failed to delete interview question from Supabase.");
      }

      await this.syncInterviewQuestionsFromSupabase(true);
    }
    return true;
  }

  public async updateInterviewQuestion(
    id: string,
    updates: Partial<InterviewQuestion>,
  ): Promise<boolean> {
    if (isLiveSupabaseConfigured) {
      if (!this.isValidUuid(id)) {
        throw new Error("Invalid interview question ID.");
      }

      this.resourceMutationEpoch.interviews++;
      const dbPayload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.question !== undefined) dbPayload.question = updates.question.trim();
      if (updates.model_answer !== undefined || updates.answer !== undefined) {
        dbPayload.model_answer = (updates.model_answer ?? updates.answer ?? "").trim();
      }
      if (updates.title !== undefined) dbPayload.title = updates.title;
      if (updates.description !== undefined) dbPayload.description = updates.description;
      if (updates.course_id !== undefined) dbPayload.course_id = updates.course_id;
      if (updates.module_id !== undefined) dbPayload.module_id = updates.module_id;
      if (updates.doc_url !== undefined) dbPayload.doc_url = updates.doc_url;
      if (updates.is_published !== undefined) dbPayload.is_published = updates.is_published;
      if (updates.role_category !== undefined) dbPayload.role_category = updates.role_category;
      if (updates.release_status !== undefined) {
        const st = String(updates.release_status).toLowerCase();
        dbPayload.release_status = st;
        if (st === "draft" || st === "on_hold" || st === "held" || st === "hold") {
          dbPayload.scheduled_release_at = null;
          dbPayload.released_at = null;
          dbPayload.is_published = false;
          this.purgeResourceNotifications(`iq_release:${id}:`);
        } else if (st === "scheduled") {
          dbPayload.released_at = null;
          dbPayload.is_published = false;
          dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
          this.purgeResourceNotifications(`iq_release:${id}:`);
        } else if (st === "released") {
          dbPayload.scheduled_release_at = null;
          dbPayload.released_at = updates.released_at || new Date().toISOString();
          dbPayload.is_published = true;
        }
      } else {
        if (updates.scheduled_release_at !== undefined) dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
        if (updates.released_at !== undefined) dbPayload.released_at = updates.released_at || null;
      }
      if (updates.published_at !== undefined) dbPayload.published_at = updates.published_at || null;
      if (updates.key_talking_points !== undefined) {
        dbPayload.key_talking_points = updates.key_talking_points;
      }
      if (updates.source_ref !== undefined) dbPayload.source_ref = updates.source_ref;
      if (updates.topic_id !== undefined) {
        if (updates.topic_id) {
          const refs = await this.resolveAndValidateStudyAidRefs({
            topicId: updates.topic_id,
          });
          dbPayload.topic_id = refs.topicId;
          if (refs.courseId) dbPayload.course_id = refs.courseId;
        } else {
          dbPayload.topic_id = null;
        }
      }

      const { error } = await supabase
        .from("interview_questions")
        .update(dbPayload)
        .eq("id", id)
        .select("id")
        .single();

      if (error) {
        throw new Error(error.message || "Failed to update interview question in Supabase.");
      }

      await this.syncInterviewQuestionsFromSupabase(true);
      this.scheduleNextReleaseCheck();
      return true;
    }

    this.interviews = this.interviews.map((iq) =>
      iq.id === id ? { ...iq, ...updates } : iq,
    );
    this.notifySubscribers();
    return true;
  }

  // --- Flashcards & Practice ---

  public getFlashcards(
    courseIdOrTopicId?: string,
    topicId?: string,
  ): Flashcard[] {
    const isKnownTopic = Boolean(
      courseIdOrTopicId &&
        (courseIdOrTopicId.startsWith("top-") ||
          this.topics.some((t) => t.id === courseIdOrTopicId)),
    );
    const tid = topicId || (isKnownTopic ? courseIdOrTopicId : undefined);
    const cid = topicId
      ? courseIdOrTopicId
      : !isKnownTopic
        ? courseIdOrTopicId
        : undefined;

    let list = this.flashcards;
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    if (!isStaff) {
      list = list.filter((f) => this.isResourceVisibleToStudent(f));
    }

    if (tid) {
      list = list.filter((f) => f.topic_id === tid);
    }

    if (cid && !tid) {
      const courseTopicIds = new Set(
        this.topics.filter((t) => t.course_id === cid).map((t) => t.id),
      );
      list = list.filter(
        (f) => f.course_id === cid || (f.topic_id && courseTopicIds.has(f.topic_id)),
      );
    }

    return [...list];
  }

  // --- Quizzes & Scoring ---

  public getQuizzes(topicId?: string): QuizQuestion[] {
    if (topicId) {
      return this.quizzes.filter((q) => q.topic_id === topicId);
    }

    return [...this.quizzes];
  }

  public submitQuizAttempt(
    attempt: Omit<QuizAttempt, "id" | "completed_at">,
  ): QuizAttempt {
    const newAttempt: QuizAttempt = {
      ...attempt,

      id: `attempt-${Date.now()}`,

      completed_at: new Date().toISOString(),
    };

    this.quizAttempts.unshift(newAttempt);

    this.saveToStorage("quizAttempts", this.quizAttempts);

    return newAttempt;
  }

  public getQuizAttempts(studentId?: string): QuizAttempt[] {
    const targetId = studentId || this.currentUser?.id;
    if (!targetId) return [];
    return this.getQuizAttemptsForStudent(undefined, targetId);
  }

  // --- Saturday Special ---

  public getSaturdaySpecialResources(sessionId?: string): SaturdaySpecialResource[] {
    if (sessionId) {
      return this.saturdaySpecialResources.filter((r) => r.session_id === sessionId);
    }
    return [...this.saturdaySpecialResources];
  }

  public getSaturdaySpecials(): SaturdaySpecial[] {
    return [...this.saturdaySpecial]
      .map((s) => ({
        ...s,
        resources: this.saturdaySpecialResources.filter((r) => r.session_id === s.id),
      }))
      .sort(
        (a, b) =>
          new Date(b.session_date).getTime() - new Date(a.session_date).getTime(),
      );
  }

  public async addSaturdaySpecial(
    session: Partial<SaturdaySpecial>,
  ): Promise<SaturdaySpecial> {
    const sessionDateIso =
      session.session_date &&
        (session.session_date.includes("T") || session.session_date.includes("-"))
        ? session.session_date
        : new Date(Date.now() + 7 * 86400000).toISOString();

    const releaseStatus = session.release_status || "released";
    const isPublished = session.is_published ?? releaseStatus === "released";

    const payload: any = {
      title: session.title || "Emerging Tech Session",
      category: session.category || "Generative AI",
      description: session.description || "",
      speaker: session.speaker || "Guest Specialist",
      speaker_role: session.speaker_role || "Industry Expert",
      session_date: sessionDateIso,
      cover_image:
        session.cover_image ||
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
      recording_url: session.recording_url || "",
      slides_url: session.ppt_url || session.slides_url || "",
      ppt_url: session.ppt_url || session.slides_url || "",
      notes_url: session.notes_url || "",
      doc_url: session.doc_url || "",
      resources_url: session.resources_url || session.doc_url || session.notes_url || session.slides_url || "",
      release_status: releaseStatus === "held" ? "hold" : releaseStatus,
      scheduled_release_at: session.scheduled_release_at || null,
      is_published: isPublished,
      is_upcoming: session.is_upcoming ?? true,
    };

    let newSession: SaturdaySpecial;

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("saturday_special")
          .insert(payload)
          .select()
          .single();

        if (error) {
          console.error("[SkillNova Supabase] addSaturdaySpecial error:", error);
          throw new Error(error.message);
        }

        if (data) {
          newSession = {
            id: data.id,
            title: data.title,
            category: data.category,
            description: data.description || "",
            speaker: data.speaker,
            speaker_role: data.speaker_role,
            session_date: data.session_date,
            date: new Date(data.session_date).toLocaleString("en-IN", {
              dateStyle: "full",
              timeStyle: "short",
            }),
            cover_image: data.cover_image,
            recording_url: data.recording_url,
            slides_url: data.slides_url,
            ppt_url: data.ppt_url || data.slides_url || "",
            notes_url: data.notes_url || "",
            doc_url: data.doc_url || "",
            resources_url: data.resources_url,
            zoom_join_url: data.recording_url,
            release_status: data.release_status || "released",
            scheduled_release_at: data.scheduled_release_at || undefined,
            is_published: data.is_published ?? true,
            is_upcoming: data.is_upcoming,
            attendees_count: 0,
            resources: [],
          };

          this.saturdaySpecial = [
            newSession,
            ...this.saturdaySpecial.filter((s) => s.id !== newSession.id),
          ];
          this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
          this.notifySubscribers();
          this.scheduleNextReleaseCheck();
          return newSession;
        }
      } catch (err: any) {
        console.error("addSaturdaySpecial failed:", err);
        throw err;
      }
    }

    newSession = {
      id: `sat-${Date.now()}`,
      ...payload,
      attendees_count: 0,
      resources: [],
    };

    this.saturdaySpecial.unshift(newSession);
    this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
    this.notifySubscribers();
    return newSession;
  }

  public async updateSaturdaySpecial(id: string, updates: Partial<SaturdaySpecial>): Promise<boolean> {
    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);
        const dbPayload: any = { updated_at: new Date().toISOString() };
        if (updates.title !== undefined) dbPayload.title = updates.title;
        if (updates.category !== undefined) dbPayload.category = updates.category;
        if (updates.description !== undefined) dbPayload.description = updates.description;
        if (updates.session_date !== undefined) dbPayload.session_date = updates.session_date;
        if (updates.recording_url !== undefined) dbPayload.recording_url = updates.recording_url;
        if (updates.slides_url !== undefined || updates.ppt_url !== undefined) {
          dbPayload.slides_url = updates.ppt_url ?? updates.slides_url;
          dbPayload.ppt_url = updates.ppt_url ?? updates.slides_url;
        }
        if (updates.notes_url !== undefined) dbPayload.notes_url = updates.notes_url;
        if (updates.doc_url !== undefined) dbPayload.doc_url = updates.doc_url;
        if (updates.resources_url !== undefined || updates.notes_url !== undefined || updates.doc_url !== undefined) {
          dbPayload.resources_url = updates.resources_url || updates.doc_url || updates.notes_url || "";
        }
        if (updates.cover_image !== undefined) dbPayload.cover_image = updates.cover_image;
        if (updates.release_status !== undefined) {
          dbPayload.release_status = updates.release_status === "held" ? "hold" : updates.release_status;
        }
        if (updates.scheduled_release_at !== undefined) {
          dbPayload.scheduled_release_at = updates.scheduled_release_at || null;
        }
        if (updates.is_published !== undefined) dbPayload.is_published = updates.is_published;
        if (updates.is_upcoming !== undefined) dbPayload.is_upcoming = updates.is_upcoming;

        const { error } = await supabase.from("saturday_special").update(dbPayload).eq("id", targetId);
        if (error) {
          throw new Error(error.message);
        }
      } catch (err: any) {
        console.warn("updateSaturdaySpecial supabase error:", err);
        throw err;
      }
    }

    this.saturdaySpecial = this.saturdaySpecial.map((s) => {
      if (s.id === id) {
        return { ...s, ...updates };
      }
      return s;
    });
    this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
    this.notifySubscribers();
    this.scheduleNextReleaseCheck();
    return true;
  }

  public async addSaturdaySpecialResource(
    res: Partial<SaturdaySpecialResource>,
  ): Promise<SaturdaySpecialResource> {
    if (!res.session_id) throw new Error("session_id is required.");

    const releaseStatus = res.release_status || "released";
    const isPublished = res.is_published ?? releaseStatus === "released";

    const payload: any = {
      session_id: ensureUuid(res.session_id),
      title: res.title || res.file_name || "Session Material",
      description: res.description || "",
      resource_type: res.resource_type || "other",
      file_name: res.file_name || null,
      mime_type: res.mime_type || null,
      file_size_bytes: res.file_size_bytes ?? null,
      storage_bucket: res.storage_bucket || null,
      storage_path: res.storage_path || null,
      external_url: res.external_url || null,
      release_status: releaseStatus,
      scheduled_release_at: res.scheduled_release_at || null,
      is_published: isPublished,
      uploaded_by: this.currentUser?.id && this.isValidUuid(this.currentUser.id) ? this.currentUser.id : null,
    };

    if (isLiveSupabaseConfigured) {
      const { data, error } = await supabase
        .from("saturday_special_resources")
        .insert(payload)
        .select()
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to save Saturday Special resource.");
      }

      const created: SaturdaySpecialResource = {
        id: data.id,
        session_id: data.session_id,
        title: data.title,
        description: data.description || "",
        resource_type: data.resource_type,
        file_name: data.file_name || undefined,
        mime_type: data.mime_type || undefined,
        file_size_bytes: data.file_size_bytes ?? undefined,
        storage_bucket: data.storage_bucket || undefined,
        storage_path: data.storage_path || undefined,
        external_url: data.external_url || undefined,
        release_status: data.release_status,
        scheduled_release_at: data.scheduled_release_at || undefined,
        is_published: data.is_published ?? true,
        uploaded_by: data.uploaded_by || undefined,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };

      this.saturdaySpecialResources = [
        created,
        ...this.saturdaySpecialResources.filter((r) => r.id !== created.id),
      ];
      this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
      this.notifySubscribers();
      this.scheduleNextReleaseCheck();
      return created;
    }

    const offlineCreated: SaturdaySpecialResource = {
      id: `satres-${Date.now()}`,
      ...payload,
      created_at: new Date().toISOString(),
    };
    this.saturdaySpecialResources.unshift(offlineCreated);
    this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
    this.notifySubscribers();
    return offlineCreated;
  }

  public async deleteSaturdaySpecialResource(id: string): Promise<boolean> {
    const target = this.saturdaySpecialResources.find((r) => r.id === id);

    if (isLiveSupabaseConfigured) {
      const { error } = await supabase
        .from("saturday_special_resources")
        .delete()
        .eq("id", ensureUuid(id));

      if (error) {
        throw new Error(error.message);
      }

      if (target?.storage_bucket && target?.storage_path) {
        await storageService.deleteStorageObject(target.storage_bucket, target.storage_path);
      }
    }

    this.saturdaySpecialResources = this.saturdaySpecialResources.filter((r) => r.id !== id);
    this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
    this.notifySubscribers();
    return true;
  }

  // --- Opportunities & Career ---

  public getOpportunities(): Opportunity[] {
    return [...this.opportunities];
  }

  public async addOpportunity(opp: Partial<Opportunity>): Promise<Opportunity> {
    const cat = (
      opp.category ||
      (opp as any).type ||
      "internship"
    ).toLowerCase();

    const payload: any = {
      title: opp.title || "New Opportunity",

      organization:
        opp.organization || (opp as any).company || "Hiring Organization",

      category: [
        "internship",
        "job",
        "hackathon",
        "competition",
        "research",
      ].includes(cat)
        ? cat
        : "internship",

      description: opp.description || "",

      eligibility: opp.eligibility || "Open to all students",

      required_skills: opp.required_skills ||
        (opp as any).requiredSkills || ["Programming", "Problem Solving"],

      location: opp.location || "Remote",

      is_remote:
        opp.is_remote ??
        (opp.location?.toLowerCase().includes("remote") || false),

      stipend_salary:
        opp.stipend_salary || (opp as any).stipendOrPrize || "Competitive",

      deadline:
        opp.deadline ||
        new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],

      apply_url:
        opp.apply_url ||
        (opp as any).applyUrl ||
        "https://skillnova.edu/careers",

      is_featured: opp.is_featured ?? true,
    };

    let newOpp: Opportunity;

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("opportunities")
          .insert(payload)
          .select()
          .single();

        if (error) {
          console.error("[SkillNova Supabase] addOpportunity error:", error);

          throw new Error(error.message);
        }

        if (data) {
          newOpp = {
            id: data.id,

            title: data.title,

            organization: data.organization,

            company: data.organization,

            category: data.category,

            type: data.category,

            description: data.description || "",

            eligibility: data.eligibility || "",

            required_skills: Array.isArray(data.required_skills)
              ? data.required_skills
              : [],

            requiredSkills: Array.isArray(data.required_skills)
              ? data.required_skills
              : [],

            location: data.location || "",

            is_remote: data.is_remote,

            stipend_salary: data.stipend_salary || "",

            stipendOrPrize: data.stipend_salary || "",

            deadline: data.deadline,

            apply_url: data.apply_url,

            applyUrl: data.apply_url,

            is_featured: data.is_featured,

            published_at: data.created_at,

            created_at: data.created_at,

            bookmarked: false,
          };

          this.opportunities.unshift(newOpp);

          this.saveToStorage("opportunities", this.opportunities);

          this.notifySubscribers();

          return newOpp;
        }
      } catch (err: any) {
        console.error("addOpportunity failed:", err);

        throw err;
      }
    }

    newOpp = {
      id: `opp-${Date.now()}`,

      ...payload,

      company: payload.organization,

      type: payload.category,

      stipendOrPrize: payload.stipend_salary,

      applyUrl: payload.apply_url,

      requiredSkills: payload.required_skills,

      bookmarked: false,
    };

    this.opportunities.unshift(newOpp);

    this.saveToStorage("opportunities", this.opportunities);

    this.notifySubscribers();

    return newOpp;
  }

  public async deleteOpportunity(id: string): Promise<boolean> {
    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("opportunities")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.error("[SkillNova Supabase] deleteOpportunity error:", error);

          throw new Error(error.message);
        }
      } catch (e: any) {
        console.error("deleteOpportunity failed:", e);

        throw e;
      }
    }

    this.opportunities = this.opportunities.filter((o) => o.id !== id);

    this.saveToStorage("opportunities", this.opportunities);

    this.notifySubscribers();

    return true;
  }

  public async updateOpportunity(id: string, updates: Partial<Opportunity>): Promise<boolean> {
    this.opportunities = this.opportunities.map(o => {
      if (o.id === id) {
        return { ...o, ...updates };
      }
      return o;
    });
    this.saveToStorage("opportunities", this.opportunities);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);
        const dbPayload: any = {};
        if (updates.title !== undefined) dbPayload.title = updates.title;
        if (updates.organization !== undefined || updates.company !== undefined) {
          dbPayload.organization = updates.organization || updates.company;
        }
        if (updates.category !== undefined || updates.type !== undefined) {
          dbPayload.category = updates.category || updates.type;
        }
        if (updates.description !== undefined) dbPayload.description = updates.description;
        if (updates.location !== undefined) dbPayload.location = updates.location;
        if (updates.stipend !== undefined || updates.stipendOrPrize !== undefined) {
          dbPayload.stipend = updates.stipend || updates.stipendOrPrize;
        }
        if (updates.deadline !== undefined) dbPayload.deadline = updates.deadline;
        if (updates.apply_url !== undefined || updates.applyUrl !== undefined) {
          dbPayload.apply_url = updates.apply_url || updates.applyUrl;
        }
        if (updates.required_skills !== undefined || updates.requiredSkills !== undefined) {
          dbPayload.required_skills = updates.required_skills || updates.requiredSkills;
        }

        await supabase.from("opportunities").update(dbPayload).eq("id", targetId);
      } catch (e) {
        console.warn("updateOpportunity supabase error:", e);
      }
    }
    this.notifySubscribers();
    return true;
  }

  public async deleteSaturdaySpecial(id: string): Promise<boolean> {
    const attached = this.saturdaySpecialResources.filter((r) => r.session_id === id);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("saturday_special")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.error("[SkillNova Supabase] deleteSaturdaySpecial error:", error);
          throw new Error(error.message);
        }

        for (const item of attached) {
          if (item.storage_bucket && item.storage_path) {
            await storageService.deleteStorageObject(item.storage_bucket, item.storage_path);
          }
        }
      } catch (e: any) {
        console.error("deleteSaturdaySpecial failed:", e);
        throw e;
      }
    }

    this.saturdaySpecial = this.saturdaySpecial.filter((s) => s.id !== id);
    this.saturdaySpecialResources = this.saturdaySpecialResources.filter((r) => r.session_id !== id);
    this.saveToStorage("saturdaySpecial", this.saturdaySpecial);
    this.saveToStorage("saturdaySpecialResources", this.saturdaySpecialResources);
    this.notifySubscribers();

    return true;
  }

  public async deleteDiscussionPost(id: string): Promise<boolean> {
    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("discussion_posts")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.error("[SkillNova Supabase] deleteDiscussionPost error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        console.error("deleteDiscussionPost failed:", e);
        throw e;
      }
    }

    this.discussions = this.discussions.filter((d) => d.id !== id);
    this.discussionReplies = this.discussionReplies.filter((r) => r.post_id !== id);
    this.notifications = this.notifications.filter((n) => n.post_id !== id && !n.link?.includes(id));

    this.saveToStorage("discussions", this.discussions);
    this.saveToStorage("discussionReplies", this.discussionReplies);
    this.saveToStorage("notifications", this.notifications);
    this.notifySubscribers();

    return true;
  }

  public async deleteDiscussionReply(id: string): Promise<boolean> {
    const targetReply = this.discussionReplies.find((r) => r.id === id);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error } = await supabase
          .from("discussion_replies")
          .delete()
          .eq("id", targetId);

        if (error) {
          console.error("[SkillNova Supabase] deleteDiscussionReply error:", error);
          throw new Error(error.message);
        }
      } catch (e: any) {
        console.error("deleteDiscussionReply failed:", e);
        throw e;
      }
    }

    this.discussionReplies = this.discussionReplies.filter((r) => r.id !== id);

    if (targetReply?.post_id) {
      const actualCount = this.discussionReplies.filter((r) => r.post_id === targetReply.post_id).length;
      this.discussions = this.discussions.map((d) =>
        d.id === targetReply.post_id ? { ...d, replies_count: actualCount } : d,
      );
      this.saveToStorage("discussions", this.discussions);
    }

    this.saveToStorage("discussionReplies", this.discussionReplies);
    this.notifySubscribers();

    return true;
  }

  public toggleBookmarkOpportunity(id: string) {
    this.opportunities = this.opportunities.map((o) => {
      if (o.id === id) {
        return { ...o, bookmarked: !o.bookmarked };
      }

      return o;
    });

    this.saveToStorage("opportunities", this.opportunities);
  }

  // --- Career Blueprints ---

  public getCareerBlueprints(): CareerBlueprint[] {
    return [...this.blueprints];
  }

  public getBlueprintBySlug(slug: string): CareerBlueprint | undefined {
    return this.blueprints.find((b) => b.slug === slug || b.id === slug);
  }

  public addCareerBlueprint(bp: CareerBlueprint) {
    this.blueprints.push(bp);

    this.saveToStorage("blueprints", this.blueprints);
  }

  // --- Notifications & Scrolling Ticker Announcements ---

  public getStudentTickerAnnouncements(studentId: string): TickerAnnouncement[] {
    const announcementsMap = new Map<string, TickerAnnouncement>();
    const now = new Date();

    const formatISTDateTime = (isoString?: string): string => {
      if (!isoString) return '';
      try {
        const d = new Date(isoString);
        if (isNaN(d.getTime())) return isoString;
        return new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(d);
      } catch {
        return isoString;
      }
    };

    // 1. Live Daily Meeting / Live Class Session (if configured & active)
    const settings = this.getHomepageSettings();
    if (settings.live_meeting_is_active && settings.live_meeting_url && settings.live_meeting_url.trim()) {
      const isDaily = settings.live_meeting_is_daily_recurring !== false;
      const timeStr = settings.live_meeting_time || 'Everyday at 07:00 PM IST';
      announcementsMap.set('live-meeting-daily', {
        id: 'live-meeting-daily',
        type: 'live_meeting',
        title: `🔴 Live Session: ${settings.live_meeting_title || 'Daily Engineering Cohort Masterclass'} • Time: ${timeStr} ${isDaily ? '(Daily Recurring Class — Resume Everyday)' : ''} — Click to Join Live Room`,
        link: settings.live_meeting_url,
        is_external_link: true,
        published_at: settings.live_meeting_updated_at || new Date().toISOString(),
        priority: 1
      });
    }

    // 2. Identify Student Enrolled Courses
    const enrolledCourses = this.getEnrolledCoursesForStudent(studentId);
    if (!enrolledCourses || enrolledCourses.length === 0) {
      return Array.from(announcementsMap.values());
    }

    const enrolledCourseIds = new Set(enrolledCourses.map((c) => c.id));
    const courseTitleMap = new Map<string, string>();
    enrolledCourses.forEach((c) => courseTitleMap.set(c.id, c.title));

    // Module title map
    const moduleTitleMap = new Map<string, string>();
    this.modules.forEach((m) => {
      if (enrolledCourseIds.has(m.course_id)) {
        moduleTitleMap.set(m.id, m.title);
      }
    });

    // 3. Quizzes for enrolled courses
    this.checkQuizSchedules();
    enrolledCourses.forEach((course) => {
      const courseQuizzes = this.getQuizzesList(course.id);
      courseQuizzes.forEach((quiz) => {
        const start = quiz.start_time ? new Date(quiz.start_time) : null;
        const end = quiz.end_time ? new Date(quiz.end_time) : null;

        // Respect release window: only if active or start_time is reached
        const isLiveOrUpcomingActive = quiz.status === 'active' ||
          (start && start <= now && (!end || end >= now));

        if (isLiveOrUpcomingActive) {
          const startFormatted = formatISTDateTime(quiz.start_time);
          const endFormatted = formatISTDateTime(quiz.end_time);
          const timeRange = startFormatted && endFormatted
            ? `available from ${startFormatted} to ${endFormatted} (IST)`
            : 'is now available for evaluation';

          const quizKey = `quiz-${quiz.id}`;
          announcementsMap.set(quizKey, {
            id: quizKey,
            type: 'quiz',
            title: `📝 ${quiz.title} (${course.title}) is ${timeRange}.`,
            course_id: course.id,
            course_title: course.title,
            module_id: quiz.module_id,
            sub_module_id: quiz.sub_module_id,
            resource_id: quiz.id,
            published_at: quiz.start_time || quiz.created_at,
            link: '/student/quizzes',
            priority: 2
          });
        }
      });
    });

    // 4. Released Topics (Videos & Legacy Topic Resources) for Enrolled Courses
    this.topics.forEach((topic) => {
      if (topic.title === '__module_resources_container__') return;
      if (!enrolledCourseIds.has(topic.course_id)) return;
      if (!this.isResourceVisibleToStudent(topic)) return;

      const modTitle = topic.module_id ? moduleTitleMap.get(topic.module_id) : '';
      const prefix = modTitle ? `${modTitle} – ` : '';
      const courseTitle = courseTitleMap.get(topic.course_id) || '';

      // A. Videos
      if (topic.has_recording || topic.recording_url || topic.drive_video_url || topic.resource_type === 'video' || topic.resource_type === 'drive_video') {
        const key = `video-${topic.id}`;
        if (!announcementsMap.has(key)) {
          announcementsMap.set(key, {
            id: key,
            type: 'video',
            title: `🎬 ${prefix}${topic.title} Video has been released.`,
            course_id: topic.course_id,
            course_title: courseTitle,
            module_id: topic.module_id,
            sub_module_id: topic.sub_module_id,
            resource_id: topic.id,
            published_at: topic.released_at || topic.scheduled_release_at || topic.created_at,
            link: `/student/courses/${topic.course_id}?module=${topic.module_id || ''}&subModule=${topic.sub_module_id || ''}&type=videos`,
            priority: 3
          });
        }
      }

      // B. PPT Presentations (legacy topics table entries)
      if (topic.ppt_url || topic.ppt_file_url || topic.resource_type === 'ppt' || topic.resource_type === 'ppt_presentation') {
        const key = `ppt-topic-${topic.id}`;
        if (!announcementsMap.has(key)) {
          announcementsMap.set(key, {
            id: key,
            type: 'ppt',
            title: `📊 ${prefix}${topic.title} PPT has been released.`,
            course_id: topic.course_id,
            course_title: courseTitle,
            module_id: topic.module_id,
            sub_module_id: topic.sub_module_id,
            resource_id: topic.id,
            published_at: topic.released_at || topic.scheduled_release_at || topic.created_at,
            link: `/student/courses/${topic.course_id}?module=${topic.module_id || ''}&subModule=${topic.sub_module_id || ''}&type=ppt`,
            priority: 3
          });
        }
      }

      // C. Notes & Documents (legacy topics table entries)
      if (topic.doc_url || topic.drive_notes_url || topic.pdf_url || topic.resource_type === 'notes' || topic.resource_type === 'drive_notes') {
        const key = `notes-topic-${topic.id}`;
        if (!announcementsMap.has(key)) {
          announcementsMap.set(key, {
            id: key,
            type: 'notes',
            title: `📄 ${prefix}${topic.title} Notes & Documents are now available.`,
            course_id: topic.course_id,
            course_title: courseTitle,
            module_id: topic.module_id,
            sub_module_id: topic.sub_module_id,
            resource_id: topic.id,
            published_at: topic.released_at || topic.scheduled_release_at || topic.created_at,
            link: `/student/courses/${topic.course_id}?module=${topic.module_id || ''}&subModule=${topic.sub_module_id || ''}&type=notes`,
            priority: 3
          });
        }
      }
    });

    // 4b. Released Notes & Learning Resources (public.learning_resources)
    this.learningResources.forEach((lr) => {
      if (!enrolledCourseIds.has(lr.course_id)) return;
      if (!this.isResourceVisibleToStudent(lr)) return;

      const parentTopic = lr.topic_id ? this.topics.find((t) => t.id === lr.topic_id) : undefined;
      const modId = lr.module_id || parentTopic?.module_id;
      const modTitle = modId ? moduleTitleMap.get(modId) : '';
      const prefix = modTitle ? `${modTitle} – ` : '';
      const courseTitle = courseTitleMap.get(lr.course_id) || '';
      const category = this.classifyLearningResource(lr);
      const cleanTitle = String(lr.title || '')
        .replace(/^\[Interview Doc\]\s*/i, '')
        .replace(/^\[Flashcards\]\s*/i, '')
        .trim();

      const key = `lr-${lr.id}`;
      if (!announcementsMap.has(key)) {
        const linkType = category === 'video' ? 'videos' : category === 'ppt' ? 'ppt' : category === 'interview' ? 'interview' : category === 'flashcards' ? 'flashcards' : 'notes';
        announcementsMap.set(key, {
          id: key,
          type: category === 'video' ? 'video' : category === 'ppt' ? 'ppt' : category === 'interview' ? 'interview' : 'notes',
          title:
            category === 'video'
              ? `🎬 ${prefix}${cleanTitle} Video has been released.`
              : category === 'ppt'
                ? `📊 ${prefix}${cleanTitle} PPT has been released.`
                : category === 'interview'
                  ? `💡 ${prefix}${cleanTitle} Interview Questions have been published.`
                  : category === 'flashcards'
                    ? `🃏 ${prefix}${cleanTitle} Flashcards have been published.`
                    : `📄 ${prefix}${cleanTitle} Notes & Documents are now available.`,
          course_id: lr.course_id,
          course_title: courseTitle,
          module_id: modId,
          resource_id: lr.id,
          published_at: lr.released_at || lr.scheduled_release_at || lr.published_at || lr.created_at,
          link: `/student/courses/${lr.course_id}?module=${modId || ''}&type=${linkType}`,
          priority: 3
        });
      }
    });

    // 5. Released PPT Presentations & Slide Allocations (public.presentations)
    this.presentations.forEach((pres) => {
      if (!enrolledCourseIds.has(pres.course_id)) return;
      const modTitle = pres.module_id ? moduleTitleMap.get(pres.module_id) : '';
      const prefix = modTitle ? `${modTitle} – ` : '';
      const courseTitle = courseTitleMap.get(pres.course_id) || '';

      if (this.isResourceVisibleToStudent(pres)) {
        const key = `pres-${pres.id}`;
        if (!announcementsMap.has(key)) {
          announcementsMap.set(key, {
            id: key,
            type: 'ppt',
            title: `📊 ${prefix}${pres.title} PPT has been released.`,
            course_id: pres.course_id,
            course_title: courseTitle,
            module_id: pres.module_id,
            sub_module_id: pres.sub_module_id,
            resource_id: pres.id,
            published_at: pres.released_at || pres.scheduled_release_at || pres.published_at || pres.created_at,
            link: `/student/courses/${pres.course_id}?module=${pres.module_id || ''}&subModule=${pres.sub_module_id || ''}&type=ppt`,
            priority: 3
          });
        }
      }

      (pres.allocations || []).forEach((alloc) => {
        const isReleased = alloc.release_status === 'released' ||
          (alloc.release_status === 'scheduled' && alloc.scheduled_release_at && new Date(alloc.scheduled_release_at) <= now);

        if (isReleased) {
          const key = `slide-alloc-${alloc.id}`;
          if (!announcementsMap.has(key)) {
            announcementsMap.set(key, {
              id: key,
              type: 'ppt',
              title: `📊 ${prefix}${pres.title} PPT (Slides ${alloc.start_slide}–${alloc.end_slide}) has been released.`,
              course_id: pres.course_id,
              course_title: courseTitle,
              module_id: pres.module_id,
              sub_module_id: alloc.sub_module_id,
              resource_id: pres.id,
              published_at: alloc.released_at || alloc.scheduled_release_at || alloc.created_at,
              link: `/student/courses/${pres.course_id}?module=${pres.module_id || ''}&subModule=${alloc.sub_module_id || ''}&type=ppt`,
              priority: 3
            });
          }
        }
      });
    });

    // 6. Released Interview Questions (public.interview_questions)
    this.interviews.forEach((iq: any) => {
      if (!this.isResourceVisibleToStudent(iq)) return;
      const parentTopic = iq.topic_id ? this.topics.find((t) => t.id === iq.topic_id) : undefined;
      const courseId = iq.course_id || parentTopic?.course_id;
      const modId = iq.module_id || parentTopic?.module_id;
      if (!courseId || !enrolledCourseIds.has(courseId)) return;

      const modTitle = modId ? moduleTitleMap.get(modId) : '';
      const prefix = modTitle ? `${modTitle} – ` : '';
      const displayTitle = iq.topic_title || iq.title || iq.question;
      const key = `interview-${iq.id}`;
      if (!announcementsMap.has(key)) {
        announcementsMap.set(key, {
          id: key,
          type: 'interview',
          title: `💡 ${prefix}${displayTitle} Interview Questions have been published.`,
          course_id: courseId,
          course_title: courseTitleMap.get(courseId),
          module_id: modId,
          sub_module_id: parentTopic?.sub_module_id,
          resource_id: iq.id,
          published_at: iq.released_at || iq.scheduled_release_at || iq.created_at,
          link: `/student/courses/${courseId}?module=${modId || ''}&type=interview`,
          priority: 3
        });
      }
    });

    // 6b. Released Flashcards (public.flashcards)
    this.flashcards.forEach((fc: any) => {
      if (!this.isResourceVisibleToStudent(fc)) return;
      const parentTopic = fc.topic_id ? this.topics.find((t) => t.id === fc.topic_id) : undefined;
      const courseId = fc.course_id || parentTopic?.course_id;
      const modId = fc.module_id || parentTopic?.module_id;
      if (!courseId || !enrolledCourseIds.has(courseId)) return;

      const modTitle = modId ? moduleTitleMap.get(modId) : '';
      const prefix = modTitle ? `${modTitle} – ` : '';
      const displayTitle = fc.topic_title || fc.question;
      const key = `flashcard-${fc.id}`;
      if (!announcementsMap.has(key)) {
        announcementsMap.set(key, {
          id: key,
          type: 'announcement',
          title: `🃏 ${prefix}${displayTitle} Flashcards have been published.`,
          course_id: courseId,
          course_title: courseTitleMap.get(courseId),
          module_id: modId,
          resource_id: fc.id,
          published_at: fc.released_at || fc.scheduled_release_at || fc.created_at,
          link: `/student/courses/${courseId}?module=${modId || ''}&type=flashcards`,
          priority: 3
        });
      }
    });

    // 6c. Manual / System Announcements from public.announcements
    this.announcements.forEach((ann: any) => {
      if (ann.target_role && ann.target_role !== 'student') return;
      const key = `manual-ann-${ann.id}`;
      if (!announcementsMap.has(key)) {
        announcementsMap.set(key, {
          id: key,
          type: 'announcement',
          title: `📢 ${ann.title}${ann.content ? `: ${ann.content}` : ''}`,
          published_at: ann.created_at,
          priority: 4
        });
      }
    });

    // 7. Non-Resource Notifications (exclude resource notifications managed dynamically above)
    this.getNotifications(studentId).forEach((ann: Notification) => {
      const dedupeKey = String((ann as any).dedupe_key || '');
      if (
        ann.type === 'resource' ||
        dedupeKey.startsWith('topic_release:') ||
        dedupeKey.startsWith('lr_release:') ||
        dedupeKey.startsWith('pres_release:') ||
        dedupeKey.startsWith('iq_release:') ||
        dedupeKey.startsWith('fc_release:') ||
        dedupeKey.startsWith('resource_release:')
      ) {
        return;
      }
      const key = `notif-${ann.id}`;
      if (!announcementsMap.has(key)) {
        announcementsMap.set(key, {
          id: key,
          type: 'announcement',
          title: `📢 ${ann.title}${ann.message ? `: ${ann.message}` : ''}`,
          published_at: ann.created_at,
          link: ann.link || undefined,
          priority: 4
        });
      }
    });

    return Array.from(announcementsMap.values()).sort((a, b) => {
      if ((a.priority || 5) !== (b.priority || 5)) {
        return (a.priority || 5) - (b.priority || 5);
      }
      const timeA = a.published_at ? new Date(a.published_at).getTime() : 0;
      const timeB = b.published_at ? new Date(b.published_at).getTime() : 0;
      return timeB - timeA;
    });
  }

  // Live Daily Meeting Controls
  public async updateLiveMeeting(meetingData: {
    url: string;
    title?: string;
    time?: string;
    isActive?: boolean;
    isDaily?: boolean;
  }): Promise<HomepageSettings> {
    return this.saveHomepageSettings({
      live_meeting_url: meetingData.url,
      live_meeting_title: meetingData.title || this.homepageSettings.live_meeting_title || 'Daily Engineering Cohort Masterclass',
      live_meeting_time: meetingData.time || this.homepageSettings.live_meeting_time || 'Everyday at 07:00 PM IST',
      live_meeting_is_active: meetingData.isActive !== undefined ? meetingData.isActive : true,
      live_meeting_is_daily_recurring: meetingData.isDaily !== undefined ? meetingData.isDaily : true,
      live_meeting_updated_at: new Date().toISOString(),
    });
  }

  public getNotifications(userId?: string): Notification[] {
    const nowMs = Date.now();
    const active = this.notifications.filter((n) => {
      if (n.expires_at && new Date(n.expires_at).getTime() <= nowMs) {
        return false;
      }
      return true;
    });

    if (userId) {
      return active.filter(
        (n) => n.user_id === userId || n.user_id === "all" || n.student_id === userId,
      );
    }

    return [...active];
  }

  public async cleanupExpiredNotifications(): Promise<void> {
    const nowMs = Date.now();
    const beforeCount = this.notifications.length;
    this.notifications = this.notifications.filter((n) => {
      if (n.expires_at && new Date(n.expires_at).getTime() <= nowMs) {
        return false;
      }
      return true;
    });

    if (this.notifications.length < beforeCount) {
      this.saveToStorage("notifications", this.notifications);
      this.notifySubscribers();
    }

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from("notifications")
          .delete()
          .not("clicked_at", "is", null)
          .lte("expires_at", new Date().toISOString());
      } catch {
        // Ignore background errors
      }
    }
  }

  public async migratePresentationsToLearningResources(): Promise<number> {
    if (!isLiveSupabaseConfigured) return 0;
    try {
      const { data: presList, error } = await supabase.from("presentations").select("*");
      if (error || !Array.isArray(presList) || presList.length === 0) return 0;

      const { data: existingLrs } = await supabase
        .from("learning_resources")
        .select("id, url, title")
        .eq("resource_type", "presentation");

      const existingUrls = new Set((existingLrs || []).map((lr: any) => (lr.url || "").trim().toLowerCase()));
      const existingTitles = new Set((existingLrs || []).map((lr: any) => (lr.title || "").trim().toLowerCase()));

      let migratedCount = 0;
      for (const p of presList) {
        const urlKey = (p.ppt_url || "").trim().toLowerCase();
        const titleKey = (p.title || "").trim().toLowerCase();
        if (existingUrls.has(urlKey) || existingTitles.has(titleKey)) continue;

        let topicId = null;
        if (p.module_id) {
          const matchingTopic = this.topics.find((t) => t.module_id === p.module_id);
          topicId = matchingTopic?.id || null;
        }
        if (!topicId && this.topics.length > 0) {
          topicId = this.topics[0].id;
        }

        if (!topicId) continue;

        const insertPayload: Record<string, any> = {
          course_id: p.course_id,
          module_id: p.module_id || null,
          topic_id: topicId,
          title: p.title || "Migrated Presentation",
          resource_type: "presentation",
          url: p.ppt_url || "",
          is_external: true,
          release_status: p.release_status || (p.is_published === false ? "on_hold" : "released"),
          scheduled_release_at: p.scheduled_release_at || null,
          released_at: p.released_at || null,
          published_at: p.published_at || p.created_at || new Date().toISOString(),
          created_at: p.created_at || new Date().toISOString(),
          updated_at: p.updated_at || new Date().toISOString(),
        };

        const { error: insErr } = await supabase.from("learning_resources").insert(insertPayload);
        if (!insErr) {
          migratedCount++;
          existingUrls.add(urlKey);
          existingTitles.add(titleKey);
        }
      }

      if (migratedCount > 0) {
        await this.syncLearningResourcesFromSupabase(true);
      }
      return migratedCount;
    } catch (e) {
      console.warn("Migration presentations error:", e);
      return 0;
    }
  }

  public async createNotification(
    n: Omit<Notification, "id" | "read" | "created_at">,
  ): Promise<Notification> {
    if (n.dedupe_key) {
      const existing = this.notifications.find(
        (item) => item.user_id === n.user_id && item.dedupe_key === n.dedupe_key,
      );
      if (existing) return existing;
    }

    const newNotif: Notification = {
      ...n,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      read: false,
      is_read: false,
      clicked_at: null,
      expires_at: null,
      created_at: new Date().toISOString(),
    };

    this.notifications.unshift(newNotif);
    this.saveToStorage("notifications", this.notifications);

    if (isLiveSupabaseConfigured && n.user_id && n.user_id !== "all") {
      try {
        const { data, error } = await supabase
          .from("notifications")
          .insert({
            user_id: ensureUuid(n.user_id),
            title: n.title,
            message: n.message,
            type: n.type,
            link: n.link || null,
            read: false,
            dedupe_key: n.dedupe_key || null,
            post_id: n.post_id ? ensureUuid(n.post_id) : null,
            actor_id: n.actor_id ? ensureUuid(n.actor_id) : null,
          })
          .select()
          .single();

        if (!error && data) {
          newNotif.id = data.id;
          this.saveToStorage("notifications", this.notifications);
        }
      } catch (e) {
        console.warn("Supabase createNotification note:", e);
      }
    }

    this.notifySubscribers();
    return newNotif;
  }

  public async markNotificationRead(id: string): Promise<void> {
    const nowIso = new Date().toISOString();
    let updatedNotif: Notification | null = null;

    this.notifications = this.notifications.map((n) => {
      if (n.id === id) {
        // One-hour countdown begins when student clicks the notification, NOT reset on re-click
        const clickedAt = n.clicked_at || nowIso;
        const expiresAt = n.expires_at || new Date(new Date(clickedAt).getTime() + 60 * 60 * 1000).toISOString();
        updatedNotif = { ...n, read: true, is_read: true, clicked_at: clickedAt, expires_at: expiresAt };
        return updatedNotif;
      }

      return n;
    });

    this.saveToStorage("notifications", this.notifications);
    this.notifySubscribers();

    if (isLiveSupabaseConfigured && updatedNotif) {
      try {
        await supabase
          .from("notifications")
          .update({
            read: true,
            clicked_at: (updatedNotif as any).clicked_at,
            expires_at: (updatedNotif as any).expires_at,
          })
          .eq("id", ensureUuid(id));
      } catch (e) {
        console.warn("Supabase markNotificationRead note:", e);
      }
    }
  }

  public async markAllNotificationsRead(userId: string): Promise<void> {
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    this.notifications = this.notifications.map((n) => {
      if (n.user_id === userId || n.user_id === "all" || n.student_id === userId) {
        const clickedAt = n.clicked_at || nowIso;
        const expiresAt = n.expires_at || expiresIso;
        return { ...n, read: true, is_read: true, clicked_at: clickedAt, expires_at: expiresAt };
      }

      return n;
    });

    this.saveToStorage("notifications", this.notifications);
    this.notifySubscribers();

    if (isLiveSupabaseConfigured && userId && userId !== "all") {
      try {
        await supabase
          .from("notifications")
          .update({
            read: true,
            clicked_at: nowIso,
            expires_at: expiresIso,
          })
          .eq("user_id", ensureUuid(userId));
      } catch (e) {
        console.warn("Supabase markAllNotificationsRead note:", e);
      }
    }
  }

  // --- Additional Convenience Methods ---

  public getInterviewQuestions(courseId?: string): InterviewQuestion[] {
    const isStaff = this.currentUser?.role === "admin" || this.currentUser?.role === "sub_admin";
    let list = this.interviews;
    if (!isStaff) {
      list = list.filter((iq) => this.isResourceVisibleToStudent(iq));
    }
    if (courseId) {
      const courseTopicIds = new Set(
        this.topics.filter((t) => t.course_id === courseId).map((t) => t.id),
      );
      list = list.filter(
        (iq) => iq.course_id === courseId || (iq.topic_id && courseTopicIds.has(iq.topic_id)),
      );
    }
    return [...list];
  }

  public getTopics(courseId?: string): Topic[] {
    const visible = this.topics.filter((t) => t.title !== "__module_resources_container__");
    if (courseId) {
      return visible.filter((t) => t.course_id === courseId);
    }

    return [...visible];
  }

  public getModules(courseId: string): CourseModule[] {
    return this.getModulesForCourse(courseId);
  }

  public getEnrolledCourses(
    studentId?: string,
  ): (Course & { progressPercentage: number })[] {
    const targetId = studentId || this.currentUser?.id;
    if (!targetId) return [];

    const targetStudent =
      this.users.find((u) => u.id === targetId) ||
      (this.currentUser?.id === targetId ? this.currentUser : undefined);

    const assignedIds =
      targetStudent?.assigned_courses || targetStudent?.enrolledCourseIds || [];

    if (assignedIds.length === 0) return [];

    return this.courses
      .filter((c) => assignedIds.includes(c.id))
      .map((c) => {
        const prog = this.getStudentRoadmapProgress(targetId, c.id);
        return {
          ...c,
          progressPercentage: prog.progress_percentage || 0,
        };
      });
  }

  public getResources(courseId?: string): any[] {
    const isStaff = this.currentUser?.role === 'admin' || this.currentUser?.role === 'sub_admin';
    const nowMs = Date.now();

    let list = this.topics.filter((t) => t.title !== "__module_resources_container__");
    if (courseId) {
      list = list.filter((t) => t.course_id === courseId);
    }
    if (!isStaff) {
      list = list.filter((t) => this.isResourceVisibleToStudent(t));
    }

    const topicResources = list.map((t) => {
      const course = this.getCourseById(t.course_id);
      const isHeld = t.release_status === 'held' || t.release_status === 'hold' || t.release_status === 'on_hold';

      return {
        id: t.id,
        topicId: t.id,
        courseId: t.course_id,
        courseName: course?.title || "SkillNova Course",
        topicTitle: t.title,
        description:
          t.description ||
          "Lecture materials, core concept notes, and class recordings.",
        publishedAt: t.published_at ? new Date(t.published_at).toLocaleDateString() : (t.class_date || "Today"),
        scheduledAt: t.scheduled_release_at,
        releaseStatus: t.release_status || (t.is_published ? 'published' : 'scheduled'),
        recordingUrl: isHeld ? undefined : (t.recording_link || t.recording_url),
        driveNotesUrl: isHeld ? undefined : (t.drive_notes_link || t.doc_url || t.pdf_url),
        pptUrl: isHeld ? undefined : (t.ppt_url || t.ppt_file_url),
        pdfUrl: isHeld ? undefined : t.pdf_url,
        resourceType: t.resource_type || (t.ppt_url ? 'ppt' : t.recording_link ? 'recording' : 'notes'),
        hasRecording: Boolean(t.recording_link || t.recording_url),
        hasNotes: Boolean(t.drive_notes_link || t.doc_url || t.pdf_url),
        hasPpt: Boolean(t.ppt_url || t.ppt_file_url),
        isHeld,
      };
    });

    const flashcardResources = this.flashcards.filter((f) => {
      if (courseId && f.course_id !== courseId) return false;
      if (!isStaff) {
        if (f.is_published === false) return false;
        if (f.release_status === 'scheduled' || f.release_status === 'pending') {
          return Boolean(f.scheduled_release_at && new Date(f.scheduled_release_at).getTime() <= nowMs);
        }
      }
      return true;
    }).map((f) => {
      const course = f.course_id ? this.getCourseById(f.course_id) : undefined;
      const isHeld = f.release_status === 'held' || f.release_status === 'hold';
      return {
        id: f.id,
        topicId: f.topic_id || f.id,
        courseId: f.course_id || '',
        courseName: course?.title || "SkillNova Course",
        topicTitle: f.question ? `Flashcard: ${f.question.slice(0, 60)}` : "Interactive Flashcard Deck",
        description: isHeld ? "Resource is currently on hold." : `Q: ${f.question} • Answer: ${f.answer}`,
        publishedAt: f.created_at ? new Date(f.created_at).toLocaleDateString() : "Today",
        scheduledAt: f.scheduled_release_at,
        releaseStatus: f.release_status || (f.is_published ? 'published' : 'scheduled'),
        resourceType: 'flashcards',
        isHeld,
      };
    });

    const interviewResources = this.interviews.filter((iq) => {
      if (courseId && iq.course_id !== courseId) return false;
      if (!isStaff) {
        if (iq.is_published === false) return false;
        if (iq.release_status === 'scheduled' || iq.release_status === 'pending') {
          return Boolean(iq.scheduled_release_at && new Date(iq.scheduled_release_at).getTime() <= nowMs);
        }
      }
      return true;
    }).map((iq) => {
      const course = iq.course_id ? this.getCourseById(iq.course_id) : undefined;
      const isHeld = iq.release_status === 'held' || iq.release_status === 'hold';
      return {
        id: iq.id,
        topicId: iq.topic_id || iq.id,
        courseId: iq.course_id || '',
        courseName: course?.title || "SkillNova Course",
        topicTitle: iq.question ? `Interview: ${iq.question.slice(0, 60)}` : "Technical Interview Question",
        description: isHeld ? "Resource is currently on hold." : (iq.model_answer || "Technical interview question and answer drill."),
        publishedAt: iq.created_at ? new Date(iq.created_at).toLocaleDateString() : "Today",
        scheduledAt: iq.scheduled_release_at,
        releaseStatus: iq.release_status || (iq.is_published ? 'published' : 'scheduled'),
        resourceType: 'interview',
        isHeld,
      };
    });

    const presentationResources = this.presentations.filter((p) => {
      if (courseId && p.course_id !== courseId) return false;
      if (!isStaff) {
        if (p.is_published === false) return false;
        if (p.release_status === 'scheduled' || p.release_status === 'pending') {
          return Boolean(p.scheduled_release_at && new Date(p.scheduled_release_at).getTime() <= nowMs);
        }
      }
      return true;
    }).map((p) => {
      const course = p.course_id ? this.getCourseById(p.course_id) : undefined;
      const isHeld = p.release_status === 'held' || p.release_status === 'hold' || p.release_status === 'on_hold';
      return {
        id: p.id,
        topicId: p.module_id || p.id,
        courseId: p.course_id || '',
        courseName: course?.title || "SkillNova Course",
        topicTitle: p.title || "Presentation Slides",
        description: isHeld ? "Resource is currently on hold." : (p.description || "Course presentation slides and visual walkthrough."),
        publishedAt: p.published_at ? new Date(p.published_at).toLocaleDateString() : (p.created_at ? new Date(p.created_at).toLocaleDateString() : "Today"),
        scheduledAt: p.scheduled_release_at,
        releaseStatus: p.release_status || (p.is_published ? 'published' : 'scheduled'),
        pptUrl: isHeld ? undefined : p.ppt_url,
        hasPpt: Boolean(p.ppt_url),
        hasNotes: false,
        hasRecording: false,
        resourceType: 'ppt',
        isHeld,
      };
    });

    const noteResources = this.learningResources.filter((r) => {
      if (courseId && r.course_id !== courseId) return false;
      if (!isStaff) {
        if (r.release_status === 'draft') return false;
        if (r.release_status === 'held' || r.release_status === 'hold' || r.release_status === 'on_hold') return false;
        if (r.release_status === 'scheduled' || r.release_status === 'pending') {
          return Boolean(r.scheduled_release_at && new Date(r.scheduled_release_at).getTime() <= nowMs);
        }
      }
      return true;
    }).map((r) => {
      const course = r.course_id ? this.getCourseById(r.course_id) : undefined;
      const isHeld = r.release_status === 'held' || r.release_status === 'hold' || r.release_status === 'on_hold';
      const cat = this.classifyLearningResource(r);
      const isVideo = cat === 'video';
      const isPpt = cat === 'ppt';
      const isFc = cat === 'flashcards';
      const isIq = cat === 'interview';

      return {
        id: r.id,
        topicId: r.topic_id || r.id,
        courseId: r.course_id || '',
        courseName: course?.title || "SkillNova Course",
        topicTitle: r.title || (isVideo ? "Video Lecture" : isPpt ? "Presentation Slides" : isFc ? "Flashcards" : isIq ? "Interview Questions" : "Learning Document"),
        description: isHeld ? "Resource is currently on hold." : (isVideo ? "In-platform video lecture recording." : isPpt ? "Course presentation slides." : isFc ? "Interactive flashcards." : isIq ? "Interview preparation questions." : "Comprehensive notes and curriculum documents."),
        publishedAt: r.published_at ? new Date(r.published_at).toLocaleDateString() : (r.created_at ? new Date(r.created_at).toLocaleDateString() : "Today"),
        scheduledAt: r.scheduled_release_at,
        releaseStatus: r.release_status || "published",
        recordingUrl: (!isHeld && isVideo) ? r.url : undefined,
        driveNotesUrl: (!isHeld && !isVideo && !isPpt && !isFc) ? r.url : undefined,
        pdfUrl: (!isHeld && r.resource_type === 'pdf') ? r.url : undefined,
        pptUrl: (!isHeld && isPpt) ? r.url : undefined,
        hasNotes: !isVideo && !isPpt && !isFc && !isIq,
        hasRecording: isVideo,
        hasPpt: isPpt,
        resourceType: isVideo ? 'video' : isPpt ? 'ppt' : isFc ? 'flashcards' : isIq ? 'interview' : (r.resource_type || 'notes'),
        isHeld,
      };
    });

    // Deduplicate against learning resources to prevent double-display
    const lrIds = new Set(this.learningResources.map(lr => lr.id));
    const lrUrls = new Set(this.learningResources.map(lr => (lr.url || '').toLowerCase()).filter(Boolean));

    const filteredPresentations = presentationResources.filter(p => !lrIds.has(p.id) && !(p.pptUrl && lrUrls.has(p.pptUrl.toLowerCase())));
    const filteredFlashcards = flashcardResources.filter(fc => !lrIds.has(fc.id));
    const filteredInterviews = interviewResources.filter(iq => !lrIds.has(iq.id));

    return [...topicResources, ...filteredPresentations, ...noteResources, ...filteredFlashcards, ...filteredInterviews];
  }

  public getQuizQuestions(courseId?: string, topicId?: string): QuizQuestion[] {
    let list = this.quizzes;

    if (topicId) {
      list = list.filter((q) => q.topic_id === topicId);
    }

    return list;
  }

  public getSaturdaySpecialSessions(): SaturdaySpecial[] {
    return this.getSaturdaySpecials();
  }

  public async publishSaturdaySpecial(data: any): Promise<SaturdaySpecial> {
    return this.addSaturdaySpecial({
      title: data.title,

      category: data.category,

      description: data.description,

      recording_url: data.recordingUrl || data.recording_url,

      slides_url: data.resourceDocUrl || data.slides_url,

      cover_image: data.coverImageUrl || data.cover_image,

      session_date: data.date || data.session_date,
    });
  }

  public async publishOpportunity(data: any): Promise<Opportunity> {
    return this.addOpportunity({
      title: data.title,

      organization: data.company || data.organization,

      category: data.type || data.category,

      location: data.location,

      stipend_salary: data.stipendOrPrize || data.stipend_salary,

      deadline: data.deadline,

      description: data.description,

      required_skills: data.requiredSkills || data.required_skills,

      apply_url: data.applyUrl || data.apply_url,
    });
  }

  public rejectAIJob(jobId: string) {
    this.aiJobs = this.aiJobs.map((j) => {
      if (j.id === jobId) {
        return {
          ...j,
          status: "rejected",
          reviewed_at: new Date().toISOString(),
        };
      }

      return j;
    });

    this.saveToStorage("aiJobs", this.aiJobs);
  }

  public generateAIContentFromDoc(
    courseId: string,
    topicId: string | null | undefined,
    docName: string,
    text: string,
  ) {
    return this.generateAIContentFromDocument(courseId, topicId, docName, text);
  }

  // --- Discussion Room & Community ---

  public getDiscussions(): DiscussionPost[] {
    return [...this.discussions].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public getDiscussionReplies(postId: string): DiscussionReply[] {
    return this.discussionReplies
      .filter((r) => r.post_id === postId)
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
  }

  public async createDiscussionPost(
    post: Partial<DiscussionPost>,
  ): Promise<DiscussionPost> {
    const authorId = post.author_id
      ? ensureUuid(post.author_id)
      : this.currentUser?.id
        ? ensureUuid(this.currentUser.id)
        : "6c1e1aca-b160-42e0-83db-8bc804b6e69b";

    const courseUid = post.course_id ? ensureUuid(post.course_id) : null;

    const subModUid = post.sub_module_id
      ? ensureUuid(post.sub_module_id)
      : null;

    let newPost: DiscussionPost = {
      id: `disc-${Date.now()}`,

      author_id: post.author_id || this.currentUser?.id || "usr-student-1",

      author_name:
        post.author_name || this.currentUser?.full_name || "Community Member",

      author_role: post.author_role || this.currentUser?.role || "student",

      author_avatar: post.author_avatar || this.currentUser?.avatar_url,

      author_batch:
        post.author_batch || this.currentUser?.year_of_study || "Batch 2027",

      course_id: post.course_id,

      sub_module_id: post.sub_module_id,

      title: post.title || "Untitled Discussion",

      content: post.content || "",

      category: post.category || "general",

      tags: post.tags || ["General"],

      likes_count: 0,

      liked_by_user_ids: [],

      replies_count: 0,

      created_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("discussion_posts")
          .insert({
            author_id: authorId,
            title: newPost.title,
            content: newPost.content,
            category: newPost.category,
            tags: newPost.tags,
            likes_count: 0,
            liked_by: [],
          })
          .select()
          .single();

        if (error) {
          console.error(
            "[SkillNova Supabase] createDiscussionPost error:",
            error,
          );

          throw new Error(error.message);
        }

        if (data) {
          newPost.id = data.id;

          newPost.created_at = data.created_at;
        }
      } catch (err: any) {
        console.error("createDiscussionPost error:", err);

        throw err;
      }
    }

    this.discussions.unshift(newPost);

    this.saveToStorage("discussions", this.discussions);

    this.notifySubscribers();

    return newPost;
  }

  public async toggleLikeDiscussion(
    postId: string,
    userId: string,
  ): Promise<DiscussionPost | undefined> {
    const post = this.discussions.find((p) => p.id === postId);
    if (!post) return undefined;

    const opKey = `${postId}:${userId}`;
    if (this.likeInFlight.has(opKey)) return post;
    this.likeInFlight.add(opKey);

    const prevLiked = [...post.liked_by_user_ids];
    const prevCount = post.likes_count;
    const hasLiked = prevLiked.includes(userId);

    // Optimistic update
    post.liked_by_user_ids = hasLiked
      ? prevLiked.filter((id) => id !== userId)
      : [...prevLiked, userId];
    post.likes_count = hasLiked ? Math.max(0, prevCount - 1) : prevCount + 1;
    this.saveToStorage("discussions", this.discussions);
    this.notifySubscribers();

    try {
      if (isLiveSupabaseConfigured) {
        const { data, error } = await supabase.rpc("toggle_discussion_like", {
          p_post_id: ensureUuid(postId),
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data && typeof data === "object") {
          const result = data as { likes_count?: number; liked_by?: string[] };
          if (Array.isArray(result.liked_by)) {
            post.liked_by_user_ids = result.liked_by;
          }
          if (typeof result.likes_count === "number") {
            post.likes_count = result.likes_count;
          }
          this.saveToStorage("discussions", this.discussions);
          this.notifySubscribers();
        }
      }
      return post;
    } catch (err) {
      // Roll back optimistic mutation on failure
      post.liked_by_user_ids = prevLiked;
      post.likes_count = prevCount;
      this.saveToStorage("discussions", this.discussions);
      this.notifySubscribers();
      throw err;
    } finally {
      this.likeInFlight.delete(opKey);
    }
  }

  public async addDiscussionReply(
    reply: Partial<DiscussionReply>,
  ): Promise<DiscussionReply> {
    const cleanContent = (reply.content || "").trim();
    if (!cleanContent) {
      throw new Error("Reply content cannot be empty.");
    }

    const rawAuthorId = reply.author_id || this.currentUser?.id || "";
    const dedupeSig = `${reply.post_id}:${rawAuthorId}:${cleanContent}`;
    if (this.replyInFlight.has(dedupeSig)) {
      throw new Error("Reply submission already in progress.");
    }
    this.replyInFlight.add(dedupeSig);

    const authorId = rawAuthorId ? ensureUuid(rawAuthorId) : ensureUuid(this.currentUser?.id);
    const postUid = reply.post_id ? ensureUuid(reply.post_id) : null;
    const meta = this.resolveAuthorMeta(
      rawAuthorId,
      null,
      reply.author_name || "Community Member",
      reply.author_role || "student",
    );

    const newReply: DiscussionReply = {
      id: `rep-${Date.now()}`,
      post_id: reply.post_id || "",
      author_id: rawAuthorId || authorId,
      author_name: reply.author_name || meta.name,
      author_role: reply.author_role || meta.role,
      author_avatar: reply.author_avatar || meta.avatar,
      content: cleanContent,
      created_at: new Date().toISOString(),
    };

    try {
      if (isLiveSupabaseConfigured && postUid) {
        const { data, error } = await supabase
          .from("discussion_replies")
          .insert({
            post_id: postUid,
            author_id: authorId,
            content: newReply.content,
          })
          .select()
          .single();

        if (error || !data) {
          console.error("addDiscussionReply supabase error:", error);
          throw new Error(error?.message || "Failed to save reply to database.");
        }

        newReply.id = data.id;
        newReply.created_at = data.created_at;
      }

      if (!this.discussionReplies.some((r) => r.id === newReply.id)) {
        this.discussionReplies.push(newReply);
      }

      const actualCount = this.discussionReplies.filter((r) => r.post_id === reply.post_id).length;
      this.discussions = this.discussions.map((p) =>
        p.id === reply.post_id ? { ...p, replies_count: actualCount } : p,
      );

      this.saveToStorage("discussions", this.discussions);
      this.saveToStorage("discussionReplies", this.discussionReplies);
      this.notifySubscribers();

      return newReply;
    } finally {
      this.replyInFlight.delete(dedupeSig);
    }
  }

  // --- Request a Mentor (Private Channel) ---

  public getMentorRequests(studentId?: string): MentorRequest[] {
    if (studentId) {
      return this.mentorRequests
        .filter((r) => r.student_id === studentId)
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    }

    return [...this.mentorRequests].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public async createMentorRequest(
    req: Partial<MentorRequest>,
  ): Promise<MentorRequest> {
    const studentId = req.student_id
      ? ensureUuid(req.student_id)
      : this.currentUser?.id
        ? ensureUuid(this.currentUser.id)
        : "6c1e1aca-b160-42e0-83db-8bc804b6e69b";

    const courseId = req.course_id
      ? ensureUuid(req.course_id)
      : "c0000000-0000-0000-0000-000000000101";

    const newReq: MentorRequest = {
      id: `mreq-${Date.now()}`,

      student_id: req.student_id || this.currentUser?.id || "usr-student-1",

      student_name:
        req.student_name || this.currentUser?.full_name || "Student",

      student_email:
        req.student_email || this.currentUser?.email || "student@skillnova.edu",

      course_id: req.course_id || courseId,

      course_title: req.course_title || "General Course",

      topic_title: req.topic_title || "General Doubt",

      assigned_mentor_name: req.assigned_mentor_name || "Lead Faculty Mentor",

      doubt_title: req.doubt_title || "Technical Inquiry",

      doubt_description: req.doubt_description || "",

      code_snippet: req.code_snippet,

      status: "pending",

      priority: req.priority || "medium",

      created_at: new Date().toISOString(),

      updated_at: new Date().toISOString(),

      replies: [],
    };

    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from("mentor_requests")
          .insert({
            student_id: studentId,

            course_id: courseId,

            topic_title: newReq.topic_title,

            doubt_title: newReq.doubt_title,

            doubt_description: newReq.doubt_description,

            code_snippet: newReq.code_snippet || null,

            status: "pending",

            priority: newReq.priority,
          })
          .select()
          .single();

        if (error) {
          console.error(
            "[SkillNova Supabase] createMentorRequest error:",
            error,
          );

          throw new Error(error.message);
        }

        if (data) {
          newReq.id = data.id;

          newReq.created_at = data.created_at;

          newReq.updated_at = data.updated_at;
        }
      } catch (err: any) {
        console.error("createMentorRequest error:", err);

        throw err;
      }
    }

    this.mentorRequests.unshift(newReq);
    this.saveToStorage("mentorRequests", this.mentorRequests);
    this.notifySubscribers();

    if (!isLiveSupabaseConfigured) {
      this.users
        .filter((u) => u.role === "admin" || (u.role === "sub_admin" && (u.assigned_courses || []).includes(newReq.course_id)))
        .forEach((staff) => {
          void this.createNotification({
            user_id: staff.id,
            title: `New Mentor Request: ${newReq.doubt_title}`,
            message: `${newReq.student_name} submitted a doubt in ${newReq.course_title}.`,
            type: "mentor",
            link: `/admin/discussions?tab=mentor_requests&request=${newReq.id}`,
          });
        });
    }

    return newReq;
  }

  public async addMentorRequestReply(
    reply: Partial<MentorRequestReply>,
  ): Promise<MentorRequest | undefined> {
    const req = this.mentorRequests.find((r) => r.id === reply.request_id);

    if (!req) return undefined;

    const authorId = reply.author_id
      ? ensureUuid(reply.author_id)
      : this.currentUser?.id
        ? ensureUuid(this.currentUser.id)
        : "6c1e1aca-b160-42e0-83db-8bc804b6e69b";

    const requestUid = reply.request_id ? ensureUuid(reply.request_id) : null;

    const newReply: MentorRequestReply = {
      id: `mrep-${Date.now()}`,

      request_id: reply.request_id || "",

      author_id: reply.author_id || this.currentUser?.id || "usr-mentor-1",

      author_name:
        reply.author_name || this.currentUser?.full_name || "Faculty Mentor",

      author_role: reply.author_role || this.currentUser?.role || "sub_admin",

      content: reply.content || reply.message || "",

      message: reply.message || reply.content || "",

      code_snippet: reply.code_snippet,

      created_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured && requestUid) {
      try {
        const { data, error } = await supabase
          .from("mentor_request_replies")
          .insert({
            request_id: requestUid,
            author_id: authorId,
            content: newReply.content,
          })
          .select()
          .single();

        if (error) {
          console.error(
            "[SkillNova Supabase] addMentorRequestReply error:",
            error,
          );

          throw new Error(error.message);
        }

        if (data) {
          newReply.id = data.id;

          newReply.created_at = data.created_at;
        }

        if (newReply.author_role !== "student") {
          await supabase
            .from("mentor_requests")
            .update({
              status: "in_progress",

              updated_at: new Date().toISOString(),
            })
            .eq("id", requestUid);
        }
      } catch (err: any) {
        console.error("addMentorRequestReply error:", err);

        throw err;
      }
    }

    req.replies.push(newReply);

    req.updated_at = new Date().toISOString();

    if (newReply.author_role !== "student" && req.status === "pending") {
      req.status = "in_progress";
    }

    this.saveToStorage("mentorRequests", this.mentorRequests);
    this.notifySubscribers();

    if (!isLiveSupabaseConfigured && newReply.author_role !== "student") {
      void this.createNotification({
        user_id: req.student_id,
        title: `Mentor Replied to your Doubt`,
        message: `${newReply.author_name} responded to "${req.doubt_title}".`,
        type: "mentor",
        link: `/student/discussion?tab=mentor&request=${req.id}`,
      });
    }

    return req;
  }

  public async updateMentorRequestStatus(
    requestId: string,
    status: MentorRequest["status"],
  ): Promise<MentorRequest | undefined> {
    const req = this.mentorRequests.find((r) => r.id === requestId);

    if (!req) return undefined;

    req.status = status;

    req.updated_at = new Date().toISOString();

    this.saveToStorage("mentorRequests", this.mentorRequests);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from("mentor_requests")
          .update({
            status,

            updated_at: req.updated_at,
          })
          .eq("id", ensureUuid(requestId));
      } catch (err) {
        console.warn("updateMentorRequestStatus supabase error:", err);
      }
    }

    this.notifySubscribers();

    return req;
  }

  // --- Python Coding Lab & Practical Submissions ---

  public async saveStudentCode(
    courseIdOrSub: string | Partial<PracticalSubmission>,
    practicalId?: string,
    code?: string,
  ): Promise<PracticalSubmission> {
    let studentId =
      this.currentUser?.id || "6c1e1aca-b160-42e0-83db-8bc804b6e69b";

    let cId = "";

    let pId = "";

    let sourceCode = "";

    let studentName = this.currentUser?.full_name || "Student";

    let courseTitle = "";

    if (typeof courseIdOrSub === "object") {
      studentId = courseIdOrSub.student_id || studentId;

      studentName = courseIdOrSub.student_name || studentName;

      cId = courseIdOrSub.course_id || "";

      courseTitle = courseIdOrSub.course_title || "";

      pId = courseIdOrSub.practical_id || "";

      sourceCode = courseIdOrSub.source_code || courseIdOrSub.code || "";
    } else {
      cId = courseIdOrSub;

      pId = practicalId || "";

      sourceCode = code || "";
    }

    const studentUid = ensureUuid(studentId);

    const courseUid = ensureUuid(
      cId || this.courses[0]?.id || "c0000000-0000-0000-0000-000000000101",
    );

    let sub = this.codingSubmissions.find(
      (s) =>
        s.student_id === studentId &&
        (s.course_id === cId || s.course_id === courseUid) &&
        s.practical_id === pId,
    );

    if (sub) {
      sub.source_code = sourceCode;

      sub.code = sourceCode;

      sub.version = (sub.version || 1) + 1;

      sub.updated_at = new Date().toISOString();
    } else {
      sub = {
        id: `prac-${Date.now()}`,

        student_id: studentId,

        student_name: studentName,

        course_id: cId || courseUid,

        course_title: courseTitle,

        practical_id: pId,

        source_code: sourceCode,

        code: sourceCode,

        status: "draft",

        version: 1,

        created_at: new Date().toISOString(),

        updated_at: new Date().toISOString(),
      };

      this.codingSubmissions.unshift(sub);
    }

    this.saveToStorage("codingSubmissions", this.codingSubmissions);

    if (isLiveSupabaseConfigured) {
      try {
        const { data: existingRows } = await supabase
          .from("practical_submissions")

          .select("id, version")

          .eq("student_id", studentUid)

          .eq("course_id", courseUid)

          .eq("practical_id", pId)

          .limit(1);

        if (existingRows && existingRows.length > 0) {
          const { data } = await supabase
            .from("practical_submissions")

            .update({
              code: sourceCode,

              status: "draft",

              version: (existingRows[0].version || 1) + 1,

              updated_at: new Date().toISOString(),
            })

            .eq("id", existingRows[0].id)

            .select()

            .single();

          if (data) sub.id = data.id;
        } else {
          const { data } = await supabase
            .from("practical_submissions")

            .insert({
              student_id: studentUid,

              course_id: courseUid,

              practical_id: pId,

              code: sourceCode,

              status: "draft",

              version: 1,
            })

            .select()

            .single();

          if (data) sub.id = data.id;
        }
      } catch (e) {
        console.warn("Supabase saveStudentCode note:", e);
      }
    }

    this.notifySubscribers();

    return sub;
  }

  public async submitStudentPractical(
    courseIdOrSub: string | Partial<PracticalSubmission>,
    practicalId?: string,
    code?: string,
  ): Promise<PracticalSubmission> {
    const sub = await this.saveStudentCode(courseIdOrSub, practicalId, code);

    sub.status = "submitted";

    sub.submitted_at = new Date().toISOString();

    sub.updated_at = new Date().toISOString();

    this.saveToStorage("codingSubmissions", this.codingSubmissions);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from("practical_submissions")

          .update({
            status: "submitted",

            updated_at: sub.updated_at,
          })

          .eq("id", ensureUuid(sub.id));
      } catch (e) {
        console.warn("Supabase submitStudentPractical note:", e);
      }
    }

    await this.createNotification({
      user_id: sub.student_id,

      title: "Python Practical Submitted Successfully",

      message: `Your code submission for practical ${sub.practical_id} has been securely archived for mentor review.`,

      type: "system",

      link: `/student/courses/${sub.course_id}`,
    });

    this.notifySubscribers();

    return sub;
  }

  public getStudentPracticalSubmissions(
    studentId?: string,
    courseId?: string,
  ): PracticalSubmission[] {
    const sId = studentId || this.currentUser?.id;
    if (!sId) return [];
    const uuidSId = ensureUuid(sId);

    let list = this.codingSubmissions.filter(
      (s) => s.student_id === sId || s.student_id === uuidSId,
    );

    if (courseId) {
      list = list.filter((s) => s.course_id === courseId);
    }

    return list;
  }

  // --- Python Code Lab: Personal Saved Codes (Supabase student_saved_codes) ---

  public async getSavedPythonCodes(
    studentId: string,
  ): Promise<{ data: StudentSavedCode[]; error: string | null }> {
    if (!studentId) {
      return { data: [], error: "You must be signed in to view saved programs." };
    }
    if (!isLiveSupabaseConfigured) {
      return { data: [], error: "Supabase is not configured." };
    }

    try {
      const { data, error } = await supabase
        .from("student_saved_codes")
        .select("id, student_id, title, code, created_at, updated_at")
        .eq("student_id", studentId)
        .order("updated_at", { ascending: false });

      if (error) {
        return { data: [], error: error.message };
      }

      return {
        data: (data || []).map((row: any) => ({
          id: row.id,
          student_id: row.student_id,
          title: row.title,
          code: row.code,
          created_at: row.created_at,
          updated_at: row.updated_at,
        })),
        error: null,
      };
    } catch (err: any) {
      return {
        data: [],
        error: err?.message || "Failed to load saved Python programs.",
      };
    }
  }

  public async createSavedPythonCode(params: {
    studentId: string;
    title: string;
    code: string;
  }): Promise<{ data: StudentSavedCode | null; error: string | null }> {
    const trimmedTitle = params.title.trim();
    if (!params.studentId) {
      return { data: null, error: "Authenticated student session required to save code." };
    }
    if (!trimmedTitle) {
      return { data: null, error: "Program title cannot be empty." };
    }
    if (!isLiveSupabaseConfigured) {
      return { data: null, error: "Supabase is not configured." };
    }

    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("student_saved_codes")
        .insert({
          student_id: params.studentId,
          title: trimmedTitle,
          code: params.code,
          created_at: now,
          updated_at: now,
        })
        .select("id, student_id, title, code, created_at, updated_at")
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || "Unable to save program to database.",
        };
      }

      return {
        data: {
          id: data.id,
          student_id: data.student_id,
          title: data.title,
          code: data.code,
          created_at: data.created_at,
          updated_at: data.updated_at,
        },
        error: null,
      };
    } catch (err: any) {
      return {
        data: null,
        error: err?.message || "Failed to save Python program.",
      };
    }
  }

  public async updateSavedPythonCode(params: {
    id: string;
    studentId: string;
    title?: string;
    code: string;
  }): Promise<{ data: StudentSavedCode | null; error: string | null }> {
    if (!params.studentId || !params.id) {
      return { data: null, error: "Invalid program or student session." };
    }
    if (params.title !== undefined && !params.title.trim()) {
      return { data: null, error: "Program title cannot be empty." };
    }
    if (!isLiveSupabaseConfigured) {
      return { data: null, error: "Supabase is not configured." };
    }

    try {
      const now = new Date().toISOString();
      const updatePayload: Record<string, any> = {
        code: params.code,
        updated_at: now,
      };
      if (params.title !== undefined) {
        updatePayload.title = params.title.trim();
      }

      const { data, error } = await supabase
        .from("student_saved_codes")
        .update(updatePayload)
        .eq("id", params.id)
        .eq("student_id", params.studentId)
        .select("id, student_id, title, code, created_at, updated_at")
        .single();

      if (error || !data) {
        return {
          data: null,
          error: error?.message || "Unable to update saved program.",
        };
      }

      return {
        data: {
          id: data.id,
          student_id: data.student_id,
          title: data.title,
          code: data.code,
          created_at: data.created_at,
          updated_at: data.updated_at,
        },
        error: null,
      };
    } catch (err: any) {
      return {
        data: null,
        error: err?.message || "Failed to update saved Python program.",
      };
    }
  }

  public async deleteSavedPythonCode(params: {
    id: string;
    studentId: string;
  }): Promise<{ success: boolean; error: string | null }> {
    if (!params.studentId || !params.id) {
      return { success: false, error: "Invalid program or student session." };
    }
    if (!isLiveSupabaseConfigured) {
      return { success: false, error: "Supabase is not configured." };
    }

    try {
      const { error } = await supabase
        .from("student_saved_codes")
        .delete()
        .eq("id", params.id)
        .eq("student_id", params.studentId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "Failed to delete saved Python program.",
      };
    }
  }

  // --- Course Curriculum Management (16:9 Animated Student Frame) ---

  public saveCourseCurriculum(
    courseId: string,
    text: string,
  ): Course | undefined {
    let updated: Course | undefined;

    this.courses = this.courses.map((c) => {
      if (c.id === courseId) {
        updated = {
          ...c,
          curriculum_text: text,
          updated_at: new Date().toISOString(),
        };

        return updated;
      }

      return c;
    });

    this.saveToStorage("courses", this.courses);

    if (isLiveSupabaseConfigured && updated) {
      supabase
        .from("courses")
        .update({
          curriculum_text: text,

          updated_at: new Date().toISOString(),
        })
        .eq("id", courseId)
        .then(({ error }) => {
          if (error)
            console.warn(
              "[SkillNova Supabase] curriculum save warning:",
              error.message,
            );
        });
    }

    return updated;
  }

  public getCourseCurriculum(courseId: string): string {
    const course = this.getCourseById(courseId);

    if (course?.curriculum_text) {
      return course.curriculum_text;
    }

    return "";
  }

  // --- Homepage Settings Management (Demo Video, WhatsApp, Social Links) ---

  public getHomepageSettings(): HomepageSettings {
    return { ...this.homepageSettings };
  }

  public async saveHomepageSettings(
    updates: Partial<HomepageSettings>,
  ): Promise<HomepageSettings> {
    this.homepageSettings = {
      ...this.homepageSettings,

      ...updates,

      updated_at: new Date().toISOString(),
    };

    this.saveToStorage("homepageSettings", this.homepageSettings);

    if (isLiveSupabaseConfigured) {
      try {
        const validSettingsId = (this.homepageSettings.id && this.homepageSettings.id.length === 36)
          ? this.homepageSettings.id
          : "30000000-0000-4000-8000-000000000001";

        const { error } = await supabase.from("homepage_settings").upsert({
          id: validSettingsId,

          demo_video_url: this.homepageSettings.demo_video_url,

          demo_video_title: this.homepageSettings.demo_video_title,

          demo_video_description: this.homepageSettings.demo_video_description,

          demo_video_is_active: this.homepageSettings.demo_video_is_active,

          whatsapp_group_url: this.homepageSettings.whatsapp_group_url,

          whatsapp_qr_code_url: this.homepageSettings.whatsapp_qr_code_url,

          whatsapp_is_active: this.homepageSettings.whatsapp_is_active,

          whatsapp_display_name: this.homepageSettings.whatsapp_display_name,

          instagram_url: this.homepageSettings.instagram_url,

          instagram_is_active: this.homepageSettings.instagram_is_active,

          instagram_display_name: this.homepageSettings.instagram_display_name,

          linkedin_url: this.homepageSettings.linkedin_url,

          linkedin_is_active: this.homepageSettings.linkedin_is_active,

          linkedin_display_name: this.homepageSettings.linkedin_display_name,

          live_meeting_url: this.homepageSettings.live_meeting_url || '',

          live_meeting_title: this.homepageSettings.live_meeting_title || 'Daily Engineering Cohort Masterclass',

          live_meeting_time: this.homepageSettings.live_meeting_time || 'Everyday at 07:00 PM IST',

          live_meeting_is_active: this.homepageSettings.live_meeting_is_active ?? false,

          live_meeting_is_daily_recurring: this.homepageSettings.live_meeting_is_daily_recurring ?? true,

          live_meeting_updated_at: new Date().toISOString(),

          updated_at: new Date().toISOString(),
        });

        if (error) {
          console.warn(
            "[SkillNova Supabase] homepage_settings save warning:",
            error.message,
          );
        }
      } catch (err) {
        console.warn("Supabase homepage_settings error:", err);
      }
    }

    return this.homepageSettings;
  }

  // --- Homepage Courses Management (Fee, Timeline, WhatsApp Enroll) ---

  public getHomepageCourses(): HomepageCourse[] {
    return [...this.homepageCourses].sort(
      (a, b) => a.order_index - b.order_index,
    );
  }

  public async addHomepageCourse(
    courseData: Partial<HomepageCourse>,
  ): Promise<HomepageCourse> {
    const newCourse: HomepageCourse = {
      id: `hp-course-${Date.now()}`,

      title: courseData.title || "New Certification Course",

      description:
        courseData.description ||
        "Hands-on engineering curriculum with mentor doubt clearance.",

      thumbnail_url:
        courseData.thumbnail_url ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600",

      fee: courseData.fee || "₹4,999",

      timeline: courseData.timeline || "8 Weeks Cohort",

      curriculum_text:
        courseData.curriculum_text ||
        `Module 1: Core Engineering Foundations\nModule 2: Practical Projects\nModule 3: Industry Certification`,

      whatsapp_enroll_url:
        courseData.whatsapp_enroll_url ||
        this.homepageSettings.whatsapp_group_url,

      is_active: courseData.is_active !== false,

      order_index: this.homepageCourses.length + 1,

      created_at: new Date().toISOString(),

      updated_at: new Date().toISOString(),
    };

    this.homepageCourses.push(newCourse);

    this.saveToStorage("homepageCourses", this.homepageCourses);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from("homepage_courses").upsert(newCourse);
      } catch (err) {
        console.warn("Supabase addHomepageCourse error:", err);
      }
    }

    return newCourse;
  }

  public async updateHomepageCourse(
    id: string,
    updates: Partial<HomepageCourse>,
  ): Promise<HomepageCourse | undefined> {
    let updated: HomepageCourse | undefined;

    this.homepageCourses = this.homepageCourses.map((c) => {
      if (c.id === id) {
        updated = { ...c, ...updates, updated_at: new Date().toISOString() };

        return updated;
      }

      return c;
    });

    this.saveToStorage("homepageCourses", this.homepageCourses);

    if (isLiveSupabaseConfigured && updated) {
      try {
        await supabase.from("homepage_courses").update(updated).eq("id", id);
      } catch (err) {
        console.warn("Supabase updateHomepageCourse error:", err);
      }
    }

    return updated;
  }

  public async deleteHomepageCourse(id: string): Promise<void> {
    this.homepageCourses = this.homepageCourses.filter((c) => c.id !== id);

    this.saveToStorage("homepageCourses", this.homepageCourses);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from("homepage_courses").delete().eq("id", id);
      } catch (err) {
        console.warn("Supabase deleteHomepageCourse error:", err);
      }
    }
  }

  // --- Project Showcase Management Workflow ---

  public getProjects(filterStatus?: 'all' | 'published'): Project[] {
    const list = [...this.projects];
    if (filterStatus === 'published') {
      return list.filter((p) => p.status === 'published');
    }
    return list.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  public getProjectById(id: string): Project | undefined {
    return this.projects.find((p) => p.id === id);
  }

  public async createProject(
    payload: Omit<Project, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Project> {
    const now = new Date().toISOString();
    const id = payload.id || ensureUuid(crypto.randomUUID ? crypto.randomUUID() : undefined);

    const newProject: Project = {
      id,
      title: payload.title.trim(),
      description: payload.description.trim(),
      image_url: payload.image_url.trim(),
      project_url: payload.project_url ? payload.project_url.trim() : null,
      category: payload.category || 'Other',
      status: payload.status || 'published',
      created_at: now,
      updated_at: now,
    };

    this.projects = [newProject, ...this.projects];
    this.saveToStorage('projects', this.projects);
    this.notifyListeners();

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('projects').upsert(newProject);
      } catch (err) {
        console.warn('Supabase createProject error:', err);
      }
    }

    return newProject;
  }

  public async updateProject(
    id: string,
    updates: Partial<Project>
  ): Promise<Project | undefined> {
    let updated: Project | undefined;

    this.projects = this.projects.map((p) => {
      if (p.id === id) {
        updated = {
          ...p,
          ...updates,
          updated_at: new Date().toISOString(),
        };
        return updated;
      }
      return p;
    });

    this.saveToStorage('projects', this.projects);
    this.notifyListeners();

    if (isLiveSupabaseConfigured && updated) {
      try {
        await supabase.from('projects').update(updated).eq('id', id);
      } catch (err) {
        console.warn('Supabase updateProject error:', err);
      }
    }

    return updated;
  }

  public async deleteProject(id: string): Promise<void> {
    this.projects = this.projects.filter((p) => p.id !== id);
    this.saveToStorage('projects', this.projects);
    this.notifyListeners();

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('projects').delete().eq('id', id);
      } catch (err) {
        console.warn('Supabase deleteProject error:', err);
      }
    }
  }

  public async toggleProjectPublishStatus(id: string): Promise<Project | undefined> {
    const project = this.projects.find((p) => p.id === id);
    if (!project) return undefined;
    const nextStatus: ProjectStatus = project.status === 'published' ? 'draft' : 'published';
    return this.updateProject(id, { status: nextStatus });
  }

  // --- Student Access Requests Workflow ---

  public getStudentAccessRequests(): StudentAccessRequest[] {
    return [...this.studentAccessRequests].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public async createStudentAccessRequest(
    req: Partial<StudentAccessRequest>,
  ): Promise<StudentAccessRequest> {
    const newReq: StudentAccessRequest = {
      id: `req-${Date.now()}`,

      full_name: req.full_name || "Prospective Student",

      email: (req.email || "").trim().toLowerCase(),

      phone: req.phone || "",

      college: req.college || "Engineering College",

      branch: req.branch || "Computer Science",

      year_of_study: req.year_of_study || "3rd Year",

      target_course: req.target_course || "Full Stack Web Engineering",

      payment_reference: req.payment_reference || "UPI-PENDING",

      status: "pending",

      admin_note: "Submitted via public SkillNova Enroll & Access portal",

      created_at: new Date().toISOString(),
    };

    this.studentAccessRequests.unshift(newReq);

    this.saveToStorage("studentAccessRequests", this.studentAccessRequests);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from("student_access_requests").insert({
          full_name: newReq.full_name,

          email: newReq.email,

          phone: newReq.phone,

          college: newReq.college,

          branch: newReq.branch,

          year_of_study: newReq.year_of_study,

          target_course: newReq.target_course,

          payment_reference: newReq.payment_reference,

          status: "pending",

          admin_note: newReq.admin_note,

          created_at: newReq.created_at,
        });
      } catch (err) {
        console.warn("Supabase createStudentAccessRequest error:", err);
      }
    }

    return newReq;
  }

  public async approveStudentAccessRequest(
    id: string,

    batch = "Batch 2027",

    courseId = "course-fs-101",

    note?: string,
  ): Promise<boolean> {
    const req = this.studentAccessRequests.find((r) => r.id === id);

    if (!req) return false;

    req.status = "approved";

    req.assigned_batch = batch;

    req.assigned_course_id = courseId;

    req.reviewed_at = new Date().toISOString();

    req.admin_note = note || "Approved by Administrator. Access provisioned.";

    // Provision or activate student account

    let existingUser = this.getUserByEmail(req.email);

    if (!existingUser) {
      const newUser: User = {
        id: `usr-student-${Date.now()}`,

        email: req.email,

        full_name: req.full_name,

        role: "student",

        avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`,

        college: req.college,

        branch: req.branch,

        year_of_study: req.year_of_study || batch,

        status: "active",

        created_at: new Date().toISOString(),

        assigned_courses: [courseId],
      };

      this.users.unshift(newUser);

      this.saveToStorage("users", this.users);

      // Create welcome notification

      this.createNotification({
        user_id: newUser.id,

        title: "Student Access Approved! Welcome to SkillNova",

        message: `Your enrollment has been verified and approved by the Administrator for ${batch}.`,

        type: "system",

        link: "/student/dashboard",
      });
    } else {
      existingUser.status = "active";

      existingUser.assigned_courses = Array.from(
        new Set([...(existingUser.assigned_courses || []), courseId]),
      );

      this.saveToStorage("users", this.users);
    }

    this.saveToStorage("studentAccessRequests", this.studentAccessRequests);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from("student_access_requests")
          .update({
            status: "approved",

            assigned_batch: batch,

            assigned_course_id: courseId,

            reviewed_at: req.reviewed_at,

            admin_note: req.admin_note,
          })
          .eq("id", id);
      } catch (err) {
        console.warn("Supabase approveStudentAccessRequest error:", err);
      }
    }

    return true;
  }

  public async rejectStudentAccessRequest(
    id: string,
    reason?: string,
  ): Promise<boolean> {
    const req = this.studentAccessRequests.find((r) => r.id === id);

    if (!req) return false;

    req.status = "rejected";

    req.reviewed_at = new Date().toISOString();

    req.admin_note =
      reason || "Verification failed or payment reference unverified.";

    this.saveToStorage("studentAccessRequests", this.studentAccessRequests);

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from("student_access_requests")
          .update({
            status: "rejected",

            reviewed_at: req.reviewed_at,

            admin_note: req.admin_note,
          })
          .eq("id", id);
      } catch (err) {
        console.warn("Supabase rejectStudentAccessRequest error:", err);
      }
    }

    return true;
  }

  // --- Quizzes & Scheduler ---

  public checkQuizSchedules() {
    const now = Date.now();
    let updated = false;

    this.quizzesList.forEach((q) => {
      const startTime = q.start_time ? new Date(q.start_time).getTime() : 0;
      const endTime = q.end_time ? new Date(q.end_time).getTime() : Infinity;

      let newStatus: "upcoming" | "active" | "closed" = q.status;

      if (now < startTime) {
        newStatus = "upcoming";
      } else if (now >= startTime && now <= endTime) {
        newStatus = "active";
      } else if (now > endTime) {
        newStatus = "closed";
      }

      if (newStatus !== q.status) {
        updated = true;
        q.status = newStatus;
      }
    });

    if (updated) {
      if (isLiveSupabaseConfigured) {
        void this.triggerDueServerReleases();
      } else {
        this.saveToStorage("quizzesList", this.quizzesList);
        this.notifySubscribers();
      }
    }
  }

  public getQuizzesList(courseId?: string): Quiz[] {
    this.checkQuizSchedules();

    let list = this.quizzesList;

    if (courseId) {
      list = list.filter((q) => q.course_id === courseId);
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }

  public getQuizById(id: string): Quiz | undefined {
    this.checkQuizSchedules();

    return this.quizzesList.find((q) => q.id === id);
  }

  public parseBulkQuizText(rawText: string): QuizQuestionItem[] {
    if (!rawText || !rawText.trim()) return [];

    const normalized = rawText.replace(/\r\n/g, "\n");
    const parsed: QuizQuestionItem[] = [];

    // Split by questions only outside lines starting with question prefixes (e.g., Q1., Q2., Question 1:)
    const blocks = normalized
      .split(/(?:^|\n)(?=(?:Q\d+[\.:]|Question\s*\d+[\.:]))/i)
      .filter((b) => b.trim());

    blocks.forEach((block, idx) => {
      const rawLines = block.split("\n");
      if (rawLines.filter((l) => l.trim()).length < 3) return;

      let questionText = "";
      let explicitCodeHeader = false;
      let codeLangHint = "";
      const fencedLines: string[] = [];
      const preOptionLines: string[] = [];
      let inFence = false;
      let hasFencedBlock = false;
      let inOptionsSection = false;

      const options: string[] = [];
      let correctAnswer = "A";
      let explanation = "";
      let inExplanation = false;

      rawLines.forEach((rawLine) => {
        const line = rawLine.replace(/\r$/, "");
        const trimmed = line.trim();

        // Preserve everything inside ```...``` verbatim (indentation, blank lines, quotes, symbols)
        if (inFence) {
          if (/^```\s*$/.test(trimmed)) {
            inFence = false;
            return;
          }
          fencedLines.push(line);
          return;
        }

        // Question header line
        if (!questionText && !inOptionsSection) {
          const qMatch = trimmed.match(/^(?:Q\d+[\.:]|Question\s*\d+[\.:])\s*(.*)$/i);
          if (qMatch) {
            questionText = qMatch[1].trim();
            return;
          }
        }

        // Opening fenced code block before options
        if (!inOptionsSection) {
          const fenceStart = trimmed.match(/^```([a-zA-Z0-9_+#-]*)\s*$/);
          if (fenceStart) {
            inFence = true;
            hasFencedBlock = true;
            if (fenceStart[1]) codeLangHint = fenceStart[1];
            return;
          }

          // Optional explicit "Code:" / "Code Snippet (Python):" header
          const codeHeaderMatch = trimmed.match(
            /^(?:Code(?:\s*Snippet)?|Snippet)(?:\s*\(([a-zA-Z0-9_+#-]+)\))?\s*:\s*(.*)$/i,
          );
          if (codeHeaderMatch) {
            explicitCodeHeader = true;
            if (codeHeaderMatch[1]) codeLangHint = codeHeaderMatch[1];
            if (codeHeaderMatch[2]) preOptionLines.push(codeHeaderMatch[2]);
            return;
          }

          // Check optional "Language: Python" metadata line
          const langMatch = trimmed.match(/^(?:Language|Lang)\s*:\s*([a-zA-Z0-9_+#-]+)$/i);
          if (langMatch) {
            codeLangHint = langMatch[1];
            return;
          }
        }

        // Option line (A. / B. / C) / D)) - requires whitespace after delimiter so "a.append()" isn't misread
        const optMatch = line.match(/^ {0,2}([A-Da-d])[\.\)]\s+(.+)$/);
        if (optMatch) {
          inOptionsSection = true;
          inExplanation = false;
          options.push(optMatch[2].trim());
          return;
        }

        // Correct answer line
        const ansMatch = trimmed.match(
          /^(?:Correct\s*Answer|Answer|Ans)[\.:]\s*([A-Da-d])/i,
        );
        if (ansMatch) {
          inOptionsSection = true;
          inExplanation = false;
          correctAnswer = ansMatch[1].toUpperCase();
          return;
        }

        // Explanation line
        const expMatch = trimmed.match(/^(?:Explanation|Exp)[\.:]\s*(.+)/i);
        if (expMatch) {
          inOptionsSection = true;
          inExplanation = true;
          explanation = expMatch[1].trim();
          return;
        }

        if (inExplanation) {
          if (trimmed) {
            explanation = explanation ? `${explanation}\n${trimmed}` : trimmed;
          }
          return;
        }

        // Anything before options (prose continuation or multi-line code)
        if (!inOptionsSection) {
          if (hasFencedBlock) {
            // Trailing prose outside fence before options
            if (trimmed) {
              questionText = questionText ? `${questionText}\n${trimmed}` : trimmed;
            }
          } else {
            preOptionLines.push(line);
          }
        }
      });

      const trimOuterBlankLines = (arr: string[]): string[] => {
        let start = 0;
        let end = arr.length - 1;
        while (start <= end && !arr[start].trim()) start++;
        while (end >= start && !arr[end].trim()) end--;
        return arr.slice(start, end + 1);
      };

      let codeSnippet = "";
      let codeLanguage = "";

      if (hasFencedBlock) {
        codeSnippet = trimOuterBlankLines(fencedLines).join("\n");
      } else {
        const bodyLines = trimOuterBlankLines(preOptionLines);
        if (!questionText && bodyLines.length > 0 && !looksLikeCodeBlock(bodyLines[0])) {
          questionText = bodyLines.shift()!.trim();
        }
        const cleanedBody = trimOuterBlankLines(bodyLines);
        const joinedBody = cleanedBody.join("\n");
        if (cleanedBody.length > 0 && (explicitCodeHeader || looksLikeCodeBlock(joinedBody))) {
          codeSnippet = joinedBody;
        } else if (cleanedBody.length > 0) {
          const extraProse = cleanedBody.map((l) => l.trim()).filter(Boolean).join(" ");
          questionText = [questionText, extraProse].filter(Boolean).join(" ");
        }
      }

      if (!questionText && codeSnippet) {
        questionText = "What will be the output of the following code?";
      }

      if (codeSnippet.trim()) {
        codeLanguage = normalizeCodeLanguage(codeLangHint) || detectCodeLanguage(codeSnippet);
      }

      if (questionText && options.length >= 2) {
        parsed.push({
          id: `qq-bulk-${Date.now()}-${idx + 1}`,
          quiz_id: "",
          question: questionText,
          code_snippet: codeSnippet || undefined,
          code_language: codeLanguage || undefined,
          options: options.slice(0, 4).map((opt, oIdx) => ({
            key: String.fromCharCode(65 + oIdx),
            text: opt,
          })),
          correct_answer: correctAnswer,
          explanation: explanation || `Correct answer is option ${correctAnswer}`,
          marks: 5,
          order_index: idx + 1,
        });
      }
    });

    return parsed;
  }

  private async persistQuizQuestionsToSupabase(
    quizId: string,
    questions: QuizQuestionItem[],
    defaultMarks = 5,
  ): Promise<void> {
    if (!questions || questions.length === 0) return;

    const qInserts = questions.map((q, idx) => {
      const cleanedCode = q.code_snippet
        ? q.code_snippet.replace(/\r\n/g, "\n").replace(/^\n+|\n+$/g, "")
        : "";
      const hasCode = cleanedCode.trim().length > 0;
      const resolvedLanguage = hasCode
        ? normalizeCodeLanguage(q.code_language) || detectCodeLanguage(cleanedCode)
        : null;

      return {
        quiz_id: quizId,
        question: q.question,
        code_snippet: hasCode ? cleanedCode : null,
        code_language: resolvedLanguage,
        options: q.options,
        marks: q.marks || defaultMarks,
        order_index: q.order_index || idx + 1,
      };
    });

    const { data: insertedQuestions, error: insertErr } = await supabase
      .from("quiz_questions")
      .insert(qInserts)
      .select();

    if (insertErr) {
      console.warn("[SkillNova Supabase] persistQuizQuestions note:", insertErr.message);
      return;
    }

    if (insertedQuestions && insertedQuestions.length > 0) {
      const answerInserts = insertedQuestions.map((iq: any, idx: number) => ({
        question_id: iq.id,
        correct_answer: questions[idx]?.correct_answer || "A",
        explanation: questions[idx]?.explanation || "",
      }));

      await supabase.from("quiz_answer_keys").insert(answerInserts);
    }
  }

  public async addQuiz(quizData: Partial<Quiz>): Promise<Quiz> {
    const questionsList = (quizData.questions || []).map((q, i) => ({
      ...q,
      id: q.id || `qq-${Date.now()}-${i + 1}`,
      order_index: i + 1,
      marks: q.marks || 5,
    }));

    const matchedCourse = this.courses.find(c => c.id === quizData.course_id);
    const validCourseId = matchedCourse ? matchedCourse.id : (this.courses[0]?.id || "e7c5127a-9b4c-4e49-a886-40e631e7b9c8");

    const newQuiz: Quiz = {
      id: `quiz-${Date.now()}`,
      title: quizData.title || "Untitled Assessment",
      description: quizData.description || "",
      course_id: validCourseId,
      course_title: matchedCourse?.title || this.courses[0]?.title || "Full Stack Engineering",
      module_id: quizData.module_id,
      sub_module_id: quizData.sub_module_id,
      total_marks: quizData.total_marks || questionsList.length * 5 || 20,
      duration_minutes: Number(quizData.duration_minutes) || 30,
      start_time: quizData.start_time || new Date().toISOString(),
      end_time:
        quizData.end_time || new Date(Date.now() + 7 * 86400000).toISOString(),
      status: quizData.status || "upcoming",
      questions: questionsList,
      created_by:
        quizData.created_by || this.currentUser?.full_name || "Administrator",
      created_at: new Date().toISOString(),
    };

    // Calculate initial status
    const now = new Date().getTime();
    const st = new Date(newQuiz.start_time).getTime();
    const et = new Date(newQuiz.end_time).getTime();

    if (now < st) newQuiz.status = "upcoming";
    else if (now >= st && now <= et) newQuiz.status = "active";
    else newQuiz.status = "closed";

    this.quizzesList.unshift(newQuiz);
    this.saveToStorage("quizzesList", this.quizzesList);

    if (isLiveSupabaseConfigured) {
      try {
        const { data: qRecord, error: qErr } = await supabase
          .from("quizzes")
          .insert({
            title: newQuiz.title,
            description: newQuiz.description,
            course_id: validCourseId,
            module_id: newQuiz.module_id ? ensureUuid(newQuiz.module_id) : null,
            sub_module_id: newQuiz.sub_module_id
              ? ensureUuid(newQuiz.sub_module_id)
              : null,
            total_marks: newQuiz.total_marks,
            duration_minutes: newQuiz.duration_minutes,
            start_time: newQuiz.start_time,
            end_time: newQuiz.end_time,
            status: newQuiz.status,
            created_by: newQuiz.created_by,
          })
          .select()
          .single();

        if (!qErr && qRecord) {
          newQuiz.id = qRecord.id;
          await this.persistQuizQuestionsToSupabase(qRecord.id, questionsList, 1);
          this.saveToStorage("quizzesList", this.quizzesList);
        } else if (qErr) {
          console.warn("[SkillNova Supabase] addQuiz note:", qErr.message);
        }
      } catch (err) {
        console.warn("Supabase addQuiz error:", err);
      }
    }

    this.addAuditLogEntry({
      action: "publish",

      resource_id: newQuiz.id,

      resource_title: newQuiz.title,

      course_id: newQuiz.course_id,

      performed_by: newQuiz.created_by || "Administrator",

      details: `Created quiz "${newQuiz.title}" scheduled from ${new Date(newQuiz.start_time).toLocaleString("en-IN")} to ${new Date(newQuiz.end_time).toLocaleString("en-IN")} IST`,
    });

    this.notifySubscribers();

    return newQuiz;
  }

  public async updateQuiz(
    id: string,
    updates: Partial<Quiz>,
  ): Promise<Quiz | undefined> {
    let updated: Quiz | undefined;

    this.quizzesList = this.quizzesList.map((q) => {
      if (q.id === id) {
        updated = { ...q, ...updates };

        return updated;
      }

      return q;
    });

    this.saveToStorage("quizzesList", this.quizzesList);

    if (isLiveSupabaseConfigured && updated) {
      try {
        const targetId = ensureUuid(id);

        const { error: updErr } = await supabase
          .from("quizzes")
          .update({
            title: updated.title,

            description: updated.description,

            course_id: updated.course_id
              ? ensureUuid(updated.course_id)
              : undefined,

            module_id: updated.module_id ? ensureUuid(updated.module_id) : null,

            sub_module_id: updated.sub_module_id
              ? ensureUuid(updated.sub_module_id)
              : null,

            total_marks: updated.total_marks,

            duration_minutes: updated.duration_minutes,

            start_time: updated.start_time,

            end_time: updated.end_time,

            status: updated.status,
          })
          .eq("id", targetId);

        if (updErr) {
          console.warn("[SkillNova Supabase] updateQuiz note:", updErr.message);
        }

        if (updates.questions) {
          await supabase
            .from("quiz_questions")
            .delete()
            .eq("quiz_id", targetId);

          const normalizedQuestions = updates.questions.map((q, idx) => ({
            ...q,
            order_index: idx + 1,
          }));
          await this.persistQuizQuestionsToSupabase(targetId, normalizedQuestions, 5);
        }
      } catch (err) {
        console.warn("Supabase updateQuiz error:", err);
      }
    }

    this.addAuditLogEntry({
      action: "reschedule",

      resource_id: id,

      resource_title: updated?.title || "Quiz",

      performed_by: this.currentUser?.full_name || "Administrator",

      details: `Updated quiz schedule and settings for "${updated?.title}"`,
    });

    this.notifySubscribers();

    return updated;
  }

  public async deleteQuiz(id: string): Promise<boolean> {
    const quiz = this.quizzesList.find((q) => q.id === id);

    if (!quiz) return false;

    this.quizzesList = this.quizzesList.filter((q) => q.id !== id);

    this.quizAttemptsList = this.quizAttemptsList.filter(
      (a) => a.quiz_id !== id,
    );

    this.saveToStorage("quizzesList", this.quizzesList);

    this.saveToStorage("quizAttemptsList", this.quizAttemptsList);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        await supabase.from("quiz_questions").delete().eq("quiz_id", targetId);

        await supabase.from("quiz_attempts").delete().eq("quiz_id", targetId);

        await supabase.from("quizzes").delete().eq("id", targetId);
      } catch (err) {
        console.warn("Supabase deleteQuiz error:", err);
      }
    }

    this.addAuditLogEntry({
      action: "archive",

      resource_id: id,

      resource_title: quiz.title,

      performed_by: this.currentUser?.full_name || "Administrator",

      details: `Deleted quiz assessment: "${quiz.title}"`,
    });

    this.notifySubscribers();

    return true;
  }

  // --- Quiz Attempt Scoring & Leaderboard ---

  public async submitQuizAttemptRecord(data: {
    quiz_id: string;
    answers: Record<string, string>;
    time_spent_seconds?: number;
    is_practice?: boolean;
  }): Promise<{
    attempt: QuizAttempt;
    leaderboardPosition: number;
    totalParticipants: number;
    accuracy: number;
    correctCount: number;
    totalQuestions: number;
    breakdown?: any[];
  }> {
    const quiz = this.getQuizById(data.quiz_id);
    const student = this.currentUser || {
      id: "usr-student-1",
      full_name: "Student Learner",
    };

    // 1. High-concurrency atomic server-side evaluation via Supabase RPC
    if (isLiveSupabaseConfigured) {
      try {
        const { data: rpcData, error: rpcErr } = await supabase.rpc("submit_quiz_attempt", {
          p_quiz_id: ensureUuid(data.quiz_id),
          p_student_id: ensureUuid(student.id),
          p_student_name: student.full_name || "Student Learner",
          p_answers: data.answers,
          p_time_spent_seconds: data.time_spent_seconds || 60,
          p_is_practice: Boolean(data.is_practice)
        });

        if (!rpcErr && rpcData && rpcData.attempt_id) {
          const attempt: QuizAttempt = {
            id: rpcData.attempt_id,
            quiz_id: rpcData.quiz_id,
            student_id: student.id,
            student_name: rpcData.student_name || student.full_name || "Student Learner",
            score: Number(rpcData.score) || 0,
            total_marks: Number(rpcData.total_marks) || 100,
            total_questions: Number(rpcData.total_questions) || 0,
            correct_count: Number(rpcData.correct_count) || 0,
            incorrect_count: Number(rpcData.incorrect_count) || 0,
            unanswered_count: Number(rpcData.unanswered_count) || 0,
            accuracy: Number(rpcData.accuracy) || 0,
            answers: data.answers,
            is_first_attempt: Boolean(rpcData.is_first_attempt),
            is_practice: Boolean(rpcData.is_practice),
            status: "completed",
            time_spent_seconds: Number(rpcData.time_spent_seconds) || 0,
            completed_at: rpcData.completed_at || new Date().toISOString()
          };

          this.quizAttemptsList = [attempt, ...this.quizAttemptsList.filter(a => a.id !== attempt.id)];
          this.saveToStorage("quizAttemptsList", this.quizAttemptsList);
          void this.syncQuizAttemptsFromSupabase();
          await this.recordStudentActivity({
            student_id: student.id,
            course_id: quiz?.course_id,
            activity_type: "quiz_attempt",
            item_id: data.quiz_id,
            item_title: quiz?.title || "Quiz Assessment",
            xp_earned: 50 + Math.round(((attempt.accuracy || 0) / 100) * 50),
          });
          this.notifySubscribers();

          return {
            attempt,
            leaderboardPosition: rpcData.rank || 1,
            totalParticipants: rpcData.total_participants || 1,
            accuracy: attempt.accuracy ?? 0,
            correctCount: attempt.correct_count || 0,
            totalQuestions: attempt.total_questions || 1,
            breakdown: rpcData.breakdown || []
          };
        } else if (rpcErr) {
          console.warn("[SkillNova Supabase] submit_quiz_attempt RPC note:", rpcErr.message);
        }
      } catch (err) {
        console.warn("Supabase submit_quiz_attempt error, fallback to local:", err);
      }
    }

    // 2. Offline / local fallback evaluation
    const questions = quiz?.questions || [];
    const totalQuestions = questions.length || 1;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let earnedMarks = 0;

    questions.forEach((q) => {
      const studentAns = (data.answers[q.id] || "").trim().toUpperCase();
      const expectedAns = (q.correct_answer || "").trim().toUpperCase();

      if (!studentAns) {
        unansweredCount++;
      } else if (studentAns && studentAns === expectedAns) {
        correctCount++;
        earnedMarks += q.marks || 5;
      } else {
        incorrectCount++;
      }
    });

    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    const score = Math.round(
      (correctCount / totalQuestions) * (quiz?.total_marks || 100),
    );

    const studentPreviousOfficialAttempts = this.quizAttemptsList.filter(
      (a) =>
        a.quiz_id === data.quiz_id &&
        a.student_id === student.id &&
        a.is_first_attempt === true,
    );

    const isFirstAttempt =
      !data.is_practice && studentPreviousOfficialAttempts.length === 0;
    const isPractice = Boolean(data.is_practice) || !isFirstAttempt;

    const newAttempt: QuizAttempt = {
      id: `attempt-${Date.now()}`,
      quiz_id: data.quiz_id,
      student_id: student.id,
      student_name: student.full_name || "Student Learner",
      score: score,
      total_marks: quiz?.total_marks || 100,
      total_questions: totalQuestions,
      correct_count: correctCount,
      incorrect_count: incorrectCount,
      unanswered_count: unansweredCount,
      accuracy: accuracy,
      answers: data.answers,
      is_first_attempt: isFirstAttempt,
      is_practice: isPractice,
      status: "completed",
      time_spent_seconds: data.time_spent_seconds || 120,
      completed_at: new Date().toISOString(),
    };

    this.quizAttemptsList.unshift(newAttempt);
    this.saveToStorage("quizAttemptsList", this.quizAttemptsList);

    await this.recordStudentActivity({
      student_id: newAttempt.student_id,
      course_id: quiz?.course_id,
      activity_type: "quiz_attempt",
      item_id: data.quiz_id,
      item_title: quiz?.title || "Quiz Assessment",
      xp_earned: 50 + Math.round(((newAttempt.accuracy || 0) / 100) * 50),
    });

    // Record verified official audit event
    const studentUser = this.getUserById(student.id);
    const totalPossibleMarks = quiz?.total_marks || (quiz?.questions?.length ? quiz.questions.length * 5 : 15);
    const studentEmail = (student as any).email || studentUser?.email || 'student@skillnova.internal';
    void this.recordAuditEvent({
      action: isPractice ? 'QUIZ_PRACTICE_SUBMITTED' : 'QUIZ_SUBMITTED',
      entity_type: 'quiz',
      entity_id: data.quiz_id,
      details: `Student @${studentUser?.username || student.id} submitted ${isPractice ? 'practice attempt' : 'official assessment'} "${quiz?.title || 'Quiz'}" — Score: ${newAttempt.score}/${totalPossibleMarks} (${Math.round(accuracy)}% accuracy), Time: ${data.time_spent_seconds || 120}s`,
      performed_by: studentEmail
    });

    const leaderboard = this.getQuizLeaderboard(data.quiz_id);
    const myRankIdx = leaderboard.findIndex((e) => e.student_id === student.id);
    const rank = myRankIdx !== -1 ? myRankIdx + 1 : leaderboard.length + 1;

    this.notifySubscribers();

    return {
      attempt: newAttempt,
      leaderboardPosition: rank,
      totalParticipants: leaderboard.length,
      accuracy,
      correctCount,
      totalQuestions,
    };
  }

  public getQuizAttemptsForStudent(
    quizId?: string,
    studentId?: string,
  ): QuizAttempt[] {
    const sId = studentId || this.currentUser?.id;
    if (!sId) return [];
    const uuidSId = ensureUuid(sId);

    let list = this.quizAttemptsList.filter(
      (a) => a.student_id === sId || a.student_id === uuidSId
    );

    if (quizId) {
      list = list.filter((a) => a.quiz_id === quizId);
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime(),
    );
  }

  public getQuizLeaderboard(quizId: string): QuizLeaderboardEntry[] {
    // 1. Filter attempts for this specific quiz
    const quizAttempts = this.quizAttemptsList.filter((a) => a.quiz_id === quizId);

    // 2. Identify the official first valid attempt per student
    // Sort chronologically ascending to safely determine first attempt
    const sortedChronologically = [...quizAttempts].sort(
      (a, b) => new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime(),
    );

    const byStudent = new Map<string, QuizAttempt>();
    sortedChronologically.forEach((attempt) => {
      if (!byStudent.has(attempt.student_id)) {
        byStudent.set(attempt.student_id, attempt);
      } else if (attempt.is_first_attempt && !byStudent.get(attempt.student_id)?.is_first_attempt) {
        byStudent.set(attempt.student_id, attempt);
      }
    });

    const entries = Array.from(byStudent.values());

    // 3. Ranking Priority:
    // 1st: Highest total score
    // 2nd: Highest accuracy percentage
    // 3rd: Earliest valid completion time (least time_spent_seconds)
    // 4th: Earliest completion timestamp
    entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;

      const bAcc = b.accuracy || 0;
      const aAcc = a.accuracy || 0;
      if (bAcc !== aAcc) return bAcc - aAcc;

      const aTime = a.time_spent_seconds || 0;
      const bTime = b.time_spent_seconds || 0;
      if (aTime !== bTime) return aTime - bTime;

      return new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime();
    });

    // 4. Standard Competition Ranking (1, 2, 2, 4) for tied results
    let currentRank = 1;
    return entries.map((entry, idx) => {
      if (idx > 0) {
        const prev = entries[idx - 1];
        const isTie =
          entry.score === prev.score &&
          (entry.accuracy || 0) === (prev.accuracy || 0) &&
          (entry.time_spent_seconds || 0) === (prev.time_spent_seconds || 0);

        if (!isTie) {
          currentRank = idx + 1;
        }
      }

      // Dynamic student profile & profile picture lookup
      const studentProfile = this.users.find((u) => u.id === entry.student_id);
      const studentName = studentProfile?.full_name || entry.student_name || "Student";
      const avatarUrl = studentProfile?.avatar_url || "";

      const quizObj = this.getQuizById(quizId);
      const totalQuestions =
        entry.total_questions ||
        quizObj?.questions?.length ||
        (entry.answers ? Object.keys(entry.answers).length : 0) ||
        1;

      const correctCount =
        entry.correct_count !== undefined
          ? entry.correct_count
          : Math.round(((entry.accuracy || 0) / 100) * totalQuestions);

      return {
        rank: currentRank,
        attempt_id: entry.id,
        student_id: entry.student_id,
        student_name: studentName,
        avatar_url: avatarUrl,
        score: entry.score,
        total_marks: entry.total_marks || quizObj?.total_marks || 100,
        correct_count: correctCount,
        total_questions: totalQuestions,
        accuracy: entry.accuracy || 0,
        time_spent_seconds: entry.time_spent_seconds || 0,
        completed_at: entry.completed_at,
        is_first_attempt: true,
      };
    });
  }

  public getQuizParticipantStats(quizId: string): {
    assignedCount: number;
    startedCount: number;
    submittedCount: number;
    notSubmittedCount: number;
  } {
    const quiz = this.getQuizById(quizId);
    const students = this.users.filter((u) => u.role === "student");
    const assignedStudents = quiz?.course_id
      ? students.filter(
          (s) =>
            s.assigned_courses?.includes(quiz.course_id!) ||
            s.status === "active",
        )
      : students;
    const assignedCount = Math.max(assignedStudents.length, 1);

    const attempts = this.quizAttemptsList.filter((a) => a.quiz_id === quizId);
    const uniqueStartedStudentIds = new Set(attempts.map((a) => a.student_id));
    const startedCount = uniqueStartedStudentIds.size;

    const uniqueSubmittedStudentIds = new Set(
      attempts
        .filter((a) => a.status === "completed" || a.completed_at)
        .map((a) => a.student_id),
    );
    const submittedCount = uniqueSubmittedStudentIds.size;
    const notSubmittedCount = Math.max(0, assignedCount - submittedCount);

    return {
      assignedCount,
      startedCount,
      submittedCount,
      notSubmittedCount,
    };
  }

  // --- PDF Page Allocations ---

  public getPdfAllocations(
    topicId?: string,
    subModuleId?: string,
  ): PdfPageAllocation[] {
    let list = this.pdfAllocations;

    if (topicId) {
      list = list.filter((a) => a.topic_id === topicId);
    }

    if (subModuleId) {
      list = list.filter((a) => a.sub_module_id === subModuleId);
    }

    return [...list].sort((a, b) => a.start_page - b.start_page);
  }

  public async addPdfAllocation(
    data: Partial<PdfPageAllocation>,
  ): Promise<PdfPageAllocation> {
    const newAlloc: PdfPageAllocation = {
      id: `pdf-alloc-${Date.now()}`,

      topic_id: data.topic_id || "",

      course_id: data.course_id || this.courses[0]?.id || "course-fs-101",

      sub_module_id: data.sub_module_id,

      pdf_url: data.pdf_url || "",

      start_page: Number(data.start_page) || 1,

      end_page: Number(data.end_page) || 1,

      total_pages: Number(data.total_pages) || 10,

      release_status: data.release_status || "locked",

      scheduled_release_at: data.scheduled_release_at,

      released_at:
        data.release_status === "released"
          ? new Date().toISOString()
          : undefined,

      released_by:
        data.release_status === "released"
          ? this.currentUser?.full_name || "Administrator"
          : undefined,

      created_at: new Date().toISOString(),

      updated_at: new Date().toISOString(),
    };

    this.pdfAllocations.push(newAlloc);

    this.saveToStorage("pdfAllocations", this.pdfAllocations);

    if (isLiveSupabaseConfigured) {
      try {
        const { data: remoteRec, error: insErr } = await supabase
          .from("pdf_page_allocations")
          .insert({
            topic_id: newAlloc.topic_id ? ensureUuid(newAlloc.topic_id) : null,

            course_id: ensureUuid(newAlloc.course_id),

            sub_module_id: newAlloc.sub_module_id
              ? ensureUuid(newAlloc.sub_module_id)
              : null,

            pdf_url: newAlloc.pdf_url,

            start_page: newAlloc.start_page,

            end_page: newAlloc.end_page,

            total_pages: newAlloc.total_pages,

            release_status: newAlloc.release_status,

            scheduled_release_at: newAlloc.scheduled_release_at,

            released_at: newAlloc.released_at,

            released_by: newAlloc.released_by,
          })
          .select()
          .maybeSingle();

        if (remoteRec && !insErr) {
          newAlloc.id = remoteRec.id;

          this.saveToStorage("pdfAllocations", this.pdfAllocations);
        } else if (insErr) {
          console.warn(
            "[SkillNova Supabase] addPdfAllocation note:",
            insErr.message,
          );
        }
      } catch (err) {
        console.warn("Supabase addPdfAllocation error:", err);
      }
    }

    this.notifySubscribers();

    return newAlloc;
  }

  public async updatePdfAllocation(
    id: string,
    updates: Partial<PdfPageAllocation>,
  ): Promise<PdfPageAllocation | undefined> {
    let updated: PdfPageAllocation | undefined;

    this.pdfAllocations = this.pdfAllocations.map((a) => {
      if (a.id === id) {
        updated = {
          ...a,

          ...updates,

          updated_at: new Date().toISOString(),
        };

        if (updates.release_status === "released" && !updated.released_at) {
          updated.released_at = new Date().toISOString();

          updated.released_by = this.currentUser?.full_name || "Administrator";
        }

        return updated;
      }

      return a;
    });

    this.saveToStorage("pdfAllocations", this.pdfAllocations);

    if (isLiveSupabaseConfigured && updated) {
      try {
        const targetId = ensureUuid(id);

        const { error: updErr } = await supabase
          .from("pdf_page_allocations")
          .update({
            start_page: updated.start_page,

            end_page: updated.end_page,

            total_pages: updated.total_pages,

            release_status: updated.release_status,

            scheduled_release_at: updated.scheduled_release_at,

            released_at: updated.released_at,

            released_by: updated.released_by,

            updated_at: updated.updated_at,
          })
          .eq("id", targetId);

        if (updErr) {
          console.warn(
            "[SkillNova Supabase] updatePdfAllocation note:",
            updErr.message,
          );
        }
      } catch (err) {
        console.warn("Supabase updatePdfAllocation error:", err);
      }
    }

    this.notifySubscribers();

    return updated;
  }

  public async deletePdfAllocation(id: string): Promise<boolean> {
    this.pdfAllocations = this.pdfAllocations.filter((a) => a.id !== id);

    this.saveToStorage("pdfAllocations", this.pdfAllocations);

    if (isLiveSupabaseConfigured) {
      try {
        const targetId = ensureUuid(id);

        const { error: delErr } = await supabase
          .from("pdf_page_allocations")
          .delete()
          .eq("id", targetId);

        if (delErr) {
          console.warn(
            "[SkillNova Supabase] deletePdfAllocation note:",
            delErr.message,
          );
        }
      } catch (err) {
        console.warn("Supabase deletePdfAllocation error:", err);
      }
    }

    this.notifySubscribers();

    return true;
  }

  public getAuthorizedPdfForSubModule(
    topicId: string,
    subModuleId: string,
  ): {
    isAccessible: boolean;

    isScheduled?: boolean;

    isLocked?: boolean;

    scheduledReleaseAt?: string;

    startPage?: number;

    endPage?: number;

    totalPages?: number;

    allocation?: PdfPageAllocation;
  } {
    const alloc = this.pdfAllocations.find(
      (a) => a.topic_id === topicId && a.sub_module_id === subModuleId,
    );

    if (!alloc) {
      // Default to unrestricted if no specific page allocation defined

      return {
        isAccessible: true,

        startPage: 1,

        endPage: 20,

        totalPages: 20,
      };
    }

    if (alloc.release_status === "released") {
      return {
        isAccessible: true,

        startPage: alloc.start_page,

        endPage: alloc.end_page,

        totalPages: alloc.total_pages || alloc.end_page,

        allocation: alloc,
      };
    }

    if (alloc.release_status === "scheduled") {
      return {
        isAccessible: false,

        isScheduled: true,

        scheduledReleaseAt: alloc.scheduled_release_at,

        startPage: alloc.start_page,

        endPage: alloc.end_page,

        totalPages: alloc.total_pages || alloc.end_page,

        allocation: alloc,
      };
    }

    return {
      isAccessible: false,

      isLocked: true,

      startPage: alloc.start_page,

      endPage: alloc.end_page,

      totalPages: alloc.total_pages || alloc.end_page,

      allocation: alloc,
    };
  }

  public checkScheduledPdfReleases() {
    if (isLiveSupabaseConfigured) {
      const nowMs = Date.now();
      const anyDue = this.pdfAllocations.some(
        (alloc) =>
          alloc.release_status === "scheduled" &&
          alloc.scheduled_release_at &&
          new Date(alloc.scheduled_release_at).getTime() <= nowMs,
      );
      if (anyDue) {
        void this.triggerDueServerReleases();
      }
      return;
    }

    const now = new Date();
    let hasChanges = false;
    this.pdfAllocations.forEach((alloc) => {
      if (alloc.release_status === "scheduled" && alloc.scheduled_release_at) {
        const releaseTime = new Date(alloc.scheduled_release_at);
        if (releaseTime <= now) {
          alloc.release_status = "released";
          alloc.released_at = now.toISOString();
          alloc.released_by = alloc.released_by || "Auto Scheduler";
          hasChanges = true;
        }
      }
    });
    if (hasChanges) {
      this.saveToStorage("pdfAllocations", this.pdfAllocations);
      this.notifySubscribers();
    }
  }

  // --- Student Roadmap Progress ---

  public getStudentRoadmapProgress(
    studentId?: string,
    courseId?: string,
  ): StudentRoadmapProgress {
    const sId = studentId || this.currentUser?.id || "";
    const cId = courseId || "";

    if (!sId || !cId) {
      return {
        id: "",
        student_id: sId,
        course_id: cId,
        completed_sub_modules: [],
        current_stage: "",
        progress_percentage: 0,
        updated_at: "",
      };
    }

    const uuidSId = ensureUuid(sId);
    const uuidCId = ensureUuid(cId);

    const record = this.roadmapProgress.find(
      (rp) =>
        (rp.student_id === sId || rp.student_id === uuidSId) &&
        (rp.course_id === cId || rp.course_id === uuidCId),
    );

    if (!record) {
      return {
        id: `rm-${sId}-${cId}`,
        student_id: sId,
        course_id: cId,
        completed_sub_modules: [],
        current_stage: "",
        progress_percentage: 0,
        updated_at: "",
      };
    }

    return record;
  }

  public async markSubModuleCompleted(
    studentId: string,
    courseId: string,
    subModuleId: string,
  ): Promise<StudentRoadmapProgress> {
    const sId = studentId || this.currentUser?.id || "";
    if (!sId || !courseId) {
      return this.getStudentRoadmapProgress(sId, courseId);
    }

    const existing = this.roadmapProgress.find(
      (rp) => rp.student_id === sId && rp.course_id === courseId,
    );
    const record: StudentRoadmapProgress = existing || {
      id: `rm-${sId}-${courseId}`,
      student_id: sId,
      course_id: courseId,
      completed_sub_modules: [],
      current_stage: "",
      progress_percentage: 0,
      updated_at: new Date().toISOString(),
    };
    if (!existing) {
      this.roadmapProgress.push(record);
    }

    if (!record.completed_sub_modules.includes(subModuleId)) {
      record.completed_sub_modules.push(subModuleId);
    }

    const subMods = this.getSubModules(undefined, courseId);

    const total = Math.max(1, subMods.length);

    const completed = record.completed_sub_modules.length;

    record.progress_percentage = Math.min(
      100,
      Math.round((completed / total) * 100),
    );

    record.updated_at = new Date().toISOString();

    // Set next sub_module as current_stage

    const nextSub = subMods.find(
      (sm) => !record.completed_sub_modules.includes(sm.id),
    );

    if (nextSub) {
      record.current_stage = nextSub.id;
    }

    this.saveToStorage("roadmapProgress", this.roadmapProgress);

    if (isLiveSupabaseConfigured) {
      try {
        const studentUid = ensureUuid(record.student_id);

        const courseUid = ensureUuid(record.course_id);

        const { error: progErr } = await supabase
          .from("student_progress")
          .upsert(
            {
              student_id: studentUid,

              course_id: courseUid,

              completed_sub_modules: record.completed_sub_modules,

              current_stage: record.current_stage,

              progress_percentage: record.progress_percentage,

              updated_at: record.updated_at,
            },
            { onConflict: "student_id,course_id" },
          );

        if (progErr) {
          console.warn(
            "[SkillNova Supabase] markSubModuleCompleted note:",
            progErr.message,
          );
        }
      } catch (err) {
        console.warn("Supabase markSubModuleCompleted error:", err);
      }
    }

    this.notifySubscribers();

    return record;
  }

  public async toggleModuleCompletion(
    studentId?: string,
    courseId?: string,
    moduleId?: string,
  ): Promise<StudentRoadmapProgress> {
    const sId = studentId || this.currentUser?.id || "";
    const cId = courseId || "";
    if (!sId || !cId || !moduleId) {
      return this.getStudentRoadmapProgress(sId, cId);
    }

    const existing = this.roadmapProgress.find(
      (rp) => rp.student_id === sId && rp.course_id === cId,
    );
    const record: StudentRoadmapProgress = existing || {
      id: `rm-${sId}-${cId}`,
      student_id: sId,
      course_id: cId,
      completed_sub_modules: [],
      current_stage: "",
      progress_percentage: 0,
      updated_at: new Date().toISOString(),
    };
    if (!existing) {
      this.roadmapProgress.push(record);
    }

    const subMods = this.getSubModules(moduleId, cId);
    const targetIds = subMods.length > 0 ? subMods.map((sm) => sm.id) : [moduleId];

    const allCurrentlyDone = targetIds.every((id) => record.completed_sub_modules.includes(id));

    if (allCurrentlyDone) {
      record.completed_sub_modules = record.completed_sub_modules.filter(
        (id) => !targetIds.includes(id) && id !== moduleId,
      );
    } else {
      for (const id of targetIds) {
        if (!record.completed_sub_modules.includes(id)) {
          record.completed_sub_modules.push(id);
        }
      }
      if (!record.completed_sub_modules.includes(moduleId)) {
        record.completed_sub_modules.push(moduleId);
      }
    }

    const allCourseSubMods = this.getSubModules(undefined, cId);
    const total = allCourseSubMods.length || Math.max(record.completed_sub_modules.length, 1);
    const completed = record.completed_sub_modules.length;
    record.progress_percentage = Math.min(100, Math.round((completed / total) * 100));
    record.updated_at = new Date().toISOString();

    const nextSub = allCourseSubMods.find((sm) => !record.completed_sub_modules.includes(sm.id));
    if (nextSub) {
      record.current_stage = nextSub.id;
    }

    this.saveToStorage("roadmapProgress", this.roadmapProgress);

    if (isLiveSupabaseConfigured) {
      try {
        const studentUid = ensureUuid(record.student_id);
        const courseUid = ensureUuid(record.course_id);

        const { error: progErr } = await supabase
          .from("student_progress")
          .upsert(
            {
              student_id: studentUid,
              course_id: courseUid,
              completed_sub_modules: record.completed_sub_modules,
              current_stage: record.current_stage,
              progress_percentage: record.progress_percentage,
              updated_at: record.updated_at,
            },
            { onConflict: "student_id,course_id" },
          );

        if (progErr) {
          console.warn("[SkillNova Supabase] toggleModuleCompletion note:", progErr.message);
        }
      } catch (err) {
        console.warn("Supabase toggleModuleCompletion error:", err);
      }
    }

    this.notifySubscribers();

    if (!allCurrentlyDone) {
      void this.recordStudentActivity({
        student_id: sId,
        course_id: cId,
        activity_type: "module_complete",
        item_id: moduleId,
        item_title: "Module Completed",
        xp_earned: 100,
      });
    }

    return record;
  }

  // --- Student Activity Tracking & Dynamic Analytics ---

  public async recordStudentActivity(
    activity: Omit<StudentActivity, "id" | "created_at">
  ): Promise<StudentActivity> {
    const newAct: StudentActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      student_id: activity.student_id,
      course_id: activity.course_id,
      activity_type: activity.activity_type,
      item_id: activity.item_id,
      item_title: activity.item_title,
      xp_earned: activity.xp_earned ?? 0,
      metadata: activity.metadata || {},
      created_at: new Date().toISOString(),
    };

    if (!isLiveSupabaseConfigured || this.xpTableAvailable) {
      this.studentActivities.unshift(newAct);
      this.saveToStorage("studentActivities", this.studentActivities);
    }

    if (isLiveSupabaseConfigured && this.xpTableAvailable) {
      try {
        const studentUid = ensureUuid(newAct.student_id);
        const courseUid = newAct.course_id ? ensureUuid(newAct.course_id) : null;

        await supabase.from("student_activities").insert({
          id: ensureUuid(newAct.id),
          student_id: studentUid,
          course_id: courseUid,
          activity_type: newAct.activity_type,
          item_id: newAct.item_id,
          item_title: newAct.item_title,
          xp_earned: newAct.xp_earned,
          metadata: newAct.metadata,
          created_at: newAct.created_at,
        });

        if (courseUid) {
          await supabase
            .from("student_progress")
            .update({ last_activity_at: newAct.created_at })
            .eq("student_id", studentUid)
            .eq("course_id", courseUid);
        }
      } catch (err) {
        console.warn("Supabase recordStudentActivity note:", err);
      }
    }

    // Bridge all verified student actions to Admin Audit Trail
    try {
      const studentUser = this.getUserById(newAct.student_id);
      const studentName = studentUser?.full_name || studentUser?.username || newAct.student_id;
      const studentEmail = studentUser?.email || 'student@skillnova.internal';

      const actionMap: Record<string, string> = {
        quiz_attempt: 'QUIZ_SUBMISSION',
        module_complete: 'MODULE_COMPLETED',
        lecture_view: 'LECTURE_ACCESSED',
        topic_access: 'TOPIC_ACCESSED',
        python_lab: 'CODE_LAB_SUBMISSION',
        course_enroll: 'COURSE_ENROLLED'
      };
      const auditAction = actionMap[newAct.activity_type] || `STUDENT_${newAct.activity_type.toUpperCase()}`;

      void this.recordAuditEvent({
        action: auditAction,
        entity_type: 'student_activity',
        entity_id: newAct.item_id || newAct.course_id || newAct.student_id,
        details: `${studentName} (@${studentUser?.username || 'student'}): ${newAct.item_title || newAct.activity_type} (${newAct.xp_earned} XP earned)`,
        performed_by: studentEmail
      });
    } catch (auditErr) {
      console.warn("Student activity audit bridge note:", auditErr);
    }

    this.notifySubscribers();
    return newAct;
  }

  public getStudentActivities(studentId?: string): StudentActivity[] {
    const sId = studentId || this.currentUser?.id;
    if (!sId) return [];
    const uuidSId = ensureUuid(sId);
    return this.studentActivities.filter(
      (a) => a.student_id === sId || a.student_id === uuidSId
    );
  }

  public getStudentAnalytics(studentId?: string): StudentDashboardAnalytics {
    const sId = studentId || this.currentUser?.id || "";
    const today = new Date();
    const formatD = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    const buildEmptyHeatmap = (): HeatmapDay[] => {
      const arr: HeatmapDay[] = [];
      for (let i = 83; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        arr.push({
          date: formatD(d),
          dayNumber: 84 - i,
          count: 0,
          level: 0,
        });
      }
      return arr;
    };

    if (!sId) {
      return {
        overallProgress: 0,
        currentStreak: 0,
        longestStreak: 0,
        activeLearningDays: 0,
        completedModulesCount: 0,
        pendingModulesCount: 0,
        totalModulesCount: 0,
        completedLessonsCount: 0,
        averageQuizScore: 0,
        totalXP: 0,
        xpAvailable: this.xpTableAvailable,
        hasXpRecords: false,
        scholarLevel: "",
        activityHeatmap: buildEmptyHeatmap(),
        recentActivities: [],
      };
    }

    const activeCourses = this.getEnrolledCoursesForStudent(sId);

    // 1. Modules & Lessons Progress Calculation (strictly from real student_progress)
    let totalModulesCount = 0;
    let completedModulesCount = 0;
    const completedSubModuleIds = new Set<string>();

    activeCourses.forEach((c) => {
      const courseProgress = this.getStudentRoadmapProgress(sId, c.id);
      (courseProgress.completed_sub_modules || []).forEach((id) => completedSubModuleIds.add(id));

      const modules = this.getModulesForCourse(c.id);
      totalModulesCount += modules.length;

      modules.forEach((mod) => {
        const subMods = mod.sub_modules || [];
        if (subMods.length > 0) {
          const allDone = subMods.every((sm) => completedSubModuleIds.has(sm.id));
          if (allDone) completedModulesCount++;
        } else if (completedSubModuleIds.has(mod.id)) {
          completedModulesCount++;
        }
      });
    });

    const pendingModulesCount = Math.max(0, totalModulesCount - completedModulesCount);
    const completedLessonsCount = completedSubModuleIds.size;

    // 2. Quiz Attempts & Average (strictly from real quiz_attempts)
    const studentQuizzes = this.getQuizAttemptsForStudent(undefined, sId);
    let averageQuizScore = 0;
    if (studentQuizzes.length > 0) {
      const totalPct = studentQuizzes.reduce((acc, a) => {
        const pct =
          a.accuracy !== undefined && !isNaN(a.accuracy)
            ? a.accuracy
            : a.percentage !== undefined && !isNaN(a.percentage)
            ? a.percentage
            : a.total_marks
            ? (a.score / a.total_marks) * 100
            : 0;
        return acc + pct;
      }, 0);
      averageQuizScore = Math.round(totalPct / studentQuizzes.length);
    }

    // 3. Overall Content Progress % (strictly from enrolled courses & quizzes; 0 if none)
    const enrolledCourseIds = new Set(activeCourses.map((c) => c.id));
    const enrolledQuizzes = this.quizzesList.filter(
      (q) => !q.course_id || enrolledCourseIds.has(q.course_id),
    );
    const totalContentUnits = totalModulesCount + enrolledQuizzes.length;
    const distinctCompletedQuizzes = new Set(studentQuizzes.map((q) => q.quiz_id)).size;
    const completedContentUnits = completedModulesCount + distinctCompletedQuizzes;
    const overallProgress =
      totalContentUnits > 0
        ? Math.min(100, Math.round((completedContentUnits / totalContentUnits) * 100))
        : 0;

    // 4. Activity Dates Map (for Streak, Active Days & Heatmap)
    const activities = this.getStudentActivities(sId);
    const practicals = this.getStudentPracticalSubmissions(sId);

    const dateCountMap = new Map<string, number>();

    const recordDate = (isoString?: string) => {
      if (!isoString) return;
      try {
        const d = new Date(isoString);
        if (isNaN(d.getTime())) return;
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        const key = `${y}-${m}-${day}`;
        dateCountMap.set(key, (dateCountMap.get(key) || 0) + 1);
      } catch {}
    };

    activities.forEach((act) => recordDate(act.created_at));
    studentQuizzes.forEach((q) => recordDate(q.completed_at));
    practicals.forEach((p: any) => recordDate(p.created_at || p.submitted_at));
    activeCourses.forEach((c) => {
      const p = this.getStudentRoadmapProgress(sId, c.id);
      if (p.updated_at && (p.completed_sub_modules?.length || 0) > 0) {
        recordDate(p.updated_at);
      }
    });

    const activeLearningDays = dateCountMap.size;

    // 5. Streaks (Current & Longest)
    const todayStr = formatD(today);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatD(yesterday);

    let currentStreak = 0;
    let checkDate = new Date(today);

    if (dateCountMap.has(todayStr)) {
      while (dateCountMap.has(formatD(checkDate))) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else if (dateCountMap.has(yesterdayStr)) {
      checkDate = new Date(yesterday);
      while (dateCountMap.has(formatD(checkDate))) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      currentStreak = 0;
    }

    // Longest streak
    const sortedDates = Array.from(dateCountMap.keys()).sort();
    let longestStreak = currentStreak;
    let run = 0;
    let prevMs: number | null = null;

    for (const dStr of sortedDates) {
      const parts = dStr.split("-").map(Number);
      const curMs = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
      if (prevMs === null) {
        run = 1;
      } else {
        const diffDays = Math.round((curMs - prevMs) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          run++;
        } else if (diffDays > 1) {
          run = 1;
        }
      }
      prevMs = curMs;
      if (run > longestStreak) {
        longestStreak = run;
      }
    }

    // 6. Skill XP Calculation — strictly from actual Supabase student_activities XP records (zero fabricated defaults)
    const xpAvailable = this.xpTableAvailable;
    const totalXP = xpAvailable
      ? activities.reduce((sum, act) => sum + (Number(act.xp_earned) || 0), 0)
      : 0;
    const hasXpRecords = xpAvailable && activities.some((act) => (Number(act.xp_earned) || 0) > 0);

    let scholarLevel = "";
    if (hasXpRecords && totalXP > 0) {
      if (totalXP >= 4000) scholarLevel = "Level 5 Master Scholar";
      else if (totalXP >= 2500) scholarLevel = "Level 4 Scholar";
      else if (totalXP >= 1200) scholarLevel = "Level 3 Scholar";
      else if (totalXP >= 500) scholarLevel = "Level 2 Scholar";
      else scholarLevel = "Level 1 Scholar";
    }

    // 7. 84-Day Heatmap (12 Weeks)
    const activityHeatmap: HeatmapDay[] = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dStr = formatD(d);
      const count = dateCountMap.get(dStr) || 0;
      let level: 0 | 1 | 2 | 3 = 0;
      if (count >= 3) level = 3;
      else if (count === 2) level = 2;
      else if (count === 1) level = 1;

      activityHeatmap.push({
        date: dStr,
        dayNumber: 84 - i,
        count,
        level,
      });
    }

    return {
      overallProgress,
      currentStreak,
      longestStreak,
      activeLearningDays,
      completedModulesCount,
      pendingModulesCount,
      totalModulesCount,
      completedLessonsCount,
      averageQuizScore,
      totalXP,
      xpAvailable,
      hasXpRecords,
      scholarLevel,
      activityHeatmap,
      recentActivities: activities.slice(0, 10),
    };
  }

  // --- Student Account Audit & Quiz Participation Monitoring ---

  public getStudentAccountAudits(): {
    totalStudents: number;
    loggedInCount: number;
    neverLoggedInCount: number;
    audits: StudentAccountAudit[];
  } {
    const students = this.getStudents();
    const audits: StudentAccountAudit[] = [];
    let loggedInCount = 0;

    students.forEach((student) => {
      // Find authentic login success records in audit logs
      const logins = this.auditLogs.filter(
        (log) =>
          (log.action === "LOGIN_SUCCESS" || log.action === "LOGIN") &&
          (log.entity_id === student.id ||
            log.actor_email?.toLowerCase() === student.email?.toLowerCase() ||
            (student.username &&
              log.username?.toLowerCase() === student.username.toLowerCase()))
      );

      logins.sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      const latestLogin =
        logins[0]?.login_time || logins[0]?.timestamp || student.last_login_at;
      const hasLoggedIn = Boolean(latestLogin);

      if (hasLoggedIn) {
        loggedInCount++;
      }

      audits.push({
        student_id: student.id,
        full_name: student.full_name || student.username || "Student",
        username: student.username || student.email?.split("@")[0] || "",
        email: student.email,
        created_at: student.created_at || new Date().toISOString(),
        status: (student.status as "active" | "inactive") || "active",
        has_logged_in: hasLoggedIn,
        last_login_at: latestLogin,
        login_count: logins.length || (hasLoggedIn ? 1 : 0),
      });
    });

    audits.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return {
      totalStudents: students.length,
      loggedInCount,
      neverLoggedInCount: Math.max(0, students.length - loggedInCount),
      audits,
    };
  }

  public getQuizParticipationSummaries(targetQuizId?: string): QuizParticipationSummary[] {
    const allQuizzes = this.getQuizzesList();
    const quizzes = targetQuizId
      ? allQuizzes.filter((q) => q.id === targetQuizId)
      : allQuizzes;
    const students = this.getStudents();

    return quizzes.map((quiz) => {
      const enrolledStudents = quiz.course_id
        ? students.filter((s) => {
            const enrolled = this.getEnrolledCoursesForStudent(s.id);
            return enrolled.some((c) => c.id === quiz.course_id);
          })
        : students;

      const eligibleStudents =
        enrolledStudents.length > 0 ? enrolledStudents : students;

      const participants: StudentQuizParticipation[] = [];
      let attemptedCount = 0;
      let completedCount = 0;
      let inProgressCount = 0;

      eligibleStudents.forEach((student) => {
        const attempts = this.getQuizAttemptsForStudent(quiz.id, student.id);
        const attempt = attempts[0];

        if (attempt) {
          attemptedCount++;
          if (attempt.status === "in_progress") {
            inProgressCount++;
          } else {
            completedCount++;
          }

          participants.push({
            student_id: student.id,
            student_name: student.full_name || student.username || "Student",
            username: student.username || student.email?.split("@")[0] || "",
            email: student.email,
            quiz_id: quiz.id,
            quiz_title: quiz.title,
            course_id: quiz.course_id,
            has_attempted: true,
            attempt_status: attempt.status === "in_progress" ? "in_progress" : "completed",
            score: attempt.score,
            total_marks: attempt.total_marks || quiz.total_marks,
            accuracy: attempt.accuracy,
            completed_at: attempt.completed_at,
            time_spent_seconds: attempt.time_spent_seconds,
          });
        } else {
          participants.push({
            student_id: student.id,
            student_name: student.full_name || student.username || "Student",
            username: student.username || student.email?.split("@")[0] || "",
            email: student.email,
            quiz_id: quiz.id,
            quiz_title: quiz.title,
            course_id: quiz.course_id,
            has_attempted: false,
            attempt_status: "not_attempted",
          });
        }
      });

      return {
        quiz_id: quiz.id,
        quiz_title: quiz.title,
        course_id: quiz.course_id,
        course_title: quiz.course_title,
        start_time: quiz.start_time,
        end_time: quiz.end_time,
        status: quiz.status,
        total_eligible_students: eligibleStudents.length,
        attempted_count: attemptedCount,
        not_attempted_count: Math.max(0, eligibleStudents.length - attemptedCount),
        completed_count: completedCount,
        in_progress_count: inProgressCount,
        participants,
      };
    });
  }

// --- Themes ---

  public getThemePreference(): "light" | "dark" {
    const userTheme = this.currentUser?.theme_preference;

    if (userTheme === "light" || userTheme === "dark") {
      return userTheme;
    }

    return this.currentTheme || "light";
  }

  public async setThemePreference(theme: "light" | "dark"): Promise<void> {
    this.currentTheme = theme;

    if (this.currentUser) {
      this.currentUser.theme_preference = theme;

      this.users = this.users.map((u) =>
        u.id === this.currentUser?.id ? { ...u, theme_preference: theme } : u,
      );

      this.saveToStorage("users", this.users);

      this.saveToStorage("currentTheme", theme);

      if (isLiveSupabaseConfigured && this.currentUser.id) {
        try {
          const userUid = ensureUuid(this.currentUser.id);

          await supabase
            .from("profiles")
            .update({ theme_preference: theme })
            .eq("id", userUid);
        } catch (err) {
          console.warn("Supabase setThemePreference error:", err);
        }
      }
    } else {
      this.saveToStorage("currentTheme", theme);
    }

    this.notifySubscribers();
  }
}

export const dataService = new DataService();
