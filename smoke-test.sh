#!/usr/bin/env bash
# Smoke test for a running Course Enrollment API. Usage: ./smoke-test.sh [base-url]
# Logs in as each seed user and checks the main rows of the endpoint table.
BASE="${1:-http://localhost:8080}"
FAILS=0

login() {
  curl -s -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
    -d "{\"username\":\"$1\",\"password\":\"$1-dev-pw\"}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
}

# check "label" expected-status method path [token] [json-body]
check() {
  local label="$1" expected="$2" method="$3" path="$4" token="$5" body="$6" args=()
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$body" ] && args+=(-H "Content-Type: application/json" -d "$body")
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" -X "$method" "${args[@]}" "$BASE$path")
  if [ "$code" = "$expected" ]; then echo "PASS $label: $method $path -> $code"
  else echo "FAIL $label: $method $path -> $code (expected $expected)"; FAILS=$((FAILS+1)); fi
}

echo "== Smoke test against $BASE =="
ASHA=$(login asha); RAVI=$(login ravi); MEERA=$(login meera); KIRAN=$(login kiran); ADMIN=$(login admin)
for t in "$ASHA" "$RAVI" "$MEERA" "$KIRAN" "$ADMIN"; do
  [ -z "$t" ] && { echo "FAIL login: no token returned. Is the app running with seed data?"; exit 1; }
done
echo "PASS login: all five seed users received a token"
echo "token claims (asha): $(echo "$ASHA" | cut -d. -f2 | tr '_-' '/+' | base64 -d 2>/dev/null)"

echo "-- anonymous"
check anonymous 200 GET /api/courses
check anonymous 401 GET /api/courses/1
check anonymous 401 GET /api/me
check anonymous 401 POST /api/courses "" '{"title":"x"}'
check "bad token" 401 GET /api/me "not.a.token"

echo "-- student (asha)"
check asha 200 GET /api/courses/1 "$ASHA"
check asha 200 GET /api/me "$ASHA"
check asha 403 POST /api/courses "$ASHA" '{"title":"x"}'
check asha 403 PUT /api/courses/1 "$ASHA" '{"title":"x"}'
check asha 200 GET /api/me/enrollments "$ASHA"
check asha 403 GET /api/courses/1/enrollments "$ASHA"
check asha 403 GET /api/admin/users "$ASHA"
echo "-- student (ravi): enroll, enroll again, drop"
check ravi 201 POST /api/courses/2/enrollments "$RAVI"
check ravi 409 POST /api/courses/2/enrollments "$RAVI"
check ravi 204 DELETE /api/courses/2/enrollments/me "$RAVI"

echo "-- instructor ownership (meera owns 1 and 2, kiran owns 3)"
check meera 201 POST /api/courses "$MEERA" '{"title":"Smoke Course"}'
check meera 200 PUT /api/courses/1 "$MEERA" '{"title":"Java Fundamentals"}'
check meera 403 PUT /api/courses/3 "$MEERA" '{"title":"stolen"}'
check meera 200 GET /api/courses/1/enrollments "$MEERA"
check meera 403 GET /api/courses/3/enrollments "$MEERA"
check meera 403 DELETE /api/courses/1 "$MEERA"
check meera 403 POST /api/courses/1/enrollments "$MEERA"
check kiran 200 PUT /api/courses/3 "$KIRAN" '{"title":"SQL for Developers"}'
check kiran 403 PUT /api/courses/1 "$KIRAN" '{"title":"stolen"}'

echo "-- admin"
check admin 200 GET /api/admin/users "$ADMIN"
check admin 200 PUT /api/courses/1 "$ADMIN" '{"title":"Java Fundamentals"}'
check admin 200 GET /api/courses/3/enrollments "$ADMIN"
check admin 403 POST /api/courses/1/enrollments "$ADMIN"
check admin 403 GET /api/me/enrollments "$ADMIN"

echo "== Done: $FAILS failure(s) =="
[ "$FAILS" -eq 0 ]
