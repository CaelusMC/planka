<div align="center">

  ![Logo](https://raw.githubusercontent.com/plankanban/planka/master/assets/logo.png)

  # PLANKA

  _Project mastering driven by fun_

  ![Version](https://img.shields.io/github/package-json/v/plankanban/planka?style=flat-square) [![Docker Pulls](https://img.shields.io/badge/docker_pulls-8M%2B-%23066da5?style=flat-square&color=red)](https://github.com/plankanban/planka/pkgs/container/planka) [![Contributors](https://img.shields.io/github/contributors/plankanban/planka?style=flat-square&color=blue)](https://github.com/plankanban/planka/graphs/contributors) [![Chat](https://img.shields.io/discord/1041440072953765979?style=flat-square&logo=discord&logoColor=white)](https://discord.gg/WqqYNd7Jvt)

  [Install](https://docs.planka.cloud/docs/installation/docker/production-version/) ·  [Demo](https://planka.app) · [Docs](https://docs.planka.cloud/docs/welcome/) · [API](https://plankanban.github.io/planka/swagger-ui/) · [Cloud](https://planka.app/pricing) · [Pro version](https://planka.app/pro?ref=github-readme)

  ![Demo](https://raw.githubusercontent.com/plankanban/planka/master/assets/demo.gif)

</div>

---

<div align="center">

  ## PLANKA Pro

  **When the whole team runs on PLANKA.**

  Phones and tablets · five themes · a dashboard across every project · calendar, timeline and
  map views · cards on more than one board · templates · guest roles · SSO · PDF export.
  Self-hosted exactly as you host it now, supported by the people who build it.

  [![Try Pro free for 30 days](https://img.shields.io/badge/Try_Pro_free_for_30_days-22252a?style=for-the-badge)](https://planka.app/trial?ref=github-readme-trial)
  [![Features and pricing](https://img.shields.io/badge/Features_and_pricing-5a6c78?style=for-the-badge)](https://planka.app/pro?ref=github-readme-pro)

  <img src="https://raw.githubusercontent.com/plankanban/planka/master/assets/pro/dashboard.png" width="820" alt="Personal dashboard across every project">

  <img src="https://raw.githubusercontent.com/plankanban/planka/master/assets/pro/mobile-board-small.png" height="240" alt="A board on a phone">
  <img src="https://raw.githubusercontent.com/plankanban/planka/master/assets/pro/theme-picker-crop.png" height="240" alt="Theme picker">
  <img src="https://raw.githubusercontent.com/plankanban/planka/master/assets/pro/timeline.png" height="240" alt="Timeline view">

</div>

| | Community | Pro |
| --- | :---: | :---: |
| Boards, lists, cards, real-time collaboration | ✓ | ✓ |
| Markdown, attachments, comments, custom fields | ✓ | ✓ |
| Stopwatch and due dates on cards | ✓ | ✓ |
| Notifications through 100+ providers | ✓ | ✓ |
| Webhooks and a documented REST API | ✓ | ✓ |
| Two-factor authentication | ✓ | ✓ |
| Self-hosted, your database, your backups | ✓ | ✓ |
| **Free to self-host** | **✓** | — |
| Phones and tablets, five themes, accent color | — | ✓ |
| Calendar, timeline, map and media views | — | ✓ |
| Recurring cards, card and board templates | — | ✓ |
| One card on more than one board | — | ✓ |
| Guest roles, SSO (OIDC) | — | ✓ |
| PDF and HTML export | — | ✓ |
| Support from the developers, no ticket queue | — | ✓ |

Pro upgrades an existing Community installation in place — your database, your volume, your
data. It is a real migration rather than a new image: Pro adds a Valkey service and a one-off
schema promote. The promote accepts only certain Community releases as a starting point —
currently 2.1.x and 2.2.x — and from any other version it stops without changing anything.
**The upgrade is one-way — there is no downgrade back to Community — so take a backup first,
or try it on a copy.** The step-by-step guide is in the customer center once you have a key,
and lists the releases the promote accepts.

---

## Key Features

- **Collaborative Kanban Boards:** Create projects, boards, lists, cards, and manage tasks with an intuitive drag-and-drop interface
- **Real-Time Updates:** Instant syncing across all users, no refresh needed
- **Rich Markdown Support:** Write beautifully formatted card descriptions with a powerful markdown editor
- **Flexible Notifications:** Get alerts through 100+ providers, fully customizable to your workflow
- **Multilingual & Easy to Translate:** Full internationalization support for a global audience

## How to Deploy

PLANKA is easy to install using multiple methods - learn more in the [installation guide](https://docs.planka.cloud/docs/welcome/).

For configuration and environment settings, see the [configuration section](https://docs.planka.cloud/docs/category/configuration/).

For hosted plans and pricing, see our [website](https://planka.app/pricing?ref=github-readme).

## Caelus Workspace

This copy of PLANKA has been modified by CaelusMC for its own internal use. It is not the original software. Besides the interface, it adds three things:

- **Login with Discord** for the staff, with accounts created on the first login
- **A native priority** on cards: urgent, high, medium, low or none
- **A dashboard** on the homepage, `GET /api/dashboard?scope=personal|overview`

The overview is available to administrators and project managers, and covers the boards they can already open. A card counts as completed when it is in a list of the "closed" type. Its name does not matter.

### Setting up the Discord login

1. In the [Discord Developer Portal](https://discord.com/developers/applications), open the application and add the redirect `<BASE_URL>/api/auth/discord/callback` under OAuth2. No bot and no bot permission is needed. The login asks for `identify` and `guilds.members.read`.
2. Copy `.env.example` to `.env` and fill it in. Leave `DISCORD_AUTH_ENFORCE=false` for now. `BASE_URL` has to be the public address, and `DEFAULT_ADMIN_EMAIL` the account that should always be able to get in with its password.
3. If `OUTGOING_ALLOWED_HOSTS` or a proxy of your own restricts outgoing traffic, allow `discord.com`.

If a value is missing or malformed, the Discord login stays off and the log names the variable.

Whoever has one of the roles gets an account with the lowest role, and sees nothing until added to a board. The role is checked again at least every `DISCORD_MEMBERSHIP_RECHECK_SECONDS`. When it is gone, sessions, live connections and the API key stop working. If Discord cannot be reached once that time is up, access is suspended, not granted, and comes back by itself.

### Moving existing accounts to Discord

Accounts are never matched by name or email. **Link existing accounts before their owners use the Discord button**, otherwise they get a second, empty account.

- Each user logs in with the password and chooses "Link Discord account" in the settings, or
- an administrator links them by Discord ID:

  ```bash
  docker compose exec planka npm run db:link-discord-user -- <email or username> <Discord ID>
  docker compose exec planka npm run db:link-discord-user -- <email or username> --unlink
  ```

Once everybody is linked and has logged in, set `DISCORD_AUTH_ENFORCE=true` and restart.

### Releasing

The official image does not contain these changes, so the image has to be built from this repository. Try it on a copy of the database first.

1. Back up: `BACKUP_PASSPHRASE='...' ./docker-backup.sh <directory>`
2. Build: `docker build -t caelus-planka:<version> .`
3. Set that image in `docker-compose.override.yml` and run `docker compose up -d`. Pending migrations run on start, in this order:
   1. `20261223000000_add_discord_authentication`
   2. `20261223000001_add_priority_to_cards`
4. Check the log, the password login of the administrator, a login with Discord, one card and the homepage.

Both migrations only add columns and one table. Existing rows are left as they are.

### Turning it off and rolling back

- **Discord is down or misconfigured:** log in with the password of `DEFAULT_ADMIN_EMAIL`, or set `DISCORD_AUTH_ENFORCE=false` and restart.
- **Turning the Discord login off:** set `DISCORD_AUTH_ENABLED=false` and restart. Links and accounts are kept. Accounts created through Discord have no password and cannot log in meanwhile.
- **Going back to the previous version:** start the previous image again and leave the database alone, as the added columns do not get in its way. Do not run the migrations down: that deletes priorities and Discord links.
- **The data itself is damaged:** restore the backup with `docker-restore.sh`.

## Notes App

A testing version of the Notes app is now available on multiple platforms:

- **iOS:** Join the [TestFlight](https://testflight.apple.com/join/5eJqTaJW) to try the app
- **Windows & Android:** Download the app [here](https://planka-notes.hillerdaniel.de)

## Contact

For any security issues, please do not create a public issue on GitHub - instead, report it privately by emailing [security@planka.group](mailto:security@planka.group).

**Note:** We do NOT offer any public support via email, please use GitHub.

**Join our community:** Get help, share ideas, or contribute on our [Discord server](https://discord.gg/WqqYNd7Jvt).

## License

PLANKA is [fair-code](https://faircode.io) distributed under the [Fair Use License](https://github.com/plankanban/planka/blob/master/LICENSES/PLANKA%20Community%20License%20EN.md) and [PLANKA Pro/Enterprise License](https://github.com/plankanban/planka/blob/master/LICENSES/PLANKA%20Commercial%20License%20EN.md).

- **Source Available:** The source code is always visible
- **Self-Hostable:** Deploy and host it anywhere
- **Extensible:** Customize with your own functionality
- **Enterprise Licenses:** Available for additional features and support

For more details, check the [License Guide](https://github.com/plankanban/planka/blob/master/LICENSES/PLANKA%20License%20Guide%20EN.md).

## Contributing

Found a bug or have a feature request? Check out our [Contributing Guide](https://github.com/plankanban/planka/blob/master/CONTRIBUTING.md) to get started.

For setting up the project locally, see the [development section](https://docs.planka.cloud/docs/category/development/).

**Thanks to all our contributors!**

[![Contributors](https://contrib.rocks/image?repo=plankanban/planka)](https://github.com/plankanban/planka/graphs/contributors)
