# 🍩 SufgaVote

Registration, voting and a live results show for our annual sufganiot contest.
Mobile first, Hebrew (RTL) by default with an English toggle.

**2026 contest: Sunday 13.12.2026**

## How the contest runs

The admin moves the contest through five phases (Admin → phase bar):

| Phase | What couples see |
|---|---|
| 📝 Registration | Landing page with countdown and a sign-up form. Each couple stays signed in and gets a private entry link to save or share with their partner. A personal QR and the original six-character backup code are available on their entry page. They can edit their entry and add a photo. |
| 🍳 Pre-contest | Registration closed. Registered couples can still edit and upload a photo. |
| 🗳️ Voting | Blind ballot (entry numbers, no couple names). Couples rank every other sufgania in Taste, Creativity and Presentation, then submit once. They can change their vote until it closes. |
| 🔒 Closed | "Counting votes". Admin can run the reveal on the TV. |
| 🏆 Results | Podium, category winners, full ranking and anonymous comments for everyone. |

Contest-night tools (Admin → Overview):
- **Table cards** (`/admin/cards`): printable A4 cards with each sufgania's number and a QR code to the site.
- **Presenter mode** (`/show`): for the TV. Shows a QR code and live "X/Y voted" during voting, then a step-by-step results reveal (Space / click to advance).
- **Shuffle numbers**: re-assigns entry numbers randomly so they don't reveal registration order.

### Lost entry links

On the sign-in screen, a couple can open WhatsApp with a recovery request and add both registered names. To send requests directly to the organizer, set **Admin → Settings → Event details → Organizer’s WhatsApp number**. With the number blank, guests choose the organizer’s private chat. The organizer can find the couple under **Admin → Couples**, copy their sign-in link, and reply privately.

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

- **Frontend** – Netlify (`netlify.toml`). Set `VITE_API_URL` (the old `REACT_APP_API_URL` also works) to the API URL + `/api`.
- **API** – Google Cloud Run (`backend/Dockerfile`, `backend/deploy-cloudrun.sh`). Required env vars: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD` (the server refuses to start in production without them), `FRONTEND_URL` (comma-separated list of allowed origins), `CONTEST_SEASON`.
- **Photos** are stored in MongoDB, so they survive restarts and redeploys.
- **Seasons**: data from earlier seasons is kept but hidden. On first start with `CONTEST_SEASON=2026`, old data is tagged `2025` automatically and the contest starts in the Registration phase.

### Cloud Run

One-time setup ([install gcloud](https://cloud.google.com/sdk/docs/install), a Google Cloud project with billing enabled):

```bash
gcloud auth login
gcloud config set project <your-project-id>
cd backend && cp cloudrun.env.example.yaml cloudrun.env.yaml   # fill in, never commit
```

Deploy (builds in Cloud Build, no local Docker needed):

```bash
cd backend && ./deploy-cloudrun.sh
```

The script prints the service URL; put `<url>/api` in Netlify's `VITE_API_URL` and redeploy the frontend.

- Scales to zero when idle; a cold start takes a couple of seconds (Render free took ~50s). Normal usage fits in Cloud Run's free tier.
- For contest week, keep one instance warm: `MIN_INSTANCES=1 ./deploy-cloudrun.sh` (a few dollars for the week). Set it back with a plain `./deploy-cloudrun.sh` afterwards.
- Region defaults to `me-west1` (Tel Aviv). Override with `REGION=...`; ideally the same region as the MongoDB Atlas cluster.

### Render (plan B)

`render.yaml` is still in the repo. Render's free tier sleeps after 15 minutes idle (first request takes ~50s), so it needs a paid plan or a keep-warm ping.
