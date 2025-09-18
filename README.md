# Intelligent Todo - AI-Powered Task Management

A next-level task manager with an AI productivity copilot that helps you organize, prioritize, and complete your work more efficiently.

![Intelligent Todo](https://via.placeholder.com/1200x600/4f46e5/ffffff?text=Intelligent+Todo+Dashboard)

## 🚀 Features

### Core Functionality
- **Smart Task Management**: Create, edit, and organize tasks with natural language input
- **AI-Powered Categorization**: Automatically categorize and prioritize tasks
- **Multiple Views**: Board (Kanban), List, Calendar, Timeline, and Analytics views
- **Project Organization**: Group tasks into projects with customizable workflows
- **Intelligent Inbox**: Review and categorize uncategorized tasks with AI suggestions

### AI Copilot Features
- **Natural Language Task Entry**: "Remind me to call mom after work tomorrow"
- **Auto-Categorization**: AI suggests projects, labels, and priorities
- **Subtask Generation**: Automatically break down complex tasks
- **Smart Scheduling**: AI-powered week planning and prioritization
- **Conversational Assistant**: Chat with AI about your tasks and schedule

### Productivity Tools
- **Dashboard**: Overview of tasks, deadlines, and productivity metrics
- **Analytics**: Burndown charts, velocity tracking, and progress insights
- **Bulk Operations**: Import/export tasks, bulk categorization
- **Team Collaboration**: Project sharing and team member management (UI)
- **Mobile Responsive**: Works seamlessly across all devices

## 🛠 Technology Stack

### Frontend
- **React 18**: Modern React with hooks and concurrent features
- **TypeScript**: Type-safe development with strict configuration
- **Vite**: Fast build tool and development server
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Beautifully designed component library
- **TanStack Query**: Server state management and caching
- **React Router DOM**: Client-side routing
- **Lucide React**: Beautiful icon library
- **next-themes**: Dark/Light mode with system preference support

### Backend
- **FastAPI**: Modern, fast Python web framework
- **SQLAlchemy 2.x**: Modern Python SQL toolkit and ORM
- **Alembic**: Database migration tool
- **Pydantic v2**: Data validation using Python type annotations
- **Ollama**: Local LLM inference with llama3.2 model
- **SQLite/PostgreSQL**: Database with development and production options
- **httpx**: Modern async HTTP client for Python
- **pytest**: Testing framework with comprehensive test suite

## 📦 Quick Start

### Prerequisites
- **Node.js 18+** and npm for frontend (install with [nvm](https://github.com/nvm-sh/nvm#installing-and-updating))
- **Python 3.11+** for backend
- **Ollama** for local AI features (optional)

### Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```
The frontend will be available at `http://localhost:3000`

### Backend Setup
```bash
# Setup Python environment and dependencies
make setup

# Copy environment configuration
cp env.example .env

# Run database migrations
make migrate

# Seed database with demo data
make seed

# Start API server
make run
```
The backend API will be available at `http://localhost:8000`

### Ollama Setup (Optional AI Features)
```bash
# Install Ollama
# Visit https://ollama.ai for installation instructions

# Pull the required model
ollama pull llama3.2

# Start Ollama service
ollama serve
```

### Full Development Setup
```bash
# Backend (Terminal 1)
make setup && make migrate && make seed && make run

# Frontend (Terminal 2)  
npm install && npm run dev

# Ollama (Terminal 3 - Optional)
ollama serve
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000  
- **API Documentation**: http://localhost:8000/docs

## 🎯 Usage

### Getting Started
1. **Dashboard**: Start on the dashboard to see your tasks overview and AI insights
2. **Create Tasks**: Use natural language in the AI Assistant or create tasks manually
3. **Organize Projects**: Group related tasks into projects with custom workflows
4. **Review Inbox**: Categorize new tasks with AI suggestions
5. **Track Progress**: Use analytics to monitor your productivity

### Key Pages
- `/dashboard` - Daily overview and AI insights
- `/inbox` - Uncategorized tasks for review
- `/projects` - Project overview and management
- `/projects/{id}` - Individual project workspace with multiple views
- `/assistant` - AI-powered natural language task entry and chat
- `/settings` - User preferences and configuration

## 🤖 AI Features (Backend Implemented)

The backend includes complete AI endpoint implementations with Ollama integration:

- **Task Parsing API**: `/ai/parseTask` - Convert natural language to structured tasks
- **Categorization API**: `/ai/categorize` - Auto-assign projects and labels  
- **Prioritization API**: `/ai/prioritize` - Intelligent task prioritization
- **Subtask Generation**: `/ai/subtasks` - Break down complex tasks into actionable items
- **Project Summaries**: `/ai/summarizeProject` - Generate status reports with insights
- **Chat Assistant**: `/ai/chat` - Conversational task management and planning
- **Week Planning**: `/ai/planWeek` - AI-powered weekly task optimization

### AI Architecture
- **Local LLM**: Uses Ollama with llama3.2 model for privacy and speed
- **Structured Responses**: JSON-based responses with confidence scores
- **Fallback System**: Mock responses when Ollama is unavailable
- **Extensible Design**: Easy to swap LLM providers or add new AI features

## 📁 Project Structure

```
plannerStudio/
├── src/                     # Frontend React application
│   ├── components/
│   │   ├── layout/          # App layout components
│   │   └── ui/              # Reusable UI components (shadcn)
│   ├── pages/               # Route components
│   ├── lib/
│   │   ├── mock-data.ts     # Sample data and types
│   │   ├── api-client.ts    # API client with real backend integration
│   │   └── utils.ts         # Utility functions
│   ├── hooks/               # Custom React hooks
│   └── docs/                # Frontend documentation
├── apps/                    # Backend FastAPI application
│   └── api/
│       ├── main.py          # FastAPI application entry point
│       ├── db.py            # Database configuration
│       ├── models/          # SQLAlchemy ORM models
│       ├── schemas/         # Pydantic schemas
│       ├── routes/          # API route handlers
│       └── services/        # Business logic services
├── alembic/                 # Database migrations
├── tests/                   # Backend test suite
├── docs/                    # Comprehensive documentation
│   ├── BACKEND.md           # Backend architecture and implementation
│   ├── DATABASE.md          # Database schema and design
│   ├── API.md               # Complete API documentation
│   ├── ARCHITECTURE.md      # System architecture overview
│   ├── COMPONENTS.md        # Frontend component documentation
│   ├── DESIGN.md            # Design system and UI guidelines
│   ├── FEATURES.md          # Feature specifications
│   ├── FLOWS.md             # User flow documentation
│   └── MOCKS.md             # Mock data and testing
└── requirements.txt         # Python dependencies
```

## 🎨 Design System

The app uses a comprehensive design system built with:
- **HSL Color Palette**: Professional blue/teal theme with semantic tokens
- **Typography**: Clean, readable font hierarchy
- **Spacing**: Consistent spacing scale
- **Components**: Customized shadcn/ui components
- **Animations**: Smooth micro-interactions and transitions

## 🔧 Backend Integration

The backend is fully implemented and integrated with the frontend:

### ✅ Backend Features Implemented
- **Complete CRUD operations** for projects, tasks, columns, labels
- **Database persistence** with SQLite (PostgreSQL ready)
- **AI integrations** with Ollama support and fallback mocks
- **API documentation** at `/docs` endpoint
- **Health monitoring** and status checks
- **Demo data seeding** for quick development setup
- **Comprehensive test suite** with pytest
- **Drag and drop support** with real-time task updates
- **Real-time data synchronization** between frontend and backend

### 🔗 Frontend-Backend Integration
- **API Client**: Fully integrated with real backend endpoints
- **Environment Configuration**: Proper environment variable setup
- **Data Mapping**: Snake_case to camelCase conversion
- **Error Handling**: Comprehensive error handling and user feedback
- **Real-time Updates**: Automatic data refresh and synchronization

### Development Workflow
```bash
# Terminal 1: Start backend
cd plannerStudio
make run

# Terminal 2: Start frontend  
npm run dev

# Terminal 3: Start Ollama (optional)
ollama serve
```

### 📚 Documentation
- **[Backend Documentation](docs/BACKEND.md)**: Complete backend architecture and implementation
- **[Database Documentation](docs/DATABASE.md)**: Database schema and design details
- **[API Documentation](docs/API.md)**: Comprehensive API reference with examples
- **[Frontend Documentation](docs/COMPONENTS.md)**: React component documentation
- **[Deployment Guide](docs/DEPLOYMENT.md)**: Production deployment instructions
- **[Testing Guide](docs/TESTING.md)**: Comprehensive testing strategies and examples
- **[Architecture Overview](docs/ARCHITECTURE.md)**: System architecture and design decisions
- **[Feature Specifications](docs/FEATURES.md)**: Detailed feature documentation

## 📸 Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/800x500/4f46e5/ffffff?text=Dashboard+View)

### Project Board
![Project Board](https://via.placeholder.com/800x500/059669/ffffff?text=Kanban+Board)

### AI Assistant
![AI Assistant](https://via.placeholder.com/800x500/ea580c/ffffff?text=AI+Assistant)

## 🗺 Roadmap

### Phase 2 - Real AI Integration
- [ ] Connect to OpenAI/Claude APIs
- [ ] Real-time task parsing and categorization
- [ ] Advanced project analytics

### Phase 3 - Collaboration
- [ ] Multi-user projects
- [ ] Real-time collaboration
- [ ] Team analytics and reporting

### Phase 4 - Advanced Features
- [ ] Mobile PWA
- [ ] Offline support
- [ ] Push notifications
- [ ] Calendar integrations
- [ ] Time tracking

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests for any improvements.

---

Built with ❤️ using React, TypeScript, and AI