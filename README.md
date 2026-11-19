<<<<<<< HEAD
# Course Enrollment API

Companion project for Volume XXXI, *Spring Security Explained for Developers*. One small Spring Boot API, secured step by step through the guide.

Checked against Spring Boot 4.1.2 and Spring Security 7.1.2, Java 21, November 2026.

## Prerequisites

- JDK 21 (`java -version`). Nothing else: the Maven wrapper downloads Maven, and H2 runs inside the app.
- `curl` for the examples (Windows 10+ includes `curl.exe`).
- Chapter 11 only: `jwebserver`, which ships with JDK 18+.

## Run it

```
./mvnw spring-boot:run            # macOS, Linux, Git Bash
mvnw.cmd spring-boot:run          # Windows
```

The API listens on http://localhost:8080. The H2 database is the file `data/enroll.mv.db`, created on first start and seeded with the users and courses below. Delete the `data/` folder to reset.

Log in and call the API:

```
curl -X POST localhost:8080/api/auth/login -H "Content-Type: application/json" \
     -d '{"username":"asha","password":"asha-dev-pw"}'

curl localhost:8080/api/me -H "Authorization: Bearer <token>"
```

On Windows `cmd`, escape the JSON quotes: `-d "{\"username\":\"asha\",\"password\":\"asha-dev-pw\"}"`.

## Seed users (development only)

These passwords exist only to make the guide runnable. They are stored as `{bcrypt}` hashes. Never reuse them anywhere real.

| Username | Password | Role | Owns |
|---|---|---|---|
| asha | `asha-dev-pw` | STUDENT | enrolled in course 1 |
| ravi | `ravi-dev-pw` | STUDENT | |
| meera | `meera-dev-pw` | INSTRUCTOR | courses 1 and 2 |
| kiran | `kiran-dev-pw` | INSTRUCTOR | course 3 |
| admin | `admin-dev-pw` | ADMIN | |

Courses: 1 Java Fundamentals (meera), 2 Spring Boot in Practice (meera), 3 SQL for Developers (kiran).

## Endpoints and who may call them

"own" means the instructor who owns that course. 401 means no valid token, 403 means a valid token without permission.

| Method and path | Anonymous | STUDENT | INSTRUCTOR | ADMIN | Chapter |
|---|---|---|---|---|---|
| POST /api/auth/register (creates a STUDENT) | yes | yes | yes | yes | 6 |
| POST /api/auth/login (returns a JWT) | yes | yes | yes | yes | 7 |
| GET /api/courses | yes | yes | yes | yes | 4 |
| GET /api/courses/{id} | 401 | yes | yes | yes | 4 |
| GET /api/me | 401 | yes | yes | yes | 8 |
| POST /api/courses | 401 | 403 | yes | yes | 9 |
| PUT /api/courses/{id} | 401 | 403 | own only (403 otherwise) | yes | 10 |
| DELETE /api/courses/{id} | 401 | 403 | 403 | yes | 10 |
| POST /api/courses/{id}/enrollments | 401 | yes | 403 | 403 | 9 |
| DELETE /api/courses/{id}/enrollments/me | 401 | yes | 403 | 403 | 10 |
| GET /api/me/enrollments | 401 | yes | 403 | 403 | 9 |
| GET /api/courses/{id}/enrollments (roster) | 401 | 403 | own only (403 otherwise) | yes | 10 |
| GET /api/admin/users | 401 | 403 | 403 | yes | 9 |
| PUT /api/admin/users/{id}/role | 401 | 403 | 403 | yes | 9 |
| GET /oauth2/authorization/github (profile `oauth` only) | yes | yes | yes | yes | 12 |

## What each chapter adds

Everything lives in one app. Steps are switches and files, not copies.

| Chapter | Where to look |
|---|---|
| 1 | Domain code: `course/`, `enrollment/`, `admin/` controllers, `SeedData` |
| 2 | Run with `--spring.profiles.active=defaults`: Boot's own security (`application-defaults.yml`). Every other security class is `@Profile("!defaults")` |
| 3 | No code. Add `--logging.level.org.springframework.security=DEBUG` and read the filter chain |
| 4 | `SecurityConfig.apiChain`: `authorizeHttpRequests` rules |
| 5 | `SecurityConfig.passwordEncoder` (delegating encoder, `{bcrypt}` prefix) |
| 6 | `user/` (`AppUser`, `Role`, `UserRepository`, `AppUserDetailsService`), `AuthController.register` |
| 7 | `JwtConfig` (key and encoder), `TokenService`, `AuthController.login` |
| 8 | `oauth2ResourceServer` in `SecurityConfig`, `JwtConfig` (decoder, role converter), `MeController`, stateless sessions |
| 9 | Role rules in the URL table of `SecurityConfig` |
| 10 | `@EnableMethodSecurity`, `@PreAuthorize` in the controllers, `CourseSecurity` owner check |
| 11 | `SecurityConfig.corsConfigurationSource`, the CSRF decision, `frontend/index.html` |
| 12 | `OAuthLoginConfig` (profile `oauth`, second chain), `application-oauth.yml` |
| 13 | `src/test/java`: `SecurityRulesTest`, `TokenFlowTest`, `ProfilesTest` |
| 14 | `web/`: `JsonEntryPoint`, `JsonAccessDeniedHandler`, `GlobalExceptionHandler` |
| 15 | `application-prod.yml` (secrets only from the environment) |

## Chapter 11: the browser frontend

```
jwebserver -d frontend -p 5173
```

Open http://localhost:5173. The page lives on a different origin from the API (port 5173 vs 8080); the `CorsConfigurationSource` bean allows exactly `http://localhost:5173`. Comment out `.cors(...)` in `SecurityConfig` to see the browser block the call.

## Chapter 12: OAuth2 login (needs your own credentials)

Create a GitHub OAuth app with callback `http://localhost:8080/login/oauth2/code/github`, then:

```
export GITHUB_CLIENT_ID=...  GITHUB_CLIENT_SECRET=...
./mvnw spring-boot:run -Dspring-boot.run.profiles=oauth
```

Open http://localhost:8080/oauth2/authorization/github. The smoke test does not cover this profile. `ProfilesTest` checks the wiring with dummy credentials (the redirect to GitHub and the coexistence of the two chains) without calling GitHub.

## Configuration and secrets

| Setting | Environment variable | Default |
|---|---|---|
| JWT signing secret (32+ characters) | `APP_JWT_SECRET` | **dev-only value in `application.yml`; never deploy with it** |
| H2 password | `APP_DB_PASSWORD` | empty |
| GitHub OAuth (profile `oauth`) | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | none |

Token lifetime is `app.jwt.ttl` (15 minutes).

## Tests and smoke script

```
./mvnw test                      # 90 tests, in-memory H2 (profile "test")
./mvnw -DskipTests package       # build the jar
```

Start the app, then in another terminal:

```
./smoke-test.sh                  # macOS, Linux, Git Bash
powershell -File smoke-test.ps1  # Windows
```

Both log in as each seed user and check the main rows of the endpoint table. They create one extra course ("Smoke Course") per run.

## Known limits

- Teaching project, not production. H2 file database, demo passwords, dev-only JWT secret.
- No refresh tokens or logout. A token stays valid until it expires (15 minutes), so a role change by an admin applies at the next login.
- HMAC (HS256) with one shared secret: fine when one app both issues and verifies. Use an RSA/EC key pair when other services verify tokens.
- Profile `defaults`: Boot only generates the login password when a `spring.security.user.*` property exists, because the OAuth2 starters are on the classpath. `application-defaults.yml` sets `spring.security.user.name` for that reason. Also, on a real server a POST without a CSRF token is logged as 403 but the client sees 401, because the error page dispatch (`/error`) is itself protected there. MockMvc shows 403.
- Users have exactly one role. Provider users in profile `oauth` get STUDENT in their session only; they are not stored in the database and cannot call the JWT API.
- No rate limiting on login, no password policy beyond length 8 to 72, no email verification.

## React frontend

The professional React + TypeScript UI is in frontend-react/; the original single-page CORS demo remains in frontend/. Backend source and API behavior were not changed for this UI.

Run the backend using the VS Code launch profile Run EnrollApplication on 8083, then in a second terminal run:

~~~powershell
cd frontend-react
Copy-Item .env.example .env.local
npm ci
npm run dev
~~~

Open http://localhost:5173. The React app sends API requests to http://localhost:8083 by default. VITE_API_BASE_URL in frontend-react/.env.local can override it. See frontend-react/README.md and frontend-react/docs/API_INTEGRATION.md for setup and the actual endpoint contract.

The default Spring Boot port remains 8080 when started without the VS Code launch profile; the local profile uses 8083 because 8080 is occupied on this machine.
=======
# CoursewayOnlineCourse
>>>>>>> 4975c5c3c19ecdb9001d29e7ad54d591816267d0
