# WDFW Safety Document Generator

AI-powered generator for Job Hazard Analyses and Safety Committee Minutes.
Built for Washington Department of Fish and Wildlife.

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Add your API key
Copy the example env file and fill in your Anthropic API key:
```bash
cp .env.example .env
```
Then open `.env` and replace `your_anthropic_api_key_here` with your actual key from https://console.anthropic.com

### 3. Run locally
```bash
npm run dev
```
Open http://localhost:5173

---

## Deploy to Cloudflare Pages

### Option A: Connect GitHub (recommended)

1. Push this project to a GitHub repository
2. Go to https://dash.cloudflare.com and open **Pages**
3. Click **Create a project** > **Connect to Git**
4. Select your repository
5. Set build settings:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
6. Under **Environment variables**, add:
   - `VITE_ANTHROPIC_API_KEY` = your Anthropic API key
7. Click **Save and Deploy**

### Option B: Deploy via Wrangler CLI

```bash
# Install Wrangler
npm install -g wrangler

# Build the project
npm run build

# Deploy
wrangler pages deploy dist --project-name wdfw-safety
```
Then set the env variable in the Cloudflare dashboard under your Pages project > Settings > Environment variables.

---

## Important: API Key Security

The API key is embedded in the built JavaScript bundle, which means it is visible in the browser.
This is acceptable if:
- The app is on a private/internal URL not shared publicly
- You set up Cloudflare Access to restrict who can reach the page

To lock it down with Cloudflare Access:
1. Go to **Zero Trust** in your Cloudflare dashboard
2. Under **Access > Applications**, add your Pages URL
3. Set a policy (e.g. allow only your email, or your organization's email domain)

---

## File Structure

```
wdfw-safety/
  src/
    main.jsx        # React entry point
    App.jsx         # Full application
  public/
    favicon.svg
  index.html
  vite.config.js
  package.json
  .env.example      # Copy to .env and add your key
  .gitignore
```

---

## Notes

- Personnel names are saved in browser localStorage and persist between sessions
- Voice input requires Chrome or Edge (uses Web Speech API)
- PDF generation opens a print dialog - use "Save as PDF" in the print dialog
- The `dist/` folder after `npm run build` is what Cloudflare deploys
