# Family Document Manager


<img width="1535" height="1024" alt="Family Document Management Logo" src="https://github.com/user-attachments/assets/05e609b7-00f7-460e-941f-d321e1619bc4" />


<img width="1918" height="874" alt="ezgif com-gif-maker" src="https://github.com/user-attachments/assets/2981f558-6e40-42f8-bb66-4633e9cc6abb" />


A MERN application for securely organizing documents for a family. It includes account authentication, family-based access control, private Cloudinary uploads, document search and downloads, admin tools, profile settings, responsive layouts, and six selectable themes.

## Features

- Register and sign in with an HTTP-only JWT cookie.
- Create a family vault or join an existing one with an invite code.
- Keep document access scoped to the signed-in user's family; members see their own documents and admins can manage family documents.
- Upload up to 20 JPG, PNG, WEBP, or PDF files per request (25 MB maximum per file).
- Store document files in Cloudinary and document metadata in MongoDB.
- Categorize, search, preview, download, edit, and delete documents.
- Search documents by partial, case-insensitive matches in titles, original filenames, categories, descriptions, and tags. Admin family search also matches member names and email addresses.
- Manage family members, categories, profile details, and family information.
- Use the admin dashboard, activity log, and expiring-document view.
- Choose from Light, Dark, Ocean, Forest, Sunset, and Violet themes.
- Deploy the client as a Vercel single-page app; deploy the Express API separately.

## Project structure

```text
family-document-manager/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   ├── common/
│   │   │   │   ├── AppFooter.jsx
│   │   │   │   ├── BrandLogo.jsx
│   │   │   │   ├── CategorySelect.jsx
│   │   │   │   └── ThemeToggle.jsx
│   │   │   ├── dashboard/
│   │   │   ├── documents/
│   │   │   ├── family/
│   │   │   └── upload/
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── hooks/
│   │   ├── layouts/
│   │   │   └── AppLayout.jsx
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   └── ActivityPage.jsx
│   │   │   ├── auth/
│   │   │   │   └── AuthPage.jsx
│   │   │   ├── dashboard/
│   │   │   │   └── Dashboard.jsx
│   │   │   ├── documents/
│   │   │   │   ├── DocumentsPage.jsx
│   │   │   │   ├── ExpiringPage.jsx
│   │   │   │   └── UploadPage.jsx
│   │   │   ├── family/
│   │   │   │   └── FamilyMembersPage.jsx
│   │   │   └── settings/
│   │   │       ├── CategoriesPage.jsx
│   │   │       └── SettingsPage.jsx
│   │   ├── routes/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── categoryController.js
│   │   ├── documentController.js
│   │   └── familyController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── upload.js
│   ├── models/
│   │   ├── ActivityLog.js
│   │   ├── Category.js
│   │   ├── Document.js
│   │   ├── Family.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── documentRoutes.js
│   │   └── familyRoutes.js
│   ├── utils/
│   │   ├── activity.js
│   │   └── asyncHandler.js
│   ├── .env.example
│   ├── package-lock.json
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

### Application flow

- `client/src/pages` contains the screens; `components` contains reusable interface elements.
- `context` provides authentication and theme state, while `services/api.js` configures the Axios API client.
- `server/server.js` configures Express, middleware, API routes, and database startup.
- `routes` maps API paths to `controllers`; `middleware` handles authentication, authorization, and upload validation.
- `models` defines MongoDB collections and relationships. Files are stored in Cloudinary; MongoDB stores their metadata.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB (local or hosted).
- A Cloudinary account for document uploads.

## Configure environment variables

Create `server/.env` from the supplied example and set the values:

```powershell
Set-Location .\server
Copy-Item .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port; defaults to `5000`. |
| `NODE_ENV` | No | Set to `production` when deploying the API; enables secure cross-site auth cookies. |
| `FRONTEND_URL` | Yes for deployment | Exact origin of the frontend, such as `https://your-app.vercel.app`. Defaults to `http://localhost:5173`. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Long, random secret used to sign authentication tokens. |
| `CLOUDINARY_CLOUD_NAME` | Yes for uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Yes for uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Yes for uploads | Cloudinary API secret. |

Set the client API URL in `client/.env`:

```powershell
Set-Location ..\client
Copy-Item .env.example .env
```

The local example points to `http://localhost:5000/api`. For production, set `VITE_API_URL` to the public API base URL ending in `/api`.

Do not commit `.env` files or put real credentials in source code. The `.gitignore` excludes local environment files.

## Install dependencies

Run these commands from the project root in PowerShell:

```powershell
Set-Location .\server
npm install

Set-Location ..\client
npm install
```

## Run locally

Start the API in one terminal:

```powershell
Set-Location .\server
npm run dev
```

Start the Vite client in a second terminal:

```powershell
Set-Location .\client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health check is available at [http://localhost:5000/api/health](http://localhost:5000/api/health).

For a production client build:

```powershell
Set-Location .\client
npm run build
npm run preview
```

The server can be started with `npm start` from the `server` directory.

## First account and family members

1. Open the registration page and enter your name, email, password, and a new family name. The first account for that family is its administrator.
2. The administrator can find and copy the family invite code under **Settings → Family details**.
3. A relative creates an account using that invite code. Leave the new-family-name field blank when joining an existing family.

## API overview

All API paths are prefixed with `/api`. Most routes require authentication; admin-only operations additionally check the user's role and family.

| Area | Main routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile` |
| Family | `GET /family`, `PUT /family`, `GET /family/members`, `POST /family/members`, `PUT /family/members/:id`, `DELETE /family/members/:id` |
| Documents | `POST /documents/upload`, `GET /documents`, `GET /documents/search`, `GET /documents/stats`, `GET /documents/:id`, `PUT /documents/:id`, `DELETE /documents/:id`, `POST /documents/bulk-delete` (admin) |
| Document access | `GET /documents/:id/access-url`, `GET /documents/:id/download` |
| Categories | `GET /categories`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` |
| Admin | `GET /admin/dashboard`, `GET /admin/all-documents`, `GET /admin/family-members`, `GET /admin/expiring-documents`, `GET /admin/activity-logs` |
| Health | `GET /health` |

Append query parameters to document list routes to filter results, for example:

```text
GET /api/documents?search=pass
GET /api/admin/all-documents?search=pass
```

The search value can be a substring; matching is case-insensitive. Upload requests use `multipart/form-data` with file fields named `files`.

## Deploy the client to Vercel

1. Create a Vercel project and set **Root Directory** to `client`.
2. Use build command `npm run build` and output directory `dist`.
3. Set `VITE_API_URL` to the deployed API base URL ending in `/api`.
4. Deploy the Express server separately to a Node.js host. Configure its environment variables, set `FRONTEND_URL` to the exact deployed client origin, and use HTTPS for both client and API.

`client/vercel.json` sends frontend routes to `index.html` so React Router paths continue to work after refresh. It does not deploy or proxy the Express API. Do not set the production `VITE_API_URL` to `localhost`.
