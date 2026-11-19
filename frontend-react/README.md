# Courseway React frontend

A React + TypeScript single-page frontend for the existing Spring Boot Course Enrollment API. The original plain HTML demo remains in the sibling frontend/ directory. Backend code is unchanged.

## Run locally

Prerequisites: Node.js 20.19+ (or 22.12+) and the backend running on port 8083.

~~~powershell
cd D:\Complete_Devops\Spring-Security-Project-Files\spring-security-example\frontend-react
Copy-Item .env.example .env.local
npm ci
npm run dev
~~~

Open http://localhost:5173. In VS Code, use the Run EnrollApplication on 8083 Java launch configuration for the backend. The backend CORS configuration already allows the Vite origin at port 5173.

Set VITE_API_BASE_URL in .env.local if the API uses another address. Vite reads this variable at startup; restart the dev server after changing it.

## Build and checks

~~~powershell
npm run build
npm run lint
npm run preview
~~~

The production build is written to dist/. The frontend is a static client application; deploy dist/ to a static host and set VITE_API_BASE_URL to the deployed API address at build time. Configure the backend’s CORS allowed origin for the deployed frontend origin before hosting them separately.

## Backend behavior reflected in the UI

- Registration creates a STUDENT only; the backend does not accept a role field from public registration.
- The course list contains only title and instructor. The UI does not fabricate descriptions, categories, images, or course progress.
- Instructors can create and rename their own courses and view rosters. Course ownership is enforced by the API. Instructors cannot delete courses.
- Admin counts are calculated from the list returned by /api/admin/users; changing a role calls the actual admin endpoint.
- GitHub OAuth is omitted from the JWT dashboard: the backend OAuth profile starts a browser session but does not issue the API bearer token.
- Seed credentials are for local development only. The login page displays the student demo account from the root README.

## Authentication storage

The bearer token is stored in sessionStorage, never the password. It is available to JavaScript, so an XSS bug could expose it. It is less persistent than localStorage, but not as protected as an HttpOnly cookie. The current backend only supports bearer-token auth and cannot set an HttpOnly authentication cookie. There is no refresh-token flow, so the API’s 401 response clears the tab session and the user signs in again.

See docs/API_INTEGRATION.md for the inspected endpoint and role contract.