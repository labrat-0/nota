export interface Template {
  id: string;
  name: string;
  content: string;
}

export const templates: Template[] = [
  {
    id: 'readme',
    name: 'README',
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

Pull requests welcome. Open an issue first to discuss major changes.

## License

[MIT](LICENSE)
`,
  },
  {
    id: 'blog',
    name: 'Blog Post',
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

Wrap up. What should the reader take away or do next?

---

*Tagged: tag1, tag2*
`,
  },
  {
    id: 'spec',
    name: 'Technical Spec',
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
    content: `# Your Name

email@example.com · City, Country

---

## Experience

### Job Title — Company Name
*Month Year – Present*

- Achievement that demonstrates impact
- Achievement with a metric

### Previous Job Title — Previous Company
*Month Year – Month Year*

- Achievement

---

## Education

### Degree Name — University Name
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

---

## Next Meeting

**Topics:**
`,
  },
];
