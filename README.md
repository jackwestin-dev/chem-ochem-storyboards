# Storyboard Generator

Generate **2D animation storyboards** from a **script** and/or **textbook**. The app uses your inputs as the single source of truth and outputs a storyboard with:

- **Animation notes** (double asterisks) — instructions for the animator  
- **Voiceover** (plain text) — narration, preserving the style of your script  
- **Text layovers** (brackets) — on-screen labels and titles  

Pedagogy is built in: scaffolding, clear progression, and simplified directions for the animator.

## Run locally

1. **Install and run**
   ```bash
   npm install
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

2. **Add your OpenAI API key**
   - Copy `.env.example` to `.env.local`
   - Set `OPENAI_API_KEY` to your [OpenAI API key](https://platform.openai.com/api-keys)

## Deploy on Vercel (with GitHub)

1. **Push this project to GitHub**  
   Create a repo and push your code (including `TLC_script.md`, `TLC_textbook.md`, `TLC_storyboard.md` if you use them as reference; the app does not read these files at runtime).

2. **Import the project in Vercel**
   - Go to [vercel.com](https://vercel.com) and sign in (GitHub is fine).
   - **Add New Project** → **Import Git Repository** → select your repo.
   - Leave **Framework Preset** as Next.js and **Root Directory** as `.` (or the folder that contains `package.json`).
   - Click **Deploy**.

3. **Set the API key in Vercel**
   - In the project: **Settings** → **Environment Variables**.
   - Add:
     - **Name:** `OPENAI_API_KEY`  
     - **Value:** your OpenAI API key  
   - Enable for **Production** (and Preview if you want).
   - **Redeploy** the project (Deployments → ⋮ → Redeploy) so the new env is applied.

After that, the app will be live at `https://your-project.vercel.app`. Use the script and/or textbook text areas as input; the generated storyboard will follow the format above.

## Sample inputs and output

- `TLC_script.md` — example script (slide narration).  
- `TLC_textbook.md` — example textbook/reference.  
- `TLC_storyboard.md` — example of the expected storyboard format (animation notes, voiceover, text layovers).

Use these as references for the tone and structure you want; paste equivalent content into the app to generate new storyboards.
