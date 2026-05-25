export type TemplateCategory = 'writing' | 'ai' | 'github' | 'dev' | 'ship' | 'prompts';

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
  { id: 'ship',    label: 'Ship', icon: '🚀' },
  { id: 'prompts', label: 'Prompts', icon: '⚡' },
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

  // ─── Writing (added) ─────────────────────────────────────────
  {
    id: 'cover-letter',
    name: 'Cover Letter',
    category: 'writing',
    icon: '✉️',
    content: `# Your Name

email@example.com · City, Country · linkedin.com/in/you

[Month DD, YYYY]

---

**[Hiring Manager Name]**
[Company Name]
[Company Address]

Dear [Hiring Manager Name],

I am writing to apply for the **[Job Title]** position at **[Company Name]**. [One sentence on where you saw the role and why it caught your attention.]

## Why I'm a Fit

In my current role as [Current Title] at [Current Company], I [specific achievement with a measurable result — e.g. "cut build times 40% by..."]. This directly maps to [a key requirement in the job posting].

I bring:

- **[Skill / strength 1]** — [one-line proof point]
- **[Skill / strength 2]** — [one-line proof point]
- **[Skill / strength 3]** — [one-line proof point]

## Why This Company

[Two or three sentences showing you researched the company — a product, value, or recent milestone — and how your goals align with theirs.]

## Closing

I would welcome the chance to discuss how I can contribute to [team or goal]. Thank you for your time and consideration — I look forward to hearing from you.

Sincerely,
**[Your Name]**
`,
  },
  {
    id: 'book-chapter',
    name: 'Book Chapter',
    category: 'writing',
    icon: '📖',
    content: `---
title: "Chapter Title"
chapter: 1
book: "Book Title"
status: draft
word_target: 4000
---

# Chapter 1 — [Chapter Title]

> Optional epigraph or quote that sets the tone.

## Opening Scene

Drop the reader into action or tension. Establish point of view, place, and stakes within the first page.

## Section One

Develop the central thread of this chapter. Each section should move the plot or argument forward.

### Beat

A smaller unit of the section — a single moment, exchange, or idea.

## Section Two

Complication, reversal, or new information. Raise the stakes from the opening.

## Closing Scene

End on a hook, decision, or unresolved question that pulls the reader into the next chapter.

---

## Chapter Notes

- **Purpose:** [What this chapter accomplishes in the larger arc]
- **POV character:** [Name]
- **Timeline:** [When this happens]
- **Open threads:** [What is intentionally left unresolved]
- **Revision TODO:** [Things to fix in the next pass]
`,
  },
  {
    id: 'story-outline',
    name: 'Story Outline',
    category: 'writing',
    icon: '📚',
    content: `# Story Outline: [Working Title]

**Genre:** [genre]
**POV / Tense:** [first person, past — etc.]
**Target length:** [novel / novella / short story — word count]

---

## Premise

[One or two sentences: protagonist + goal + obstacle + stakes. The logline.]

## Theme

[The underlying question or idea the story explores.]

---

## Characters

### Protagonist — [Name]
- **Want:** [external goal]
- **Need:** [internal lesson / change]
- **Flaw:** [what holds them back]
- **Arc:** [who they are at the start → who they become]

### Antagonist — [Name]
- **Goal:** [what they want, and why it conflicts with the protagonist]
- **Motivation:** [why it's sympathetic or understandable]

### Supporting Cast
- **[Name]** — [role in the story]
- **[Name]** — [role in the story]

---

## Structure (Three Acts)

### Act I — Setup
- **Hook:** [opening image / situation]
- **Inciting incident:** [the event that disrupts normal life]
- **Plot point 1:** [the decision that locks the protagonist into the conflict]

### Act II — Confrontation
- **Rising action:** [escalating obstacles]
- **Midpoint:** [a major reversal or revelation]
- **Low point:** [the all-is-lost moment]
- **Plot point 2:** [what propels the protagonist into the finale]

### Act III — Resolution
- **Climax:** [the final confrontation]
- **Resolution:** [how the conflict ends]
- **Final image:** [the closing beat that mirrors or contrasts the hook]

---

## Notes

[Loose ideas, scenes to write, research to do, things that don't fit yet.]
`,
  },

  // ─── AI / Claude (added) ─────────────────────────────────────
  {
    id: 'prompt-library',
    name: 'Prompt Library',
    category: 'ai',
    icon: '📋',
    content: `# Prompt Library

A reusable collection of prompts. Copy, fill the placeholders, and paste.

---

## Writing

### Summarize
\`\`\`
Summarize the text below in [N] bullet points. Keep technical terms intact.

---
[paste text]
\`\`\`

### Rewrite for clarity
\`\`\`
Rewrite the following to be clearer and more concise. Do not change the meaning or add new claims.

---
[paste text]
\`\`\`

---

## Code

### Explain code
\`\`\`
Explain what this code does, step by step. Call out any bugs or edge cases.

\\\`\\\`\\\`
[paste code]
\\\`\\\`\\\`
\`\`\`

### Write tests
\`\`\`
Write [Vitest / pytest] tests for the function below. Cover the happy path, edge cases, and error handling.

\\\`\\\`\\\`
[paste function]
\\\`\\\`\\\`
\`\`\`

---

## Analysis

### Compare options
\`\`\`
Compare [Option A] and [Option B] for [use case]. Output a table with columns: criterion, A, B, winner. End with a one-line recommendation.
\`\`\`

---

## Meta

### Improve a prompt
\`\`\`
Critique the prompt below and rewrite it to be more specific and unambiguous. Explain what you changed and why.

---
[paste prompt]
\`\`\`

---

## Usage Notes

- Replace every \`[bracketed]\` placeholder before sending.
- Keep prompts short — add context only when it changes the output.
- Version prompts that work well; date them.
`,
  },
  {
    id: 'eval-rubric',
    name: 'Eval Rubric',
    category: 'ai',
    icon: '📊',
    content: `# Evaluation Rubric: [Task Name]

Used to score LLM outputs for **[task description]**.

---

## Scoring Scale

| Score | Label | Meaning |
| ----- | ----- | ------- |
| 4 | Excellent | Fully correct, nothing to improve |
| 3 | Good | Correct with minor issues |
| 2 | Fair | Partially correct, notable gaps |
| 1 | Poor | Mostly wrong or unusable |
| 0 | Fail | Off-topic, refused, or harmful |

---

## Criteria

### 1. Accuracy (weight: 40%)
Are the facts, code, or claims correct?
- **4:** No errors.
- **2:** One significant error or several minor ones.
- **0:** Fundamentally incorrect.

### 2. Completeness (weight: 25%)
Does the response address every part of the request?
- **4:** All parts covered.
- **2:** A required part is missing.
- **0:** Ignores the core ask.

### 3. Instruction Following (weight: 20%)
Does it respect format, length, and constraints?
- **4:** Follows every instruction.
- **2:** Misses a formatting or length constraint.
- **0:** Ignores explicit instructions.

### 4. Clarity (weight: 15%)
Is the output well-structured and easy to use?
- **4:** Clear and well-organized.
- **2:** Understandable but disorganized.
- **0:** Confusing or incoherent.

---

## Scorecard

| Criterion | Weight | Score (0-4) | Weighted |
| --------- | ------ | ----------- | -------- |
| Accuracy | 0.40 | | |
| Completeness | 0.25 | | |
| Instruction Following | 0.20 | | |
| Clarity | 0.15 | | |
| **Total** | **1.00** | | **/4** |

**Pass threshold:** weighted total ≥ 3.0

---

## Reviewer Notes

- **Strengths:**
- **Failures:**
- **Suggested fix to prompt or model:**
`,
  },

  // ─── GitHub (added) ──────────────────────────────────────────
  {
    id: 'issue-template',
    name: 'Issue Template',
    category: 'github',
    icon: '🐛',
    content: `---
name: Bug Report
about: Report something that isn't working as expected
title: "[Bug] "
labels: bug
assignees: ''
---

## Describe the Bug
A clear and concise description of what the bug is.

## Steps to Reproduce
1. Go to '...'
2. Click on '...'
3. Scroll to '...'
4. See error

## Expected Behavior
What you expected to happen.

## Actual Behavior
What actually happened. Include error messages.

## Screenshots / Logs
\`\`\`
[paste relevant logs here]
\`\`\`

## Environment
| Field | Value |
| ----- | ----- |
| OS | [e.g. macOS 14.4] |
| Browser / Runtime | [e.g. Chrome 124, Node 22] |
| App version | [e.g. 1.2.0] |

## Additional Context
Anything else relevant — recent changes, frequency, workarounds.

## Checklist
- [ ] I searched existing issues for duplicates
- [ ] I can reproduce this consistently
- [ ] I included version and environment details
`,
  },
  {
    id: 'security-md',
    name: 'SECURITY.md',
    category: 'github',
    icon: '🔒',
    content: `# Security Policy

## Supported Versions

Security updates are provided for the following versions:

| Version | Supported |
| ------- | --------- |
| 2.x | ✅ |
| 1.x | ✅ (critical fixes only) |
| < 1.0 | ❌ |

## Reporting a Vulnerability

**Do not open a public issue for security vulnerabilities.**

Report them privately:

- **Email:** security@example.com
- **Or:** use [GitHub private vulnerability reporting](../../security/advisories/new)

Please include:

- A description of the vulnerability and its impact
- Steps to reproduce or a proof of concept
- Affected version(s)
- Any suggested remediation

## What to Expect

| Stage | Timeline |
| ----- | -------- |
| Acknowledgement of report | within 48 hours |
| Initial assessment | within 5 business days |
| Fix and disclosure | depends on severity, typically 30–90 days |

We will keep you informed throughout the process and credit you in the advisory unless you prefer to remain anonymous.

## Disclosure Policy

We follow coordinated disclosure. Please give us a reasonable window to release a fix before any public disclosure.

## Scope

This policy covers the code in this repository. Third-party dependencies should be reported to their respective maintainers.
`,
  },
  {
    id: 'code-of-conduct',
    name: 'CODE_OF_CONDUCT.md',
    category: 'github',
    icon: '📜',
    content: `# Contributor Code of Conduct

## Our Pledge

We as members, contributors, and leaders pledge to make participation in our community a harassment-free experience for everyone, regardless of age, body size, visible or invisible disability, ethnicity, sex characteristics, gender identity and expression, level of experience, education, socio-economic status, nationality, personal appearance, race, religion, or sexual identity and orientation.

## Our Standards

Examples of behavior that contributes to a positive environment:

- Demonstrating empathy and kindness toward others
- Being respectful of differing opinions and experiences
- Giving and gracefully accepting constructive feedback
- Accepting responsibility and apologizing to those affected by our mistakes
- Focusing on what is best for the community

Examples of unacceptable behavior:

- Sexualized language or imagery, and unwelcome sexual attention
- Trolling, insulting or derogatory comments, and personal or political attacks
- Public or private harassment
- Publishing others' private information without explicit permission
- Other conduct which could reasonably be considered inappropriate in a professional setting

## Enforcement Responsibilities

Community leaders are responsible for clarifying and enforcing these standards and will take appropriate, fair corrective action in response to any behavior they deem inappropriate, threatening, offensive, or harmful.

## Scope

This Code of Conduct applies within all community spaces and when an individual is officially representing the community in public spaces.

## Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be reported to the community leaders at **conduct@example.com**. All complaints will be reviewed and investigated promptly and fairly.

## Enforcement Guidelines

| Level | Impact | Consequence |
| ----- | ------ | ----------- |
| 1. Correction | Inappropriate language | Private written warning |
| 2. Warning | A single incident or series | Warning; no interaction for a set period |
| 3. Temporary Ban | Serious or sustained violation | Temporary ban from the community |
| 4. Permanent Ban | Pattern of violation or harassment | Permanent ban |

## Attribution

This Code of Conduct is adapted from the [Contributor Covenant](https://www.contributor-covenant.org), version 2.1.
`,
  },

  // ─── Dev (added) ─────────────────────────────────────────────
  {
    id: 'runbook',
    name: 'Runbook',
    category: 'dev',
    icon: '📕',
    content: `# Runbook: [Service Name]

**Owner:** [team]
**On-call:** [rotation / PagerDuty link]
**Last reviewed:** YYYY-MM-DD

---

## Service Overview

[What this service does, in 2-3 sentences. Who depends on it.]

| Field | Value |
| ----- | ----- |
| Repository | [link] |
| Dashboards | [link] |
| Logs | [link] |
| Runtime | [e.g. Kubernetes, ECS, VM] |
| Dependencies | [databases, queues, upstream services] |

## Health Checks

- **Liveness:** \`GET /healthz\` → expect \`200\`
- **Key metrics:** request rate, p99 latency, error rate, queue depth
- **Alert thresholds:** [what triggers a page]

---

## Common Procedures

### Restart the service
\`\`\`bash
# describe the exact command
kubectl rollout restart deployment/[name] -n [namespace]
\`\`\`

### Deploy / rollback
\`\`\`bash
# deploy
[command]
# rollback to previous version
[command]
\`\`\`

### Scale up under load
\`\`\`bash
[command]
\`\`\`

### Clear a stuck queue
[steps]

---

## Troubleshooting

| Symptom | Likely Cause | Action |
| ------- | ------------ | ------ |
| High latency | DB connection pool exhausted | [action] |
| 5xx spike | Upstream dependency down | [action] |
| Memory growth | [cause] | [action] |

---

## Escalation

| Level | Contact | When |
| ----- | ------- | ---- |
| L1 | On-call engineer | First responder |
| L2 | [team lead] | Unresolved after 30 min |
| L3 | [service owner / vendor] | Data loss or extended outage |

**Incident channel:** [#incident-slack-channel]
`,
  },
  {
    id: 'postmortem',
    name: 'Postmortem',
    category: 'dev',
    icon: '🔥',
    content: `# Incident Postmortem: [Short Title]

**Date of incident:** YYYY-MM-DD
**Authors:** [names]
**Status:** Draft | Reviewed | Final
**Severity:** SEV1 | SEV2 | SEV3

---

## Summary

[2-4 sentences: what happened, who was affected, and for how long. Written so a non-technical reader understands.]

## Impact

- **Users affected:** [number / percentage]
- **Duration:** [start time → end time, total]
- **Services affected:** [list]
- **Business impact:** [revenue, SLA breach, support load]

---

## Timeline

All times in [timezone].

| Time | Event |
| ---- | ----- |
| HH:MM | [Trigger / first symptom] |
| HH:MM | Alert fired / incident declared |
| HH:MM | [Investigation step] |
| HH:MM | Root cause identified |
| HH:MM | Mitigation applied |
| HH:MM | Service fully restored |

---

## Root Cause

[The actual underlying cause — not just the symptom. Explain the chain of events. What changed, what assumption broke.]

## Detection

How was this detected? Did monitoring catch it, or did a user report it? How long until detection?

## Resolution

What action restored service? Was it a fix, a rollback, or a workaround?

---

## What Went Well

- [Something that helped — good alerting, fast response, etc.]

## What Went Wrong

- [A gap — slow detection, missing runbook, etc.]

## Where We Got Lucky

- [Something that could have been worse]

---

## Action Items

| Action | Owner | Priority | Due | Status |
| ------ | ----- | -------- | --- | ------ |
| [Preventive fix] | | P1 | | Open |
| [Monitoring improvement] | | P2 | | Open |
| [Runbook / docs update] | | P3 | | Open |

---

## Lessons Learned

[The durable takeaway. What does the team now know that it didn't before? This is blameless — focus on systems, not people.]
`,
  },

  // ─── Ship · Launch & GTM ───────────────────────────────────
  {
    id: 'ph-launch',
    name: 'Product Hunt Launch Kit',
    category: 'ship',
    icon: '🐱',
    content: `# Product Hunt Launch Kit — [Product Name]

## Tagline (60 chars max)
[Verb-first, benefit-led. e.g. "Ship your SaaS MVP in a weekend"]

## Topics / tags
[3–4 PH topics: e.g. Developer Tools, Productivity, SaaS]

## Gallery checklist
- [ ] Thumbnail (240×240, logo on solid bg)
- [ ] First gallery image = clearest value shot
- [ ] 3–5 images: hero, key feature, before/after, social proof
- [ ] 30–60s demo GIF or video
- [ ] All images 1270×760

## First comment (maker)
Hey hunters 👋

I built [Product] because [personal pain / origin story in one line].

**What it does:** [one sentence].

**Who it's for:** [audience].

**What's different:** [the one wedge].

Today's launch includes [headline feature]. I'm here all day — ask me anything, and I'd love your honest feedback.

[Special launch offer, if any.]

## Reply templates
- **"How is this different from X?"** → [crisp differentiation]
- **"Pricing?"** → [tiers in one line + link]
- **"Is there a free plan?"** → [yes/no + what's included]

## Launch-day promo plan
- [ ] Email list: "we're live on PH" with direct link
- [ ] X/Twitter thread + pinned
- [ ] Relevant subreddits / communities (value-first, not spammy)
- [ ] DM 10 supporters before 9am PT
`,
  },
  {
    id: 'launch-checklist',
    name: 'Launch Day Checklist',
    category: 'ship',
    icon: '✅',
    content: `# Launch Day Checklist — [Product]

**Launch date:** [YYYY-MM-DD]  ·  **Channel(s):** [PH / HN / Reddit / X]

## T-7 days
- [ ] Landing page live + analytics installed
- [ ] Payment/checkout tested end-to-end
- [ ] Demo video / GIF recorded
- [ ] Waitlist / email list warmed up
- [ ] Draft all launch copy (PH, HN, X, email)

## T-1 day
- [ ] Schedule PH for 12:01am PT
- [ ] Queue X thread
- [ ] DM/email supporters with the direct link
- [ ] Final QA on mobile + slow connection

## Launch day
- [ ] Post goes live — verify links
- [ ] Maker first comment posted
- [ ] Share to X, LinkedIn, relevant communities
- [ ] Reply to every comment within 30 min
- [ ] Monitor error logs + uptime

## Channel copy
### Hacker News (Show HN)
\\\`Show HN: [Product] – [what it does in 6 words]\\\`

[2–3 sentence body: what, why you built it, what feedback you want.]

### Reddit (value-first)
[Lead with the problem and what you learned; mention the product as the solution, not the headline.]

### X / Twitter
[Hook line] 🧵
[Problem → solution → demo → CTA across 4–6 posts]

## T+1 to T+7
- [ ] Thank-you post + metrics recap
- [ ] Follow up with signups (onboarding email)
- [ ] Write a "what I learned launching" post
`,
  },
  {
    id: 'build-in-public',
    name: 'Build-in-Public Update',
    category: 'ship',
    icon: '📣',
    content: `# Build-in-Public Update — Week [N]

## TL;DR
[One line: the headline of the week.]

## Metrics
| Metric | Last week | This week | Δ |
| ------ | --------- | --------- | --- |
| MRR | $[x] | $[y] | [+/-] |
| Signups | [x] | [y] | [+/-] |
| Active users | [x] | [y] | [+/-] |
| Churn | [x]% | [y]% | [+/-] |

## Shipped
- [Feature / fix]
- [Feature / fix]

## Learned
- [Insight — what surprised you, what data told you.]

## Next week
- [ ] [Top priority]
- [ ] [Second priority]

## Ask
[What you need from your audience: feedback, intros, beta testers.]
`,
  },
  {
    id: 'waitlist',
    name: 'Waitlist / Pre-launch Page',
    category: 'ship',
    icon: '⏳',
    content: `# [Product] — [One-line promise]

> [Sub-headline: who it's for + the outcome they get.]

**[ Join the waitlist → ]**

---

## The problem
[Describe the painful status quo in 2–3 sentences. Make the reader nod.]

## What we're building
[The solution in plain language. Focus on outcome, not features.]

## Why now
[The shift — tech, market, or behavior — that makes this the right moment.]

## What you get for joining early
- [ ] Early access before public launch
- [ ] Founding-member pricing locked in
- [ ] Direct line to shape the roadmap

---

**Be first in line.**  [ Enter your email → ]

*No spam. One launch email + occasional progress notes.*
`,
  },

  // ─── Ship · Marketing & site copy ──────────────────────────
  {
    id: 'landing-copy',
    name: 'Landing Page Copy',
    category: 'ship',
    icon: '🪧',
    content: `# Landing Page Copy — [Product]

## Hero
**Headline:** [Outcome-driven, 6–10 words. The promise.]
**Sub-headline:** [Who it's for + how it works, one sentence.]
**Primary CTA:** [Start free / Get early access]
**Secondary CTA:** [See how it works / Watch demo]

## Social proof bar
[Logos / "Trusted by 1,200+ builders" / star rating]

## Problem → Agitation
[Name the pain. Make it vivid. What does it cost them today?]

## Solution
[How the product removes the pain. 3 short paragraphs max.]

## Features (benefit-first)
| Feature | What it means for you |
| ------- | --------------------- |
| [Feature] | [Benefit / outcome] |
| [Feature] | [Benefit / outcome] |
| [Feature] | [Benefit / outcome] |

## How it works
1. [Step — sign up / connect]
2. [Step — the core action]
3. [Step — the payoff]

## Pricing teaser
[One line + link to pricing. Anchor on value.]

## FAQ
**Is there a free plan?** [Answer.]
**How is this different from [alt]?** [Answer.]
**Can I cancel anytime?** [Answer.]

## Final CTA
**[Headline restating the promise]**
[ Start now → ]
`,
  },
  {
    id: 'pricing-tiers',
    name: 'Pricing Tiers',
    category: 'ship',
    icon: '💳',
    content: `# Pricing — [Product]

> [One-line value anchor: "Pay for outcomes, not seats."]

| | Free | Pro | Team |
| ----- | ---- | --- | ---- |
| **Price** | $0 | $[x]/mo | $[y]/mo |
| **Best for** | Trying it out | Solo builders | Small teams |
| [Core feature] | ✓ | ✓ | ✓ |
| [Limit, e.g. projects] | 1 | Unlimited | Unlimited |
| [Pro feature] | — | ✓ | ✓ |
| [Team feature] | — | — | ✓ |
| Support | Community | Email | Priority |

## FAQ
**Can I change plans later?** Yes — upgrade or downgrade anytime, prorated.
**Do you offer annual billing?** [Yes — 2 months free / No.]
**Is there a money-back guarantee?** [14-day, no questions asked.]

## CTA
**[Start free — no card required]**
`,
  },
  {
    id: 'cold-outreach',
    name: 'Cold Outreach Scripts',
    category: 'ship',
    icon: '✉️',
    content: `# Cold Outreach Scripts — [Product]

> Rule: lead with their problem, not your product. One ask per message.

## Cold email (short)
**Subject:** [specific outcome / question — under 6 words]

Hi [Name],

[One line showing you did your homework — their context.]

[One line: the problem you suspect they have.]

I built [Product] that [outcome in plain terms]. Worth a quick look?

[Single clear CTA — a link or a yes/no question.]

[Your name]

## Follow-up (3 days later)
Hi [Name] — floating this back up. [One new angle or proof point.] Happy to send a 60-second demo if useful.

## Cold DM (X / LinkedIn)
Hey [Name] — saw [specific thing]. I'm building [Product] for [audience]. Mind if I share a quick demo? No pitch, just want your read on it.

## Warm intro request
Hi [Mutual] — would you be open to introing me to [Name] at [Company]? I'm building [Product] and think [Name] would have sharp feedback. Blurb below you can forward:

> [2-sentence forwardable blurb.]
`,
  },
  {
    id: 'seo-post',
    name: 'SEO Blog Post Scaffold',
    category: 'ship',
    icon: '🔍',
    content: `# [Primary Keyword]: [Compelling Title]

> **Target keyword:** [keyword]
> **Search intent:** [informational / commercial / transactional]
> **Meta description (≤155 chars):** [benefit + keyword]
> **Slug:** /[keyword-slug]

## Introduction
[Hook + state the question. Promise the answer. Include keyword naturally in first 100 words.]

## [H2 — answer the main question directly]
[Concise answer up top for featured-snippet capture.]

## [H2 — supporting section]
[Detail, examples, data.]

### [H3 — sub-point]
[Detail.]

## [H2 — practical / how-to]
1. [Step]
2. [Step]
3. [Step]

## [H2 — comparison or common mistakes]
| Option | Pros | Cons |
| ------ | ---- | ---- |
| [A] | [..] | [..] |
| [B] | [..] | [..] |

## FAQ
**[Question with long-tail keyword]?** [Answer.]
**[Question]?** [Answer.]

## Conclusion
[Recap + soft CTA to the product.]

---
*Internal links: [related post 1], [related post 2]. CTA: [link].*
`,
  },

  // ─── Ship · Product & planning ─────────────────────────────
  {
    id: 'prd',
    name: 'PRD One-Pager',
    category: 'ship',
    icon: '📄',
    content: `# PRD — [Feature / Product Name]

**Author:** [name]  ·  **Date:** [YYYY-MM-DD]  ·  **Status:** Draft

## Problem
[What problem are we solving, for whom? Why does it matter now?]

## Goal & success metrics
- **Goal:** [the outcome we want]
- **Metrics:** [how we'll know — e.g. activation +10%, churn -2%]

## Users
[Primary persona + their job-to-be-done.]

## Solution
[The proposed approach in plain language. Link to designs if any.]

## Scope
**In:**
- [Capability]
- [Capability]

**Out (non-goals):**
- [Explicitly not doing this]
- [Not now]

## Requirements
| # | Requirement | Priority |
| - | ----------- | -------- |
| 1 | [..] | Must |
| 2 | [..] | Should |
| 3 | [..] | Could |

## Risks & open questions
- [Risk / unknown]
- [Dependency]

## Milestones
- [ ] [Milestone — date]
- [ ] [Milestone — date]
`,
  },
  {
    id: 'lean-canvas',
    name: 'Lean Canvas',
    category: 'ship',
    icon: '🧭',
    content: `# Lean Canvas — [Product]

**Date:** [YYYY-MM-DD]

| Block | Notes |
| ----- | ----- |
| **Problem** | [Top 1–3 problems] |
| **Customer segments** | [Target users + early adopters] |
| **Unique value prop** | [Single clear, compelling message] |
| **Solution** | [Top 3 features] |
| **Channels** | [Path to customers] |
| **Revenue streams** | [Pricing model + revenue] |
| **Cost structure** | [Key costs] |
| **Key metrics** | [The numbers that matter] |
| **Unfair advantage** | [Can't be easily copied or bought] |

## Riskiest assumption
[The one belief that, if wrong, sinks the whole thing.]

## Next experiment
[Cheapest test to validate or kill the riskiest assumption.]
`,
  },
  {
    id: 'roadmap',
    name: 'Public Roadmap',
    category: 'ship',
    icon: '🗺️',
    content: `# [Product] Roadmap

> Last updated: [YYYY-MM-DD]. This is a direction, not a guarantee.

## 🔨 Now (shipping)
- [ ] [Item — the thing in active build]
- [ ] [Item]

## ⏭️ Next (this quarter)
- [ ] [Item]
- [ ] [Item]

## 🔭 Later (exploring)
- [ ] [Item]
- [ ] [Item]

## ✅ Recently shipped
- [x] [Item] — [date]
- [x] [Item] — [date]

## 💡 Under consideration
[Ideas we're weighing. Vote / reply to influence priority: [link].]
`,
  },
  {
    id: 'interview-script',
    name: 'Customer Interview Script',
    category: 'ship',
    icon: '🎙️',
    content: `# Customer Interview — [Segment]

**Goal:** Understand the problem, not pitch the product. Listen 80%, talk 20%.

## Warm-up
- Tell me about your role and a typical day.
- Walk me through how you currently handle [problem area].

## The problem (past behavior, not hypotheticals)
- When was the last time you ran into [problem]? What happened?
- What did you do to solve it? What tools did you try?
- What was frustrating about that?
- How much time / money does this cost you?

## Severity
- On a scale of 1–10, how painful is this? Why that number?
- What have you done to fix it — searched, paid, built something?

## Solution (only at the end)
- If something could [outcome], what would that need to do for you?
- [Show concept] — what's your honest first reaction?

## Wrap
- Who else struggles with this that I should talk to?
- Can I follow up when there's something to try?

## Notes
> Capture exact quotes. Watch for emotion and workarounds — those signal real pain.
`,
  },
  {
    id: 'mvp-scope',
    name: 'MVP Scope Cut',
    category: 'ship',
    icon: '🔪',
    content: `# MVP Scope — [Product]

**One-sentence MVP:** [The smallest thing that delivers the core outcome.]

## The core loop
[The single user journey the MVP must nail, start to finish.]

## Scope cut
| Feature | Decision | Why |
| ------- | -------- | --- |
| [Feature] | **Must** | [Core to the loop] |
| [Feature] | **Must** | [..] |
| [Feature] | Should | [Adds value, not blocking] |
| [Feature] | **Won't (v1)** | [Cut — distraction / later] |
| [Feature] | **Won't (v1)** | [..] |

## Definition of done
- [ ] Core loop works end-to-end
- [ ] One way to pay (if paid)
- [ ] Basic analytics on the activation event
- [ ] Deployable + monitored

## Explicitly NOT in v1
[List the tempting features you are refusing to build yet. Protect the timeline.]
`,
  },

  // ─── Prompts · Copy-paste AI prompt library ────────────────
  {
    id: 'prompt-landing-copy',
    name: 'Prompt — Landing Copywriter',
    category: 'prompts',
    icon: '🪄',
    content: `# Prompt — Landing Page Copywriter

**How to use:** Fill the {{placeholders}}, paste into your LLM. Ask for 3 variants.

\\\`\\\`\\\`
You are a senior SaaS conversion copywriter.

Product: {{product name + one-line description}}
Audience: {{who it's for}}
Core outcome: {{the transformation the user gets}}
Tone: {{e.g. confident, friendly, no hype}}
Key differentiator: {{the one wedge vs competitors}}

Write landing page copy with these sections:
1. Hero headline (6–10 words, outcome-led) + sub-headline
2. 3 benefit-first feature bullets
3. A problem→solution paragraph
4. 3 FAQ entries that handle the top objections
5. A final CTA line

Constraints: concrete over clever, no buzzwords, active voice.
Give me 3 distinct headline options before the full copy.
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-cold-email',
    name: 'Prompt — Cold Email Writer',
    category: 'prompts',
    icon: '📧',
    content: `# Prompt — Cold Email Writer

**How to use:** Fill placeholders, paste into your LLM.

\\\`\\\`\\\`
You are an expert at writing short, high-reply cold emails (B2B).

Sender: {{your name + what you do}}
Product: {{product + outcome}}
Recipient: {{role, company, anything specific you know about them}}
Goal of email: {{book a call / get a reply / start a trial}}

Write a cold email under 90 words that:
- Opens with a personalized, non-generic first line
- Names the recipient's likely problem
- States the outcome (not features) in one line
- Ends with ONE low-friction ask

Then write a 2-line follow-up for 3 days later with a fresh angle.
No flattery, no "I hope this finds you well", no jargon.
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-seo-post',
    name: 'Prompt — SEO Blog Generator',
    category: 'prompts',
    icon: '📈',
    content: `# Prompt — SEO Blog Post Generator

**How to use:** Fill placeholders. Run the outline step first, then the draft.

\\\`\\\`\\\`
You are an SEO content strategist and writer.

Target keyword: {{keyword}}
Search intent: {{informational / commercial / transactional}}
Audience: {{who}}
Product to softly promote: {{product + link context}}

Step 1 — Output:
- An H1 title with the keyword (compelling, not clickbait)
- Meta description (≤155 chars)
- A featured-snippet answer (40–55 words)
- An H2/H3 outline covering the topic + a comparison table idea + 4 FAQ questions

Wait for my "go" before writing the full draft.

Step 2 (on "go") — Write the full post:
- Keyword in first 100 words, used naturally (no stuffing)
- Skimmable: short paragraphs, lists, one table
- One soft CTA to the product at the end
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-code-review',
    name: 'Prompt — Code Review',
    category: 'prompts',
    icon: '🔬',
    content: `# Prompt — Code Review

**How to use:** Paste your diff or file after the prompt.

\\\`\\\`\\\`
You are a meticulous senior engineer doing a focused code review.

Review the code below for, in priority order:
1. Correctness bugs and edge cases
2. Security issues (injection, authz, secrets, unsafe input)
3. Race conditions / error handling gaps
4. Readability and naming

Rules:
- One finding per line, format: \\\`severity: problem — suggested fix\\\`
- Severities: 🔴 critical, 🟠 major, 🟡 minor
- No praise, no style nits unless they change meaning
- If you're unsure, say so and explain the risk

Code:
{{paste diff or file here}}
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-debug',
    name: 'Prompt — Bug Repro & Debug',
    category: 'prompts',
    icon: '🐛',
    content: `# Prompt — Bug Repro & Debug

**How to use:** Fill in what you know; paste logs/code at the end.

\\\`\\\`\\\`
You are a systematic debugger. Do not guess at fixes.

Symptom: {{what's happening}}
Expected: {{what should happen}}
Environment: {{language, framework, versions, OS}}
What I've tried: {{steps already taken}}

Process:
1. Restate the bug in one line.
2. List the 3 most likely root causes, ranked, with reasoning.
3. For the top cause, give the smallest experiment to confirm or rule it out.
4. Only after confirming, propose a minimal fix + a test that reproduces the bug first.

Relevant logs / code:
{{paste here}}
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-persona',
    name: 'Prompt — User Persona Generator',
    category: 'prompts',
    icon: '🧑‍🤝‍🧑',
    content: `# Prompt — User Persona Generator

**How to use:** Fill placeholders, paste into your LLM.

\\\`\\\`\\\`
You are a product researcher.

Product: {{product + outcome}}
What I know about users: {{any data, signups, interviews, guesses}}

Generate 3 distinct user personas. For each:
- Name + one-line archetype
- Job-to-be-done (the progress they're trying to make)
- Top 3 pains with the status quo
- Where they hang out / how they'd discover us
- The objection most likely to stop them buying
- A one-line message that would resonate

End with: which persona to target first for an MVP, and why.
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-competitor',
    name: 'Prompt — Competitor Analysis',
    category: 'prompts',
    icon: '⚔️',
    content: `# Prompt — Competitor Analysis

**How to use:** List competitors in the placeholder; paste into your LLM.

\\\`\\\`\\\`
You are a market analyst for a scrappy indie SaaS.

My product: {{product + target user}}
Competitors: {{names / urls}}

Produce:
1. A comparison table: competitor | positioning | pricing | strength | weakness
2. The gap in the market they're all missing
3. A wedge I (a small solo builder) could win on
4. 3 messaging angles that differentiate without claiming feature parity
5. Pricing recommendation given the landscape

Be honest about where competitors are genuinely better.
\\\`\\\`\\\`
`,
  },
  {
    id: 'prompt-prd',
    name: 'Prompt — PRD from an Idea',
    category: 'prompts',
    icon: '🧩',
    content: `# Prompt — PRD from a Rough Idea

**How to use:** Describe the idea in the placeholder; paste into your LLM.

\\\`\\\`\\\`
You are a pragmatic product manager who ruthlessly cuts scope.

Rough idea: {{describe the feature or product idea}}
Target user: {{who}}
Constraint: {{solo builder / small team / timeline}}

Write a one-page PRD with:
- Problem statement (who + pain + why now)
- Goal + 1–2 measurable success metrics
- Proposed solution (plain language)
- Scope: Must / Should / Won't-do-in-v1 (be aggressive on Won't)
- Top 2 risks or open questions
- A 3-milestone path to a shippable MVP

Then challenge me: name the single riskiest assumption and the cheapest test for it.
\\\`\\\`\\\`
`,
  },
];
