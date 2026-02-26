import { PageNode } from "@/contexts/PageContext";

export const demoPages: PageNode[] = [
    {
        id: "welcome",
        title: "👋 Welcome to Notha",
        children: [],
    },
    {
        id: "roadmap",
        title: "🗺️ Project Roadmap",
        children: [
            { id: "q1-goals", title: "🎯 Q1 Goals", children: [] },
            { id: "q2-goals", title: "🚀 Q2 Goals", children: [] },
        ],
    },
    {
        id: "specs",
        title: "💻 Engineering",
        children: [
            { id: "db-schema", title: "🗄️ Database Schema", children: [] },
            { id: "api-endpoints", title: "🔌 API Endpoints", children: [] },
        ],
    },
];

// Converts PascalCase to kebab-case (e.g., HeadingOne -> heading-one)
const toKebabCase = (str: string) => str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

// Helper to create Yoopta paragraph
const createParagraph = (id: string, text: string, order = 0) => ({
    id,
    type: "Paragraph",
    value: [{ id: `${id}-1`, type: "paragraph", children: [{ text }] }],
    meta: { order, depth: 0 },
});

// Helper to create Yoopta heading
const createHeading = (id: string, type: "HeadingOne" | "HeadingTwo" | "HeadingThree", text: string, order = 0) => ({
    id,
    type,
    value: [{ id: `${id}-1`, type: toKebabCase(type), children: [{ text }] }],
    meta: { order, depth: 0 },
});

// Helper to create Yoopta code block
const createCode = (id: string, text: string, order = 0) => ({
    id,
    type: "Code",
    value: [{ id: `${id}-1`, type: "code", children: [{ text }] }],
    meta: { order, depth: 0 },
});

// Helper to create list items
const createList = (id: string, type: "BulletedList" | "NumberedList" | "TodoList", items: string[], order = 0) => {
    return items.reduce((acc, text, index) => {
        const listId = `${id}-${index}`;
        acc[listId] = {
            id: listId,
            type,
            value: [{ id: `${listId}-item`, type: toKebabCase(type), children: [{ text }] }],
            meta: { order: order + index, depth: 0 },
        };
        return acc;
    }, {} as Record<string, any>);
};

export const demoPageContents: Record<string, any> = {
    welcome: {
        "welcome-h1": createHeading("welcome-h1", "HeadingOne", "Welcome to Notha", 0),
        "welcome-p1": createParagraph("welcome-p1", "Notha is your new favorite workspace to write, plan, and organize.", 1),
        "welcome-h2": createHeading("welcome-h2", "HeadingTwo", "Getting Started", 2),
        ...createList("welcome-list", "BulletedList", [
            "Click anywhere to start typing",
            "Type '/' to open the command menu",
            "Drag and drop pages in the sidebar to reorganize",
        ], 3),
    },
    roadmap: {
        "roadmap-h1": createHeading("roadmap-h1", "HeadingOne", "Project Roadmap 2026", 0),
        "roadmap-p1": createParagraph("roadmap-p1", "Here is a high-level overview of where we are heading this year.", 1),
    },
    "q1-goals": {
        "q1-h1": createHeading("q1-h1", "HeadingOne", "🎯 Q1 Goals", 0),
        ...createList("q1-todos", "TodoList", [
            "Launch MVP to beta testers",
            "Implement real-time collaboration",
            "Revamp the sidebar UI",
            "Write technical documentation",
        ], 1),
    },
    "q2-goals": {
        "q2-h1": createHeading("q2-h1", "HeadingOne", "🚀 Q2 Goals", 0),
        "q2-p1": createParagraph("q2-p1", "Focusing on scaling and enterprise features.", 1),
        ...createList("q2-todos", "TodoList", [
            "SOC-2 Compliance",
            "Advanced Permissions and RBAC",
            "SSO Integration (SAML, OIDC)",
        ], 2),
    },
    specs: {
        "specs-h1": createHeading("specs-h1", "HeadingOne", "Engineering Workspace", 0),
        "specs-p1": createParagraph("specs-p1", "Central document for engineering specs, architecture diagrams, and RFCs.", 1),
    },
    "db-schema": {
        "db-h1": createHeading("db-h1", "HeadingOne", "Database Schema", 0),
        "db-p1": createParagraph("db-p1", "The core data model for users and organizations.", 1),
        "db-code": createCode("db-code", "CREATE TABLE users (\n  id UUID PRIMARY KEY,\n  email VARCHAR(255) UNIQUE NOT NULL,\n  created_at TIMESTAMP DEFAULT NOW()\n);", 2),
    },
    "api-endpoints": {
        "api-h1": createHeading("api-h1", "HeadingOne", "API Endpoints", 0),
        "api-h2": createHeading("api-h2", "HeadingTwo", "Authentication", 1),
        "api-p1": createParagraph("api-p1", "POST /api/v1/auth/login", 2),
        "api-p2": createParagraph("api-p2", "Accepts email and password, returns JWT token.", 3),
    }
};
