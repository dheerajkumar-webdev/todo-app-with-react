# Todo App (React + Vite)

A frontend-only academic/demo Todo application built with React and Vite.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## Demo accounts

- Demo user: `demo@todoapp.com` / `Demo@123`
- Demo admin: `admin@todoapp.com` / `Admin@123`

These are public demo credentials for this project only. Do not use real or reused passwords.

## GitHub Pages deployment

This repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml`.

1. Push the project to the `main` branch.
2. In the GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy Todo App to GitHub Pages** to finish successfully.
5. Open the URL shown in the workflow's deployment environment or in **Settings → Pages**.

The app uses hash-based routing so nested screens work on GitHub Pages without server rewrite rules.

## Important project limitations

- This is a frontend-only academic/demo project. It has no real backend or database.
- Accounts, tasks, projects, categories, and preferences are stored in the current browser's local storage. Data does not sync between devices or browsers.
- Password hashing is a simple demo method, not secure password storage.
- Social sign-in buttons are simulated; they do not connect to Google, Apple, or Facebook.
- The admin panel is a client-side demonstration, not a secure administrator system.
- Do not enter real personal information, sensitive data, or passwords used on other websites.
