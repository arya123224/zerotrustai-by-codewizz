# ⚡ Quick Start Guide - Zero Trust AI

Get up and running in 5 minutes!

---

## 🚀 Fresh Clone & Setup

```bash
# Clone the repository
git clone https://github.com/arya123224/zerotrustai-by-codewizz.git
cd zerotrustai-by-codewizz

# Install dependencies
npm install

# Start development server
npm run dev
```

**Open browser:** http://localhost:3000

---

## 🏗️ Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 🌐 Deploy to Vercel (Fastest)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

**Done!** Your app is live in ~2 minutes.

---

## 🐳 Deploy with Docker

```bash
# Start with Docker Compose
docker-compose up -d

# Or build and run manually
docker build -t zerotrustai .
docker run -d -p 3000:3000 zerotrustai
```

**Access:** http://localhost:3000

---

## 📦 Deploy to Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Build and deploy
npm run build
netlify deploy --prod --dir=dist
```

---

## ⚙️ Environment Variables (Optional)

Create `.env.local` file:

```env
GEMINI_API_KEY=your_api_key_here
```

Get API key from: https://ai.google.dev

---

## 📚 More Options

See **DEPLOYMENT.md** for:
- AWS S3 + CloudFront
- Azure Static Web Apps
- Firebase Hosting
- Cloudflare Pages
- GitHub Pages

---

## 🆘 Troubleshooting

**Build fails?**
```bash
rm -rf node_modules dist
npm install
npm run build
```

**Port 3000 in use?**
```bash
npm run dev -- --port 3001
```

**Type errors?**
```bash
npm run lint
```

---

## 📖 Full Documentation

- **README.md** - Complete features & architecture
- **DEPLOYMENT.md** - Detailed deployment guides
- **VERIFICATION_REPORT.md** - Build verification

---

## 🎯 Key Features

- 🔒 Real-time MCP request interception
- 📊 Trust score analytics
- ⚡ Policy engine
- 🎭 Attack simulator
- 📈 Telemetry dashboard
- 🔍 Audit trail
- 🌓 Dark/Light mode

---

**Made with ❤️ by CodeWizz**
