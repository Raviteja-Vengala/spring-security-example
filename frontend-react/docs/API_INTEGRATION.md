# Backend API integration reference

Source of truth: src/main/java/com/example/enroll, DTO/entity declarations, and config/SecurityConfig.java. The frontend uses http://localhost:8083 by default (VITE_API_BASE_URL can override it).

## Authentication contract

| Method and endpoint | Access | Request | Actual response |
|---|---|---|---|
| POST /api/auth/register | Anonymous | { "username": "newuser", "password": "password8" } | HTTP 201 { id, username, role }; role is always STUDENT |
| POST /api/auth/login | Anonymous | { "username": "asha", "password": "asha-dev-pw" } | { token, tokenType: "Bearer", expiresIn } where expiry is seconds |
| GET /api/me | Valid JWT | Authorization: Bearer token | { username, authorities: ["ROLE_STUDENT"] } |

Registration validation is enforced by RegisterRequest: username 3–30 characters, password 8–72 characters; both required. Duplicate names return 409. Login has no refresh-token or logout endpoint.

## Course contract

A course response is the Course entity serialized as { id, title, instructor }. There are no description, image, category, rating, or progress fields.

| Method and endpoint | Access | Request | Response / behavior |
|---|---|---|---|
| GET /api/courses | Anonymous | None | Array of courses |
| GET /api/courses/{id} | Any valid JWT | None | Course; 404 if missing |
| POST /api/courses | INSTRUCTOR or ADMIN | { "title": "Course title" } | HTTP 201 course; title required, max 100 characters; instructor is the logged-in username |
| PUT /api/courses/{id} | ADMIN or owning INSTRUCTOR | { "title": "Updated title" } | Updated course; 403 if not authorized, 404 if missing |
| DELETE /api/courses/{id} | ADMIN only | None | HTTP 204; enrollments are deleted before the course |

The UI lists only courses owned by the signed-in instructor in instructor management. It does not offer instructor deletion because the backend grants DELETE only to admins.

## Enrollment contract

Enrollment response is { id, courseId, student }. The backend enforces a unique (courseId, student) pair.

| Method and endpoint | Access | Request | Response / behavior |
|---|---|---|---|
| POST /api/courses/{id}/enrollments | STUDENT | No body | HTTP 201 enrollment; 404 for missing course, 409 if already enrolled |
| DELETE /api/courses/{id}/enrollments/me | STUDENT | No body | HTTP 204; 404 if the student is not enrolled |
| GET /api/me/enrollments | STUDENT | None | Array of the current student’s enrollments |
| GET /api/courses/{id}/enrollments | ADMIN or owning INSTRUCTOR | None | Array of enrollments for that course |

## Admin contract

| Method and endpoint | Access | Request | Actual response |
|---|---|---|---|
| GET /api/admin/users | ADMIN | None | Array of { id, username, role } |
| PUT /api/admin/users/{id}/role | ADMIN | { "role": "STUDENT" or "INSTRUCTOR" or "ADMIN" } | Updated user; 400 if role omitted, 404 if user missing |

Role changes affect JWT claims on the user’s next login; existing tokens are not rewritten by the API.

## Security, CORS, and integrations

- SecurityConfig runs the API statelessly and validates JWTs with the shared HS256 key in JwtConfig. It maps the roles claim to ROLE_* authorities.
- PasswordEncoderFactories.createDelegatingPasswordEncoder() encodes passwords; seed users are demo-only.
- CORS allows origin http://localhost:5173, methods GET/POST/PUT/DELETE, and headers Authorization/Content-Type. Vite uses that origin.
- HTTP 401 means there is no valid token; the client clears its tab session. HTTP 403 means the token is valid but the role/action is denied.
- The optional oauth profile supports GitHub login through a browser session and /welcome; it does not issue a JWT for this API. The React JWT dashboard therefore does not show a GitHub sign-in button.
- There is no refresh token, notification, pagination, server-side search, category, course-detail text, or course-progress API.

## Browser token choice

The React app keeps the access token in sessionStorage so it survives page refreshes in the same tab but not a new browser session. JavaScript can read this storage, so an XSS bug could steal the token. localStorage would also be JavaScript-readable and persist longer. The backend currently expects a Bearer header and has no HttpOnly-cookie login flow, so the frontend cannot move token storage into an HttpOnly cookie without backend changes. The client never stores passwords, logs tokens, or invents a refresh flow.