# WellTwin AI

WellTwin AI is a prototype and command center dashboard for simulating and monitoring a reduced-order digital twin for well operations. This application is built as a fully functional demonstrator that runs entirely in the browser without requiring a backend server.

## 🚀 Features

- **Digital Twin Simulation Engine:** A deterministic, reduced-order model (living in `src/lib/demo/twin.ts`) that drives all application data and metrics.
- **Operator Dashboard & Workflow:** Authenticated screens and operator states are fully interactive and persist across sessions via `localStorage`.
- **Consistent Mock Data:** All demo data, including alerts, metrics, and recommendations, is deterministically generated from seeded helpers. This ensures that every screen shows identical, reliable numbers on every machine and reload.
- **Modern, Reactive UI:** Built with TanStack Start, React 19, and Tailwind CSS, utilizing Recharts for data visualization.
- **Strict Design System:** Uses a custom, token-based color palette derived from OKLCH tokens.

## 🛠 Tech Stack

- **Framework:** [TanStack Start](https://tanstack.com/start/latest)
- **UI Library:** [React](https://react.dev/) 19
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Components:** [Radix UI](https://www.radix-ui.com/) Primitives
- **Charts:** [Recharts](https://recharts.org/)
- **Bundler:** Vite

## ⚙️ Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- `npm` or `bun`

### Installation

1. **Clone the repository**
   ```sh
   git clone <this-repository-url>
   cd WellTwin
   ```

2. **Install dependencies**
   ```sh
   npm install
   # or
   bun install
   ```

3. **Run the development server**
   ```sh
   npm run dev
   # or
   bun run dev
   ```

4. **Open the app**
   Navigate to `http://localhost:5173` in your browser.

## 🏗 Architecture & Guidelines

As a frontend prototype, this project follows strict architectural rules:

- **No Backend:** There is no external API or database. All mock authentication and operator workflow state are stored locally in the browser.
- **Centralized Twin Logic:** Do not compute derived metrics in UI components. Screens must call `simulate()`, `defaultInputs()`, or `optimisedInputs()` to retrieve data.
- **Deterministic Data:** Data generation from `src/lib/demo/` is seeded. Never fetch or hardcode ad-hoc values in the React components. Narrative text in `src/lib/demo/ops.ts` precisely matches what `simulate()` outputs.
- **Routing:** Authenticated routes are located under `src/routes/_app.*.tsx` and wrapped in an `AppShell`.
- **Styling:** Colors strictly follow the OKLCH tokens defined in `src/styles.css`. Hardcoding raw color utility classes in components is avoided by design.

## 🚀 Deployment (Free Hosting)

Since this prototype does not require a backend server and stores state locally, it can be easily deployed for free on static and edge hosting platforms.

The best free options for hosting this app are:
1. **[Vercel](https://vercel.com/)** (Recommended - excellent Vite/React support)
2. **[Netlify](https://www.netlify.com/)**
3. **[Cloudflare Pages](https://pages.cloudflare.com/)**

**To deploy on Vercel (Easiest Method):**
1. Push your code to a GitHub repository.
2. Go to [Vercel](https://vercel.com/) and sign in with GitHub.
3. Click **Add New Project** and import your repository.
4. Vercel will automatically detect the framework settings.
5. Click **Deploy**. Your app will be live on a free `.vercel.app` domain in minutes!

**To deploy on Cloudflare Pages (Great for Bun):**
1. Push your code to a GitHub repository.
2. Go to the [Cloudflare Dashboard](https://dash.cloudflare.com/) > **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Select your repository.
4. In the build settings:
   - **Framework preset:** `None` (or `Vite`)
   - **Build command:** `bun run build`
   - **Build output directory:** `dist`
5. **Crucial Step for Bun:** Expand **Environment variables (advanced)** and add a variable:
   - **Variable name:** `BUN_VERSION`
   - **Value:** `1.1.0` (or `latest`)
6. Click **Save and Deploy**. Your app will be served from Cloudflare's ultra-fast edge network!
