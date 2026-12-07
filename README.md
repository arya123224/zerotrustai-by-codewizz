# 🛡️ Zero Trust AI - MCP Security Dashboard

<div align="center">

![Zero Trust AI Banner](https://ai.google.dev/static/site-assets/images/share-ais-513315318.png)

**Enterprise-grade Zero Trust Security Dashboard for AI Model Context Protocol (MCP)**

[![React](https://img.shields.io/badge/React-19.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF.svg)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## 📋 Overview

**Zero Trust AI** is a comprehensive security monitoring and policy enforcement dashboard designed specifically for AI Model Context Protocol (MCP) systems. It implements zero-trust principles to intercept, evaluate, and control AI agent interactions in real-time.

### 🎯 Key Features

- **🔒 Real-Time Interception Engine** - Live monitoring of all MCP requests with instant policy evaluation
- **📊 Trust Score Analytics** - Dynamic agent reputation scoring with behavioral analysis
- **⚡ Policy Engine** - Flexible rule-based authorization with risk assessment
- **🎭 Attack Simulation** - Built-in security testing framework for threat scenarios
- **📈 Telemetry Dashboard** - Comprehensive metrics and visualization
- **🔍 Audit Trail** - Immutable blockchain-style ledger for compliance
- **🌓 Dark/Light Mode** - Modern UI with theme switching
- **📱 Responsive Design** - Full mobile and desktop support

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│          Zero Trust AI Dashboard                │
├─────────────────────────────────────────────────┤
│  🎯 Interception Layer → Broker Engine          │
│  📊 Evaluation Engine → Policy Matching         │
│  🔐 Decision Engine → Allow/Deny/Sandbox        │
│  📝 Audit Engine → Immutable Logging            │
│  📈 Analytics Engine → Trust Scoring            │
└─────────────────────────────────────────────────┘
```

### Core Components

- **Broker Engine** (`src/utils/brokerEngine.ts`) - Core interception and policy evaluation logic
- **Sentinel Seed Data** (`src/data/sentinelSeedData.ts`) - Pre-configured policies and test scenarios
- **Real-Time Stream Hook** (`src/hooks/useBrokerStream.ts`) - WebSocket-style live event streaming
- **Multi-View Architecture** - Dashboard, Live Stream, Policy Engine, Attack Simulator, Audit Trail

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.x or higher
- **npm** or **bun** package manager
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/arya123224/zerotrustai-by-codewizz.git
   cd zerotrustai-by-codewizz
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   bun install
   ```

3. **Configure environment** (Optional - for Gemini AI integration)
   ```bash
   cp .env.example .env.local
   # Edit .env.local and add your GEMINI_API_KEY
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:3000
   ```

---

## 📦 Build & Deploy

### Production Build

```bash
npm run build
```

Output: `dist/` directory containing optimized static files

### Preview Production Build

```bash
npm run preview
```

### Deploy Options

#### Vercel (Recommended)
```bash
npm install -g vercel
vercel --prod
```

#### Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

#### Static Hosting (GitHub Pages, AWS S3, etc.)
Simply upload the `dist/` folder contents to your hosting provider.

#### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

---

## 🎮 Usage Guide

### Dashboard Views

1. **🏠 Main Dashboard**
   - Real-time KPIs (Interceptions, Block Rate, Trust Score)
   - Live activity feed
   - Decision mix analytics
   - Agent trust scores heatmap

2. **📡 Live Stream**
   - Real-time request monitoring
   - Filterable event stream
   - Expandable request details
   - Decision badges (Allow/Deny/Sandbox)

3. **⚙️ Policy Engine**
   - Policy CRUD operations
   - Rule condition builder
   - Priority management
   - Risk level configuration

4. **🎯 Attack Simulator**
   - Pre-built attack scenarios
   - Custom threat injection
   - Impact analysis
   - Defense validation

5. **📜 Audit Trail**
   - Immutable event ledger
   - Blockchain-style verification
   - Export capabilities
   - Compliance reporting

### Key Interactions

- **🔍 Inspect Requests** - Click any event in Live Stream to see full details
- **📊 View Audit Trail** - Click "View Ledger" on dashboard for complete audit history
- **🎭 Run Simulations** - Use Attack Simulator to test security policies
- **⚡ Quick Actions** - Use floating dock for instant navigation

---

## 🧪 Testing

### Run Type Checking
```bash
npm run lint
```

### Unit Tests
```bash
npm test
```

### Key Test Files
- `src/utils/brokerEngine.test.ts` - Core broker logic tests

---

## 📂 Project Structure

```
zerotrustai-by-codewizz/
├── src/
│   ├── components/          # React components
│   │   ├── views/          # Main view components
│   │   ├── AgentTrustScoresCard.tsx
│   │   ├── CenterOrbitalCockpit.tsx
│   │   ├── InspectionDrawer.tsx
│   │   └── ...
│   ├── contexts/           # React contexts (Theme)
│   ├── data/              # Seed data and fixtures
│   ├── hooks/             # Custom React hooks
│   ├── services/          # API services
│   ├── types/             # TypeScript definitions
│   ├── utils/             # Utility functions & core logic
│   ├── App.tsx            # Root component
│   └── main.tsx           # Entry point
├── public/                # Static assets
├── dist/                  # Production build output
├── package.json           # Dependencies & scripts
├── tsconfig.json          # TypeScript configuration
├── vite.config.ts         # Vite build configuration
└── README.md              # This file
```

---

## 🔧 Configuration

### Environment Variables

Create `.env.local` file:

```env
# Optional: Gemini AI API Key for enhanced features
GEMINI_API_KEY=your_api_key_here

# Optional: Custom port (default: 3000)
PORT=3000
```

### Vite Configuration

Modify `vite.config.ts` for custom build settings:

- **Base URL**: Change `base` for subdirectory deployment
- **Port**: Modify `server.port` in config
- **Proxy**: Add backend proxy rules if needed

---

## 🛠️ Technology Stack

| Category | Technologies |
|----------|-------------|
| **Frontend** | React 19, TypeScript 7 |
| **Build Tool** | Vite 8.3 |
| **Styling** | Tailwind CSS 4.3, Motion (Framer Motion) |
| **Charts** | Recharts 3.11 |
| **Icons** | Lucide React |
| **AI Integration** | Google Gemini AI SDK |
| **State Management** | React Context API |

---

## 📊 Key Metrics & Analytics

The dashboard tracks:

- **Interception Rate** - Total MCP requests processed
- **Block Rate** - Percentage of denied requests
- **Average Trust Score** - Mean agent reputation across fleet
- **Decision Distribution** - Allow/Deny/Sandbox breakdown
- **Agent Threat Levels** - Per-agent risk assessment
- **Policy Effectiveness** - Rule hit rates and patterns

---

## 🔐 Security Features

### Zero Trust Principles

1. **Never Trust, Always Verify** - Every request is validated
2. **Least Privilege Access** - Minimum necessary permissions
3. **Continuous Monitoring** - Real-time threat detection
4. **Defense in Depth** - Multiple security layers

### Policy Types

- **Role-Based** - Agent identity validation
- **Context-Based** - Request parameter inspection
- **Behavioral** - Anomaly detection patterns
- **Time-Based** - Temporal access controls

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Built with [Google AI Studio](https://ai.studio)
- Powered by [Gemini AI](https://ai.google.dev)
- UI components inspired by modern security operations centers

---

## 📞 Support & Contact

- **Issues**: [GitHub Issues](https://github.com/arya123224/zerotrustai-by-codewizz/issues)
- **Discussions**: [GitHub Discussions](https://github.com/arya123224/zerotrustai-by-codewizz/discussions)
- **Email**: support@zerotrustai.dev

---

<div align="center">

**Made with ❤️ by CodeWizz**

⭐ Star this repo if you find it useful!

</div>
