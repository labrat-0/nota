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
];
