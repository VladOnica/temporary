# Dome - AI-Powered Task Manager

A full-stack task management application with AI assistant powered by Claude.

## Tech Stack

- **Backend**: Java 21, Spring Boot 3.4.3, Spring Security (JWT), Spring Data JPA
- **Frontend**: Angular 21, TypeScript, SCSS
- **Database**: PostgreSQL 16
- **AI**: Anthropic Claude API
- **DevOps**: Docker, Docker Compose, Nginx

## Features

- Task management with priorities, due dates, recurrence and subtasks
- Organize tasks into modules, sections and labels
- Multiple views: inbox, calendar, gantt chart, kanban board, dashboard
- AI chat assistant for task automation and insights
- Activity log and analytics with streaks and completion tracking
- Multi-language support (English, Romanian, Russian)
- File attachments (PDF, DOCX, PPTX)
- Email notifications
- PWA support

## Getting Started

### Prerequisites

- Docker and Docker Compose

### Setup

1. Clone the repository:
```bash
git clone https://github.com/your-username/dome-ai.git
cd dome-ai
```

2. Create a `.env` file in the root directory:
```env
ANTHROPIC_API_KEY=your-api-key
JWT_SECRET=your-secret-key
```

3. Start the application:
```bash
docker compose up --build -d
```

4. Open http://localhost:4200

### Services

| Service    | Port |
|------------|------|
| Frontend   | 4200 |
| Backend    | 8080 |
| PostgreSQL | 5432 |

## Project Structure

```
dome-ai/
├── backend/          # Spring Boot API
├── frontend/         # Angular SPA
├── e2e/              # Playwright E2E tests
└── docker-compose.yml
```
