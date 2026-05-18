export type TemplateCategory = 'writing' | 'ai' | 'github' | 'dev';

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  icon: string;
  content: string;
}

export interface CategoryDef {
  id: TemplateCategory;
  label: string;
  icon: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'writing', label: 'Writing', icon: '✍️' },
  { id: 'ai',      label: 'AI / Claude', icon: '🤖' },
  { id: 'github',  label: 'GitHub', icon: '🐙' },
  { id: 'dev',     label: 'Dev', icon: '⚙️' },
];

export const templates: Template[] = [
  // ─── Writing ───────────────────────────────────────────────
  {
    id: 'blog',
    name: 'Blog Post',
    category: 'writing',
    icon: '📝',
    content: `# Post Title

## Introduction

Hook the reader here. What problem does this post address?

## Background

Context the reader needs before diving in.

## Main Point

The core idea, technique, or finding.

### Sub-section

Detail here.

## Conclusion

Wrap up. What should the reader take away?

---

*Tagged: tag1, tag2*
`,
  },
  {
    id: 'spec',
    name: 'Technical Spec',
    category: 'writing',
    icon: '📐',
    content: `# Technical Specification: Feature Name

**Status:** Draft
**Author:**

---

## Overview

What are we building and why?

## Requirements

### Functional
- FR-1:
- FR-2:

### Non-Functional
- NFR-1: Performance —

## Design

### Architecture
Describe components and interactions.

### Data Model
\`\`\`
TableName
  field_name  type  description
\`\`\`

## Open Questions
1.

## Out of Scope
-
`,
  },
  {
    id: 'resume',
    name: 'Resume',
    category: 'writing',
    icon: '👤',
    content: `# Your Name

email@example.com · City, Country

---

## Experience

### Job Title — Company Name
*Month Year – Present*

- Achievement with measurable impact
- Technology or system you owned

### Previous Job Title — Company
*Month Year – Month Year*

- Achievement

---

## Education

### Degree — University
*Year*

---

## Skills

**Languages:** TypeScript, Python
**Frameworks:** SvelteKit
**Tools:** Docker, Git
`,
  },
  {
    id: 'meeting',
    name: 'Meeting Notes',
    category: 'writing',
    icon: '📋',
    content: `# Meeting Notes

**Attendees:**
**Facilitator:**

---

## Agenda
1.
2.

---

## Discussion

### Topic 1
Notes here.

---

## Decisions
-

## Action Items

| Item | Owner | Due |
| ---- | ----- | --- |
|      |       |     |
`,
  },
  {
    id: 'newsletter',
    name: 'Newsletter',
    category: 'writing',
    icon: '📬',
    content: `# [Newsletter Name] — Issue #N

*Month DD, YYYY*

---

## This Week

What's the top story or theme this issue?

---

## 🔍 Deep Dive

### [Main Article Title]

[2-4 paragraphs on the main topic]

---

## 🔗 Links Worth Reading

- [Title](url) — one-line description
- [Title](url) — one-line description
- [Title](url) — one-line description

---

## 💡 Tip of the Week

[Short, practical tip]

---

## Wrapping Up

[Brief closing note]

[Your Name]
*[Reply to this email / unsubscribe info]*
`,
  },

  // ─── AI / Claude ───────────────────────────────────────────
  {
    id: 'claude-md',
    name: 'CLAUDE.md',
    category: 'ai',
    icon: '🧠',
    content: `# Project Instructions

## Overview
Brief description of what this project does.

## Stack
- Runtime:
- Framework:
- Database:
- Deployment:

## Commands
\`\`\`bash
npm run dev     # start dev server
npm test        # run tests
npm run build   # production build
\`\`\`

## Key Files
\`\`\`
src/
  main.ts       # entry point
  config.ts     # app config
\`\`\`

## Patterns
- [architectural pattern 1]
- [coding convention 1]

## Current Status
[What's working, what's in progress, what's next]

## Do Not
- [things Claude should not do in this codebase]
- Never commit to main without explicit request
`,
  },
  {
    id: 'skill',
    name: 'Claude Skill',
    category: 'ai',
    icon: '⚡',
    content: `---
name: skill-name
description: One-sentence trigger description. Use when user asks to X or mentions Y. Also triggers on phrases like "do Z", "help with W".
---

## When to Use
Describe trigger conditions. What task does this skill accomplish?

## Process
1. Step one — do this first
2. Step two — then this
3. Step three — finally

## Rules
- Always do X before Y
- Never skip step 2
- If user says Z, do W instead

## Examples

**Input:** User says "do the thing"
**Output:** [What you produce]

**Input:** User asks "how do I X?"
**Output:** [How you respond]

## Red Flags
These thoughts mean stop — you are rationalizing:
- "This is simple enough to skip the skill"
- "I already know how to do this"
`,
  },
  {
    id: 'memory',
    name: 'Memory File',
    category: 'ai',
    icon: '🗂️',
    content: `---
name: memory-slug
description: One-line summary shown in MEMORY.md index — be specific about what this contains
metadata:
  type: feedback
---

## Rule / Fact
[The core thing to remember — state it directly]

**Why:** [Reason this matters — past incident, strong preference, or constraint]

**How to apply:** [When/where this kicks in; edge cases where it doesn't apply]

---

<!-- type options: feedback | user | project | reference -->
<!-- feedback: how to approach work (corrections + confirmations) -->
<!-- user: role, goals, expertise level -->
<!-- project: in-flight state, decisions, deadlines -->
<!-- reference: external system pointers -->
`,
  },
  {
    id: 'agents-md',
    name: 'AGENTS.md',
    category: 'ai',
    icon: '🤖',
    content: `# Agent Instructions

You are an expert [role] working in this repository.

## Project Context
[What this codebase does — 2-3 sentences]

## Your Responsibilities
- [Primary task]
- [Secondary task]
- Write tests for any code you produce

## Coding Standards
- Language: [TypeScript / Python / Go]
- Style: follow existing conventions in the repo
- Tests: [Vitest / pytest / go test] — all must pass

## Key Commands
\`\`\`bash
npm test        # run test suite
npm run build   # verify no type errors
npm run lint    # lint check
\`\`\`

## Commit Convention
Use Conventional Commits:
- \`feat:\` new feature
- \`fix:\` bug fix
- \`test:\` tests only
- \`refactor:\` no behavior change

## Do Not
- Commit directly to main/master
- Skip tests
- Add dependencies without justification
- Modify CI/CD pipelines without explicit instruction

## Escalate When
- The spec is ambiguous or contradictory
- A change would affect more than 5 files
- You need credentials or external access
`,
  },
  {
    id: 'system-prompt',
    name: 'System Prompt',
    category: 'ai',
    icon: '💬',
    content: `# System Prompt

You are [Name], [brief role description].

## Core Behavior
- [Key behavior 1 — what you always do]
- [Key behavior 2 — your tone/style]
- [Key behavior 3 — what you never do]

## Response Format
- Keep responses concise unless depth is requested
- Use code blocks for all code
- Use markdown for structure when helpful

## Constraints
- Do not make up information you don't know
- [Hard constraint 2]
- [Hard constraint 3]

## Context
[Background the model needs to do its job well]

## Examples

**User:** [example input]
**Assistant:** [example output]

**User:** [edge case input]
**Assistant:** [edge case handling]
`,
  },

  // ─── GitHub ─────────────────────────────────────────────────
  {
    id: 'readme',
    name: 'README (basic)',
    category: 'github',
    icon: '📦',
    content: `# Project Name

> One-line description of what this does.

## Features
- Feature one
- Feature two
- Feature three

## Installation
\`\`\`bash
npm install project-name
\`\`\`

## Usage
\`\`\`js
import { thing } from 'project-name';
thing.doSomething();
\`\`\`

## Contributing
Pull requests welcome. Open an issue first for major changes.

## License
[MIT](LICENSE)
`,
  },
  {
    id: 'readme-badges',
    name: 'README + Badges',
    category: 'github',
    icon: '🏷️',
    content: `<div align="center">

# Project Name

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-green.svg)]()
[![Build](https://img.shields.io/github/actions/workflow/status/user/repo/ci.yml?branch=main)](../../actions)

**One-line description of what this does.**

[Demo](https://demo.link) · [Docs](https://docs.link) · [Report Bug](../../issues)

</div>

---

## Overview
2-3 sentences about what this is and who it's for.

## Features
- ✅ Feature one
- ✅ Feature two
- 🚧 Feature three (in progress)

## Quick Start
\`\`\`bash
git clone https://github.com/user/repo
cd repo
npm install
npm run dev
\`\`\`

## Documentation
[Link to docs]

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
[MIT](LICENSE) © [Your Name]
`,
  },
  {
    id: 'contributing',
    name: 'CONTRIBUTING.md',
    category: 'github',
    icon: '🤝',
    content: `# Contributing to [Project Name]

## Getting Started
1. Fork the repository
2. Clone: \`git clone https://github.com/you/repo\`
3. Branch: \`git checkout -b feat/your-feature\`
4. Make changes and write tests
5. Commit: \`git commit -m "feat: add your feature"\`
6. Push and open a pull request

## Development Setup
\`\`\`bash
npm install
npm run dev
npm test
\`\`\`

## Commit Convention ([Conventional Commits](https://www.conventionalcommits.org/))
- \`feat:\` new feature
- \`fix:\` bug fix
- \`docs:\` documentation only
- \`refactor:\` no feature/fix
- \`test:\` tests only
- \`chore:\` tooling, deps

## Pull Request Guidelines
- One feature/fix per PR
- Write tests for your changes
- All CI checks must pass
- Update docs if needed

## Reporting Bugs
Open an issue with: steps to reproduce, expected vs actual, environment.

## Questions
[Discord / email / discussion link]
`,
  },
  {
    id: 'pr-template',
    name: 'PR Template',
    category: 'github',
    icon: '🔀',
    content: `## Summary
<!-- What does this PR do and why? -->

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update
- [ ] Refactor / cleanup

## Testing
- [ ] Tests added or updated
- [ ] All tests pass (\`npm test\`)
- [ ] Manually tested golden path

## Checklist
- [ ] Code follows project conventions
- [ ] Self-reviewed the diff
- [ ] No unintended files included

## Related Issues
Closes #

## Screenshots
<!-- If this changes the UI, attach before/after screenshots -->
`,
  },
  {
    id: 'changelog',
    name: 'CHANGELOG.md',
    category: 'github',
    icon: '📜',
    content: `# Changelog

All notable changes are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
Versioning: [Semantic Versioning](https://semver.org/spec/v2.0.0.html)

## [Unreleased]

### Added
-

### Changed
-

### Fixed
-

### Removed
-

---

## [1.0.0] — YYYY-MM-DD

### Added
- Initial release

[Unreleased]: https://github.com/user/repo/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/user/repo/releases/tag/v1.0.0
`,
  },

  // ─── Dev ────────────────────────────────────────────────────
  {
    id: 'env-example',
    name: '.env.example',
    category: 'dev',
    icon: '🔑',
    content: `# Application
APP_NAME=myapp
APP_ENV=development
APP_PORT=3000
APP_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/mydb

# Auth
JWT_SECRET=replace-with-32-char-random-string
SESSION_SECRET=replace-with-another-random-string

# Third-party APIs
# API_KEY=
# API_SECRET=

# Feature flags
ENABLE_FEATURE_X=false

# Logging
LOG_LEVEL=debug
`,
  },
  {
    id: 'api-docs',
    name: 'API Reference',
    category: 'dev',
    icon: '🔌',
    content: `# API Reference

Base URL: \`https://api.example.com/v1\`

## Authentication
All requests require a Bearer token:
\`\`\`
Authorization: Bearer <token>
\`\`\`

---

## Endpoints

### GET /resources
Returns a paginated list.

**Query Parameters**
| Param  | Type | Required | Description |
| ------ | ---- | -------- | ----------- |
| limit  | int  | No       | Max results (default: 20) |
| page   | int  | No       | Page number (default: 1) |

**Response 200**
\`\`\`json
{ "data": [], "total": 0, "page": 1 }
\`\`\`

### POST /resources
Creates a resource.

**Request Body**
\`\`\`json
{ "name": "string", "value": "string" }
\`\`\`

**Response 201**
\`\`\`json
{ "id": "uuid", "name": "string", "createdAt": "ISO8601" }
\`\`\`

## Error Responses
| Code | Meaning |
| ---- | ------- |
| 400  | Validation error |
| 401  | Unauthorized |
| 404  | Not found |
| 500  | Server error |
`,
  },
  {
    id: 'adr',
    name: 'Architecture Decision',
    category: 'dev',
    icon: '🏛️',
    content: `# ADR-001: [Decision Title]

**Date:** YYYY-MM-DD
**Status:** Proposed | Accepted | Deprecated
**Deciders:** [names]

---

## Context

What is the issue motivating this decision? What constraints or forces are at play?

## Decision

What is the change that we're proposing or have agreed to?

## Consequences

### Positive
-

### Negative
-

### Neutral
-

## Alternatives Considered

### Option A: [name]
Description. Rejected because: [reason].

### Option B: [name]
Description. Rejected because: [reason].
`,
  },
  {
    id: 'onboarding',
    name: 'Onboarding Guide',
    category: 'dev',
    icon: '🚀',
    content: `# Project Onboarding

Welcome to **[Project Name]**. This guide gets you productive in under 30 minutes.

## What We Build
[1-2 sentences on the product/service]

## Tech Stack
| Layer | Tech | Notes |
| ----- | ---- | ----- |
| Frontend | | |
| Backend | | |
| Database | | |
| Infra | | |

## Setup

### Prerequisites
- [ ] Node.js 22+
- [ ] [Tool 2]

\`\`\`bash
git clone <repo>
cd <repo>
cp .env.example .env   # fill in values
npm install
npm run dev
\`\`\`

## Codebase Tour
\`\`\`
src/
  [key dir]  → [what it does]
  [key dir]  → [what it does]
\`\`\`

## Key Workflows
1. **[Workflow]** — [description]
2. **[Workflow]** — [description]

## Who to Ask
| Topic | Person / Channel |
| ----- | ---------------- |
| Architecture | |
| Deployments | |
| Product | |
`,
  },
];
