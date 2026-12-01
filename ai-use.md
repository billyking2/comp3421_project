# AI Use Declaration — COMP3421 Final Project

- **Project Title:** E-bookshop
- **Student Name:** Huang Lok Shu (Rocky Huang)
- **Student ID:** 23079879D
- **Group Format:** Solo (Group 11)
- **Declared Coding Route:** **Vibe coding**

---

## 1. AI Tools Used

| Tool | Environment / Interface | Primary Purpose |
|---|---|---|
| **Copilot** | Web interface | component/route boilerplate, validation & test case drafting, and documentation organization |
| **Google Gemini** | Web interface | Troubleshooting environment/deployment issues, reviewing API/SQL logic, and drafting/editing documentation sections |

---

## 2. Summary of AI-Assisted Parts

AI tools were used to accelerate boilerplate generation, initial drafts, and debugging across parts of the repository rather than producing entire unedited modules. All core architecture decisions, database schema design, API contracts, UI integration, and cloud deployment configurations were authored or verified manually.

| Area / Path | AI-Assisted Parts | Manual Work & Integration |
|---|---|---|
| **Frontend (`source/frontend/src/`)** | Initial Vue 3 Single-File Component (`<template>` / `<style>`) boilerplate, responsive CSS media-query adjustments, and Axios service wrapper templates | Page routing (`Vue Router`), state management (`Pinia`), ECharts dashboard integration, Element Plus UI layout, and responsive testing across desktop and mobile viewports |
| **Backend (`source/backend/src/`)** | Express 5 route scaffolding, input validation helper edge cases, and parameterized SQL transaction boilerplate | REST API endpoint design, `bcryptjs` password hashing, `HttpOnly` JWT cookie authentication, admin role authorization middleware, and inventory/order consistency rules |
| **Database (`source/database/`)** | Assistance drafting sample `INSERT` rows in `seed.sql` and checking PostgreSQL constraint/index syntax | Relational schema design (`schema.sql`), foreign-key/check constraints, and seeded book/user/order fixtures |
| **Tests (`source/backend/tests/`)** | Initial test case drafts for username/email/password boundary validation and API integration flows | Configuring isolated `_test` schema execution, running `pnpm test`, and verifying pass/fail results |
| **Documentation (`README.md`, `report.pdf`)** | Structuring and summarizing codebase architecture, API tables, and setup steps into initial drafts | Verifying every command, environment variable, deployment detail, screenshot, and reference against the submitted build |

---

## 3. Verification and Quality Assurance

Every AI-assisted snippet and documentation section was reviewed and verified before inclusion in the final submission:

1. **Line-by-Line Code Review:** Inspected all generated TypeScript, Vue, SQL, and CSS snippets to ensure alignment with project requirements, security boundaries (parameterized queries, no exposed secrets), and full personal understanding for the recorded demo and Q&A.
2. **Static Analysis & Build Checks:** Verified the codebase using `pnpm eslint`, `pnpm run type-check` (`vue-tsc`), and `pnpm run build` with zero errors.
3. **Automated & Manual Testing:** Ran backend validation and database integration tests (`pnpm test`) against an isolated PostgreSQL test database, and manually verified end-to-end customer and admin workflows both locally and on the live AWS EC2 + RDS deployment.