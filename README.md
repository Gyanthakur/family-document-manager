# Family Document Manager


<img width="1535" height="1024" alt="Family Document Management Logo" src="https://github.com/user-attachments/assets/05e609b7-00f7-460e-941f-d321e1619bc4" />


<img width="1918" height="874" alt="ezgif com-gif-maker" src="https://github.com/user-attachments/assets/2981f558-6e40-42f8-bb66-4633e9cc6abb" />


A MERN application for securely organizing documents for a family. It includes account authentication, family-based access control, private Cloudinary uploads, document search and downloads, admin tools, profile settings, responsive layouts, and six selectable themes.

## Features

- Register and sign in with an HTTP-only JWT cookie.
- Reset forgotten passwords using expiring, single-use email OTPs.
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




## 📸 Application Screenshots

Explore the Family Document Management System through the screenshots below.

| Screenshot 1 | Screenshot 2 |
|:---:|:---:|
| <img src="https://github.com/user-attachments/assets/d1d5bda8-91f6-48f2-98be-0a2a28b7e6f2" width="450" /> | <img src="https://github.com/user-attachments/assets/97e67de1-7e19-406d-b5fc-c365d7c97abc" width="450" /> |
| Screenshot 3 | Screenshot 4 |
| <img src="https://github.com/user-attachments/assets/68c2811f-c6b8-462d-802a-300ea62dbdcd" width="450" /> | <img src="https://github.com/user-attachments/assets/e03c9915-1639-4346-a2f4-98f9c180f05a" width="450" /> |
| Screenshot 5 | Screenshot 6 |
| <img src="https://github.com/user-attachments/assets/fff48f5a-456d-43db-baf0-4bfc3b2bbfda" width="450" /> | <img src="https://github.com/user-attachments/assets/5b31085c-4822-496d-9530-076a3c1256ba" width="450" /> |
| Screenshot 7 | Screenshot 8 |
| <img src="https://github.com/user-attachments/assets/f755051c-6976-469c-b553-920d032a58ec" width="450" /> | <img src="https://github.com/user-attachments/assets/f28da5e1-0c43-486d-99fd-0180a616a41f" width="450" /> |
| Screenshot 9 | Screenshot 10 |
| <img src="https://github.com/user-attachments/assets/517f4b7b-15c8-4755-b708-eaa6daec6920" width="450" /> | <img src="https://github.com/user-attachments/assets/8c80c09f-e0a5-4ac2-928e-1d8bc6a980a8" width="450" /> |
| Screenshot 11 | Screenshot 12 |
| <img src="https://github.com/user-attachments/assets/99ab52fe-9ffd-4831-b8e1-06b8ae8f56a8" width="450" /> | <img src="https://github.com/user-attachments/assets/c2d5bbc9-59cd-4188-9670-c39d49961838" width="450" /> |
| Screenshot 13 | Screenshot 14 |
| <img src="https://github.com/user-attachments/assets/e6dfd060-acc7-410c-92be-560126314688" width="450" /> | <img src="https://github.com/user-attachments/assets/44f511a0-1854-4818-8392-1809bb8843f4" width="450" /> |
| Screenshot 15 | Screenshot 16 |
| <img src="https://github.com/user-attachments/assets/a3a4b23c-6cf1-445f-956c-cf565e84ed95" width="450" /> | <img src="https://github.com/user-attachments/assets/88bcfc33-2ef2-45d2-87a2-8a9351984818" width="450" /> |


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
| `SMTP_HOST` | No | SMTP hostname; defaults to Gmail (`smtp.gmail.com`). |
| `SMTP_PORT` | No | SMTP port; defaults to `587`. |
| `SMTP_SECURE` | No | Set to `true` when the SMTP server requires implicit TLS, usually on port `465`. |
| `SMTP_USER` | Yes for password resets | SMTP account username. |
| `SMTP_PASSWORD` | Yes for password resets | SMTP account password or provider-issued app password. For Gmail, use an App Password, not your regular account password. |
| `SMTP_FROM` | No | Sender address; defaults to `SMTP_USER`. |

For Gmail, enable 2-Step Verification and create an App Password in your Google Account security settings. Set `SMTP_USER` to your Gmail address and `SMTP_PASSWORD` to that App Password in `server/.env`.

Password reset codes contain six digits, expire after five minutes, and can be resent after 45 seconds. Five incorrect code attempts invalidate the current code.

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
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/verify-reset-otp`, `POST /auth/reset-password`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile` |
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
