.PHONY: setup run migrate seed test clean help

help: ## Show this help message
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

setup: ## Create virtual environment and install dependencies
	@echo "Setting up Python environment with uv..."
	uv venv .venv
	@echo "Installing dependencies..."
	. .venv/bin/activate && uv pip install -r requirements.txt
	@echo "Copying environment file..."
	cp env.example .env
	@echo "Setup complete! Run 'make migrate' next."

run: ## Start the development server
	@echo "Starting PlannerStudio API server..."
	. .venv/bin/activate && uvicorn apps.api.main:app --reload --port 8000

migrate: ## Run database migrations
	@echo "Running database migrations..."
	. .venv/bin/activate && alembic upgrade head

seed: ## Seed database with demo data
	@echo "Seeding database with demo data..."
	. .venv/bin/activate && python apps/api/seeds/seed_demo.py

test: ## Run test suite
	@echo "Running tests..."
	. .venv/bin/activate && pytest -q

test-cov: ## Run tests with coverage
	@echo "Running tests with coverage..."
	. .venv/bin/activate && pytest --cov=apps --cov-report=html --cov-report=term

lint: ## Run linting
	@echo "Running linting..."
	. .venv/bin/activate && python -m flake8 apps/ tests/

clean: ## Clean up generated files
	@echo "Cleaning up..."
	rm -rf .venv/
	rm -rf __pycache__/
	rm -rf .pytest_cache/
	rm -rf htmlcov/
	rm -rf *.egg-info/
	rm -f plannerstudio.db
	find . -type f -name "*.pyc" -delete
	find . -type d -name "__pycache__" -delete

dev-deps: ## Install development dependencies
	. .venv/bin/activate && uv pip install black isort flake8 mypy

format: ## Format code
	. .venv/bin/activate && black apps/ tests/
	. .venv/bin/activate && isort apps/ tests/

check-ollama: ## Check if Ollama is running
	@echo "Checking Ollama service..."
	@curl -s http://localhost:11434/api/tags > /dev/null && echo "✅ Ollama is running" || echo "❌ Ollama is not running. Please start it with 'ollama serve'"

full-setup: setup migrate seed ## Complete setup: environment, migrations, and seed data
	@echo "🎉 PlannerStudio backend is ready!"
	@echo "Start the server with: make run"
	@echo "Don't forget to start Ollama: ollama serve"
