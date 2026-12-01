#!/usr/bin/env bash
# Deploy the SufgaVote API to Google Cloud Run (builds in Cloud Build, no local Docker needed).
#
#   ./deploy-cloudrun.sh                 # normal deploy, scales to zero when idle
#   MIN_INSTANCES=1 ./deploy-cloudrun.sh # contest week: keep one instance warm (no cold starts)
#
# Prereqs: gcloud installed, `gcloud auth login`, `gcloud config set project <id>`,
# and cloudrun.env.yaml filled in (copy cloudrun.env.example.yaml).
set -euo pipefail
cd "$(dirname "$0")"

SERVICE="${SERVICE:-sufgavote-api}"
REGION="${REGION:-me-west1}"          # Tel Aviv. Pick the region closest to your MongoDB Atlas cluster.
MIN_INSTANCES="${MIN_INSTANCES:-0}"
ENV_FILE="${ENV_FILE:-cloudrun.env.yaml}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE. Copy cloudrun.env.example.yaml to $ENV_FILE and fill it in." >&2
  exit 1
fi

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

gcloud run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --allow-unauthenticated \
  --env-vars-file "$ENV_FILE" \
  --memory 512Mi \
  --cpu 1 \
  --min-instances "$MIN_INSTANCES" \
  --max-instances 3 \
  --concurrency 80 \
  --timeout 60

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')"
echo
echo "Deployed: $URL"
echo "Health:   $(curl -s "$URL/api/health" || echo 'no response')"
echo "Set Netlify VITE_API_URL to: $URL/api"
