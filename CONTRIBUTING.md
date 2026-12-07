# 🤝 Contributing to Zero Trust AI

Thank you for your interest in contributing to Zero Trust AI! This document provides guidelines and instructions for contributing.

---

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing Guidelines](#testing-guidelines)
- [Documentation](#documentation)

---

## 📜 Code of Conduct

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Harassment, trolling, or discriminatory comments
- Publishing others' private information
- Other conduct which could reasonably be considered inappropriate

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm or bun package manager
- Git
- Code editor (VS Code recommended)

### Fork and Clone

1. **Fork the repository** on GitHub
2. **Clone your fork:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/zerotrustai-by-codewizz.git
   cd zerotrustai-by-codewizz
   ```

3. **Add upstream remote:**
   ```bash
   git remote add upstream https://github.com/arya123224/zerotrustai-by-codewizz.git
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Start development server:**
   ```bash
   npm run dev
   ```

---

## 🔄 Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `fix/*` - Bug fixes
- `docs/*` - Documentation updates

### Creating a Branch

```bash
# Update your fork
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name

# Or for bug fix
git checkout -b fix/bug-description
```

### Making Changes

1. Make your changes in the new branch
2. Test your changes locally
3. Ensure code follows style guidelines
4. Run type checking: `npm run lint`
5. Build to verify: `npm run build`

---

## 📐 Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types (avoid `any`)
- Use interfaces for object shapes
- Export types from `src/types/`

**Example:**
```typescript
// Good
interface AgentData {
  id: string;
  name: string;
  trustScore: number;
}

// Avoid
const data: any = { ... };
```

### React Components

- Use functional components with hooks
- Keep components focused and single-purpose
- Extract reusable logic into custom hooks
- Use proper prop types

**Example:**
```typescript
interface CardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
}

export const KpiCard: React.FC<CardProps> = ({ title, value, icon }) => {
  return (
    <div className="card">
      {icon}
      <h3>{title}</h3>
      <p>{value}</p>
    </div>
  );
};
```

### Styling

- Use Tailwind CSS utility classes
- Follow existing design patterns
- Keep styles consistent across components
- Use theme variables for colors

**Example:**
```tsx
<div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
    Title
  </h2>
</div>
```

### File Organization

```
src/
├── components/
│   ├── ComponentName.tsx       # Component file
│   └── views/                  # Page-level components
├── contexts/                   # React contexts
├── hooks/                      # Custom hooks
├── services/                   # API services
├── types/                      # TypeScript types
├── utils/                      # Utility functions
└── data/                       # Mock data & constants
```

### Naming Conventions

- **Components:** PascalCase (`AgentCard.tsx`)
- **Hooks:** camelCase with 'use' prefix (`useBrokerStream.ts`)
- **Utilities:** camelCase (`brokerEngine.ts`)
- **Types:** PascalCase (`BrokerEvent`, `PolicyRule`)
- **Constants:** UPPER_SNAKE_CASE (`MAX_RETRIES`)

---

## 💬 Commit Guidelines

### Commit Message Format

Use conventional commits format:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Build process or auxiliary tool changes
- `perf:` - Performance improvements

### Examples

```bash
# Feature
git commit -m "feat(dashboard): add real-time agent status indicator"

# Bug fix
git commit -m "fix(policy-engine): resolve rule priority sorting issue"

# Documentation
git commit -m "docs(readme): update deployment instructions"

# Refactoring
git commit -m "refactor(broker): extract policy matching logic"
```

### Commit Best Practices

- Keep commits atomic (one logical change per commit)
- Write clear, descriptive commit messages
- Reference issue numbers when applicable
- Use present tense ("add feature" not "added feature")

---

## 🔀 Pull Request Process

### Before Submitting

- [ ] Code builds without errors
- [ ] All tests pass
- [ ] TypeScript type checking passes
- [ ] Code follows style guidelines
- [ ] Documentation updated (if needed)
- [ ] Commits follow commit guidelines
- [ ] Branch is up to date with main

### Creating a Pull Request

1. **Push your branch:**
   ```bash
   git push origin feature/your-feature-name
   ```

2. **Create PR on GitHub:**
   - Go to your fork on GitHub
   - Click "Compare & pull request"
   - Fill out the PR template

3. **PR Title Format:**
   ```
   [Type] Brief description
   
   Examples:
   [Feature] Add agent behavior analytics dashboard
   [Fix] Resolve theme toggle persistence issue
   [Docs] Update API documentation
   ```

4. **PR Description Template:**
   ```markdown
   ## Description
   Brief description of changes
   
   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change
   - [ ] Documentation update
   
   ## Changes Made
   - Change 1
   - Change 2
   
   ## Testing
   - How to test
   - Test cases covered
   
   ## Screenshots (if applicable)
   Add screenshots here
   
   ## Checklist
   - [ ] Code builds successfully
   - [ ] Tests pass
   - [ ] Documentation updated
   - [ ] No console errors
   ```

### Review Process

1. Maintainers will review your PR
2. Address any requested changes
3. Once approved, PR will be merged
4. Your contribution will be credited

---

## 🧪 Testing Guidelines

### Running Tests

```bash
# Run all tests
npm test

# Run type checking
npm run lint

# Build test
npm run build
```

### Writing Tests

- Write tests for new features
- Update tests for modified features
- Test edge cases
- Use descriptive test names

**Example:**
```typescript
describe('brokerEngine', () => {
  it('should evaluate policy rules correctly', () => {
    const result = evaluatePolicy(mockPolicy, mockRequest);
    expect(result.decision).toBe('allow');
  });

  it('should deny requests with high risk score', () => {
    const result = evaluatePolicy(strictPolicy, riskyRequest);
    expect(result.decision).toBe('deny');
  });
});
```

---

## 📚 Documentation

### Code Comments

- Comment complex logic
- Explain "why" not "what"
- Use JSDoc for functions

**Example:**
```typescript
/**
 * Evaluates a request against security policies
 * @param request - The incoming MCP request
 * @param policies - Array of active security policies
 * @returns Decision with reasoning
 */
function evaluateRequest(
  request: BrokerRequest,
  policies: Policy[]
): Decision {
  // Implementation
}
```

### Documentation Updates

When adding features, update:
- README.md (if user-facing)
- Inline code comments
- Type definitions
- API documentation (if applicable)

---

## 🐛 Reporting Bugs

### Bug Report Template

```markdown
**Describe the bug**
Clear description of the bug

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What should happen

**Screenshots**
If applicable

**Environment:**
- OS: [e.g., Windows 10]
- Browser: [e.g., Chrome 120]
- Version: [e.g., 1.0.0]

**Additional context**
Any other information
```

---

## 💡 Suggesting Features

### Feature Request Template

```markdown
**Feature Description**
Clear description of the feature

**Problem It Solves**
What problem does this address?

**Proposed Solution**
How should it work?

**Alternatives Considered**
Other approaches you considered

**Additional Context**
Mockups, examples, etc.
```

---

## 🏆 Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Credited in release notes
- Given public acknowledgment

---

## 📞 Getting Help

- **GitHub Discussions:** Ask questions
- **GitHub Issues:** Report bugs
- **Email:** support@zerotrustai.dev

---

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to Zero Trust AI! 🎉**

Your contributions help make AI security better for everyone.
