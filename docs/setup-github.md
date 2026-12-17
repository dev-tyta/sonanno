# Connecting GitHub to Sonanno

Sonanno's "Connect GitHub" button reads one year of a person's public commits, keeps the project names and commit counts shown in Studio, and hands the access back straight away. Nothing from GitHub is stored, and private repositories are never read.

This page is everything needed to switch it on: about ten minutes, once.

## What you need first

- The site's address, for example `https://sonanno.example.workers.dev` (this is `SITE_URL`).
- The server running on Railway (`backend/README.md`), so you can add two variables to it.
- A GitHub account that will own the app. People who connect do not need anything.

## 1. Create the GitHub App

GitHub: your picture, **Settings**, **Developer settings**, **GitHub Apps**, **New GitHub App**.

| Field | What to put |
| --- | --- |
| GitHub App name | `Sonanno` (or `Sonanno year in review` if taken). People see this name when they connect. |
| Homepage URL | The site's address, `SITE_URL` |
| Callback URL | `SITE_URL/studio.html`, exactly, for example `https://sonanno.example.workers.dev/studio.html`. Add a second one, `http://127.0.0.1:8797/studio.html`, if you want to try it locally. |
| Expire user authorization tokens | Leave ticked. Sonanno uses each token once and gives it back. |
| Request user authorization (OAuth) during installation | Leave unticked |
| Enable Device Flow | Leave unticked |
| Setup URL | Leave empty |
| Webhook, Active | **Untick.** Sonanno does not need events from GitHub. |
| Permissions | Leave every one at **No access** (repository, organization and account). Public commits need no permission. |
| Where can this GitHub App be installed? | **Any account.** Otherwise only you can connect. |

Press **Create GitHub App**.

## 2. Copy the two keys

On the app's page that opens:

1. Copy the **Client ID** (it starts with `Iv`).
2. Press **Generate a new client secret** and copy it now. GitHub shows it once.

You do not need a private key: Sonanno never acts as the app, only reads with the person's own permission.

## 3. Give them to the server

In Railway, on the Sonanno service, **Variables**:

| Variable | Value |
| --- | --- |
| `GITHUB_CLIENT_ID` | the Client ID |
| `GITHUB_CLIENT_SECRET` | the client secret |
| `SITE_URL` | the site's address, without a slash at the end (it is already set if sign-in works) |

Railway restarts the server. Both GitHub variables must be set, or the button stays hidden.

Never put the secret in the repository, a chat or the site. If it leaks, press **Generate a new client secret**, update Railway, and delete the old one on GitHub.

## 4. Try it

1. Open the site, sign in, go to Studio.
2. Under "What else made the year" press **Connect GitHub**.
3. GitHub asks you to authorize Sonanno, then sends you back to Studio.
4. "GitHub projects" appears with up to 12 public projects and their commits that year. Take out any you would rather not show.

## How it works

| Step | Who | What |
| --- | --- | --- |
| 1 | Studio | Asks the server for GitHub's address. The server signs a `state` naming the person and the time (10 minutes). |
| 2 | GitHub | The person agrees. GitHub sends them to `SITE_URL/studio.html?code=…&state=…`. |
| 3 | Studio | Hands `code` and `state` to the server with the person's own sign-in, then removes them from the address bar. |
| 4 | Server | Checks the state belongs to this person and is fresh, swaps the code for a token, asks GitHub's GraphQL API for the year's commits by repository, keeps public ones only. |
| 5 | Server | Deletes the authorization at GitHub (`DELETE /applications/{client_id}/grant`), whatever happened in step 4. The token is never written down. |

The code is in `backend/app/services/connect.py`; the tests (`backend/tests/test_connect.py`) cover a code from someone else's sign-in, a changed or late state, private projects being left out, and the access being handed back.

## When something goes wrong

| What you see | Why, and what to do |
| --- | --- |
| No "Connect GitHub" button | One of the two variables is missing on Railway, or the server has not restarted. |
| GitHub says "The redirect_uri is not associated with this application" | The callback URL on GitHub does not match `SITE_URL/studio.html` letter for letter (https, no slash at the end, same host). |
| "That connection was started by someone else" or "That took too long" | The sign-in on the site changed, or more than 10 minutes passed. Press Connect again. |
| "GitHub did not let us in" | The client secret is wrong or was regenerated. Copy the current one to Railway. |
| The list is empty | No public commits that year, or they were made with an email not on the GitHub account. |
| Someone wants Sonanno off their account | Sonanno already gave the access back. They can also see it under GitHub, Settings, Applications, Authorized GitHub Apps. |

## WakaTime

The same idea, at https://wakatime.com/apps: create an app, Redirect URI `SITE_URL/studio.html`, then put `WAKATIME_CLIENT_ID` and `WAKATIME_CLIENT_SECRET` on Railway. It asks for `read_stats` only.
