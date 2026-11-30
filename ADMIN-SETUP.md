# Admin dashboard setup

The admin dashboard lives at **https://futuretensebangalore.com/admin/**.
It saves your changes straight into this GitHub repository. Each save is a
commit on `main`, and the existing GitHub Actions workflow rebuilds and
publishes the site in about 2 minutes. There is no server or database to pay for.

You do these steps once. Allow about 20 minutes.

## 1. Point the dashboard at your repository

Edit `admin.config.json`:

```json
{
  "owner": "your-github-username",
  "repo": "your-repo-name",
  "branch": "main",
  "authUrl": "https://ft-admin-auth.your-subdomain.workers.dev"
}
```

The **owner** is always the Super admin. Fill in `authUrl` after step 3.

## 2. Create a GitHub OAuth App

1. On GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. **Application name:** Future Tense Admin
3. **Homepage URL:** `https://futuretensebangalore.com`
4. **Authorization callback URL:** `https://ft-admin-auth.<your-subdomain>.workers.dev/callback`
   (you'll get the exact address in step 3; you can come back and edit it).
5. Create it, copy the **Client ID**, then click **Generate a new client secret** and copy that too.

## 3. Create the sign-in helper (Cloudflare Worker, free)

1. Sign up at **dash.cloudflare.com** (free plan).
2. Go to **Workers & Pages → Create → Create Worker**, name it `ft-admin-auth`, and deploy it.
3. Click **Edit code**, replace everything with the contents of `admin-auth-worker/worker.js`, and click **Deploy**.
4. Under the worker's **Settings → Variables and Secrets**, add:
   - `GITHUB_CLIENT_ID`: from step 2
   - `GITHUB_CLIENT_SECRET`: from step 2 (choose type **Secret**)
   - `SITE_ORIGIN`: `https://futuretensebangalore.com`
5. Copy the worker's address (e.g. `https://ft-admin-auth.your-subdomain.workers.dev`):
   - put it in `authUrl` in `admin.config.json`
   - make sure the GitHub OAuth App's callback URL is that address + `/callback`

## 4. Publish and sign in

Commit and push. When the GitHub Action finishes, open `/admin/` and click **Sign in with GitHub**.

> **No worker yet?** Click **Use an access token instead** on the sign-in screen. Create a
> fine-grained personal access token (GitHub → Settings → Developer settings →
> Personal access tokens) for this repository only, with **Contents: Read and write**
> (and **Administration: Read and write** if you'll invite users). It stays in your
> browser tab only.

## Roles

| Role | Can do |
|---|---|
| **Super admin** | Everything, plus add and remove users and change roles. The repo owner is always Super admin. |
| **Admin** | Books (including making them live, hiding and deleting), blog, Today's idea and settings. |
| **Editor** | Add and edit book details, covers, descriptions, prices and SEO. New books stay hidden drafts until an Admin makes them live. Can't delete books, write blog posts, or change settings. |

Add people under **Users** by their GitHub username. The dashboard invites them to the
repository; they accept the email from GitHub, then sign in at `/admin/`.

**On a free private repository, the roles are enforced by the dashboard.** Everyone you
add has write access to the repo on GitHub itself, so add only people you trust.

## Where things are stored

| What | File |
|---|---|
| Site settings, logo, WhatsApp link, categories, home SEO | `content/settings.json` |
| One file per book (details, price, SEO, reading ideas) | `content/books/<address>.json` |
| One file per blog post (Markdown text + SEO) | `content/blog/<address>.json` |
| Today's idea schedule | `content/daily.json` |
| Users and roles | `content/users.json` |
| Uploaded images (resized automatically) | `public/uploads/…` |

You can still edit these files directly on GitHub. Every change is in the repo's
history, so anything can be undone with a revert.
