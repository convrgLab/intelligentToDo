# Git Repository Setup Guide

## 🚀 Quick Start

This repository is configured with comprehensive security and best practices.

### Initial Setup

```bash
# Clone the repository
git clone <repository-url>
cd plannerStudio

# Install dependencies
# Backend
source .venv/bin/activate
pip install -r requirements.txt

# Frontend
npm install

# Set up environment
cp env.example .env
# Edit .env with your configuration

# Initialize database
make migrate
make seed

# Start development servers
make run  # Backend
npm run dev  # Frontend
```

## 🔒 Security Configuration

### What's Protected

The `.gitignore` file protects sensitive information:

- **Environment files**: `.env*` files are never committed
- **Database files**: Local `.db` files are excluded
- **Debug files**: `debug_*.py` scripts are excluded
- **Documentation**: `docs/` folder is excluded as requested
- **Dependencies**: `node_modules/`, `.venv/` are excluded
- **Build artifacts**: `dist/`, `build/` folders are excluded
- **IDE files**: Editor-specific files are excluded
- **OS files**: System files like `.DS_Store` are excluded

### Environment Setup

1. **Copy the example environment file**:
   ```bash
   cp env.example .env
   ```

2. **Configure your environment**:
   ```bash
   # Edit .env with your settings
   nano .env
   ```

3. **Never commit `.env` files** - they're automatically ignored

## 📁 Repository Structure

```
plannerStudio/
├── .gitignore              # Comprehensive ignore rules
├── .gitattributes          # File handling configuration
├── SECURITY.md             # Security guidelines
├── GIT_SETUP.md           # This file
├── README.md              # Project documentation
├── env.example            # Environment template
├── requirements.txt       # Python dependencies
├── package.json           # Node.js dependencies
├── Makefile              # Development commands
├── apps/                 # Backend API
│   └── api/
├── src/                  # Frontend React app
├── tests/                # Test files
└── docs/                 # Documentation (gitignored)
```

## 🛠️ Development Workflow

### Before Committing

1. **Check for sensitive data**:
   ```bash
   git status
   # Ensure no .env, .db, debug_*.py files are staged
   ```

2. **Review changes**:
   ```bash
   git diff --cached
   # Check for any hardcoded secrets or sensitive info
   ```

3. **Run tests**:
   ```bash
   # Backend tests
   make test

   # Frontend tests
   npm test
   ```

### Committing Changes

```bash
# Add changes
git add .

# Commit with descriptive message
git commit -m "feat: add new feature"

# Push to remote
git push origin main
```

## 🔍 Security Checklist

Before every commit, verify:

- [ ] No `.env` files in staging area
- [ ] No database files (`.db`, `.sqlite`) in staging area
- [ ] No debug files (`debug_*.py`) in staging area
- [ ] No hardcoded secrets in code
- [ ] No sensitive data in logs
- [ ] Documentation folder is excluded

## 📋 Git Hooks (Optional)

You can set up pre-commit hooks to automatically check for security issues:

```bash
# Create pre-commit hook
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
# Check for sensitive files
if git diff --cached --name-only | grep -E '\.(env|db|sqlite)$|debug_|\.log$'; then
    echo "❌ Sensitive files detected! Please remove them before committing."
    exit 1
fi

# Check for hardcoded secrets
if git diff --cached | grep -i 'password\|secret\|key\|token' | grep -v 'example\|template'; then
    echo "⚠️  Potential hardcoded secrets detected. Please review."
    exit 1
fi

echo "✅ Security checks passed"
EOF

chmod +x .git/hooks/pre-commit
```

## 🚨 Emergency Procedures

### If You Accidentally Commit Sensitive Data

1. **Immediately remove the file**:
   ```bash
   git rm --cached sensitive-file.txt
   git commit -m "remove sensitive file"
   ```

2. **Add to .gitignore**:
   ```bash
   echo "sensitive-file.txt" >> .gitignore
   git add .gitignore
   git commit -m "update gitignore"
   ```

3. **If already pushed, rewrite history**:
   ```bash
   git filter-branch --force --index-filter \
   'git rm --cached --ignore-unmatch sensitive-file.txt' \
   --prune-empty --tag-name-filter cat -- --all
   git push origin --force --all
   ```

## 📚 Additional Resources

- [Git Security Best Practices](https://git-scm.com/docs/gitignore)
- [GitHub Security Guidelines](https://docs.github.com/en/code-security)
- [OWASP Security Guidelines](https://owasp.org/www-project-top-ten/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Follow security guidelines
4. Submit a pull request

---

**Remember**: Security is everyone's responsibility. When in doubt, ask before committing sensitive information.
