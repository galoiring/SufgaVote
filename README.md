# 🍩 SufgaVote

Registration, voting and a live results show for our annual sufganiot contest.
Mobile first, Hebrew (RTL) by default with an English toggle.

**2026 contest: Sunday 13.12.2026**

## How the contest runs

The admin moves the contest through five phases (Admin → phase bar):

| Phase | What couples see |
|---|---|
| 📝 Registration | Landing page with countdown and a sign-up form. Each couple gets a personal 6-character code. They can edit their entry and add a photo. |
| 🍳 Pre-contest | Registration closed. Registered couples can still edit and upload a photo. |
| 🗳️ Voting | Blind ballot (entry numbers, no couple names). Couples rank every other sufgania in Taste, Creativity and Presentation, then submit once. They can change their vote until it closes. |
| 🔒 Closed | "Counting votes". Admin can run the reveal on the TV. |
| 🏆 Results | Podium, category winners, full ranking and anonymous comments for everyone. |

Contest-night tools (Admin → Overview):
- **Table cards** (`/admin/cards`): printable A4 cards with each sufgania's number and a QR code to the site.
- **Presenter mode** (`/show`): for the TV. Shows a QR code and live "X/Y voted" during voting, then a step-by-step results reveal (Space / click to advance).
- **Shuffle numbers**: re-assigns entry numbers randomly so they don't reveal registration order.

### Scoring
For every ballot, 1st place = 10 points and last place = 0, linear in between, so every ballot carries the same weight.
Each category score is the **average** over the votes an entry received, so couples who don't vote gain nothing.
Total = sum of the three categories (max 30). Ties are broken by number of 1st-place votes, then by taste.

## Development

Requirements: Node 20+.

```bash
# API with an in-memory MongoDB (no install needed, data resets on restart)
cd backend && npm install && npm run dev:memory

# Web app (http://localhost:5173)
cd frontend && npm install && npm run dev
```

Useful scripts (run against a running API):

```bash
cd backend
node test/smoke.mjs        # end-to-end API test (expects a fresh, empty database on :3101)
node test/seed-demo.mjs    # adds 5 demo couples with photos
node test/vote-demo.mjs    # makes demo couples vote randomly
```

## Deployment

- **Frontend** – Netlify (`netlify.toml`). Set `VITE_API_URL` (the old `REACT_APP_API_URL` also works) to `https://<render-app>.onrender.com/api`.
- **API** – Render (`render.yaml`). Required env vars: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD` (the server refuses to start in production without them), `FRONTEND_URL` (comma-separated list of allowed origins), `CONTEST_SEASON`.
- **Photos** are stored in MongoDB, so they survive restarts and redeploys.
- **Seasons**: data from earlier seasons is kept but hidden. On first start with `CONTEST_SEASON=2026`, old data is tagged `2025` automatically and the contest starts in the Registration phase.
- Render's free tier sleeps after 15 minutes idle (first request takes ~50s). Upgrade for contest week or keep it warm.
