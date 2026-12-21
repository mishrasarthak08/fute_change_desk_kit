#!/usr/bin/env bash
# Live demo: access is enforced by the API, not just by hidden buttons.
#
# Usage: scripts/api-denial-demo.sh <base-url> <alpha-project-id> <alpha-change-id>
#   e.g. scripts/api-denial-demo.sh https://project-change-desk.onrender.com cmabc... cmxyz...
# The demo password is read from SEED_PASSWORD, or asked for.
#
# Expected: Beta Reviewer -> 404 on the Alpha project and on deciding an Alpha change;
#           Alpha Marketing -> 403 when trying to approve.
set -euo pipefail

BASE_URL="${1:?base url}"
PROJECT_ID="${2:?alpha project id}"
CHANGE_ID="${3:?alpha change id}"
if [ -z "${SEED_PASSWORD:-}" ]; then
  read -r -s -p "Demo password: " SEED_PASSWORD
  echo
fi

JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

login() {
  rm -f "$JAR"
  # The password is sent in the request body via stdin, never on the command line.
  printf '{"email":"%s","password":"%s"}' "$1" "$SEED_PASSWORD" |
    curl -s -o /dev/null -w "%{http_code}" -c "$JAR" -H "Content-Type: application/json" \
      -H "Origin: $BASE_URL" -d @- "$BASE_URL/api/auth/login"
}

echo "Log in as beta.reviewer@beta.test: HTTP $(login beta.reviewer@beta.test)"
echo "GET  /api/projects/<alpha project>          as Beta Reviewer: HTTP $(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" "$BASE_URL/api/projects/$PROJECT_ID")  (expected 404)"
echo "POST /api/changes/<alpha change>/decision   as Beta Reviewer: HTTP $(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" -H 'Content-Type: application/json' -d '{"decision":"APPROVED","comment":"x"}' "$BASE_URL/api/changes/$CHANGE_ID/decision")  (expected 404)"

echo "Log in as alpha.marketing@alpha.test: HTTP $(login alpha.marketing@alpha.test)"
echo "POST /api/changes/<alpha change>/decision   as Alpha Marketing: HTTP $(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" -H 'Content-Type: application/json' -d '{"decision":"APPROVED","comment":"x"}' "$BASE_URL/api/changes/$CHANGE_ID/decision")  (expected 403)"
