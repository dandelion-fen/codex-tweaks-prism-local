# Publication Validation

Checked on 2026-12-06 in a separate publishing checkout using Node.js 24.14.0, npm, local Chrome, and Playwright 1.62.1.

| Check | Result |
| --- | --- |
| Clean dependency install with scripts disabled | Passed |
| Existing Node unit tests | 116 passed, 0 failed |
| Preview build | Passed |
| New-chat integration suite | Passed: lazy conversation reads; home placement; filters; native input; details coexistence; narrow controls; lifecycle and route cancellation |
| File/HTTP preview entry suite | Passed at 1440×1000 and 390×844: styles, nonblank optics, tabs, local-picture persistence, themes, pause/resume, cleanup, sample failure |
| Documentation screenshot generator | 5 captures; synthetic data; external requests blocked; no page runtime errors |

All five documentation screenshots were visually inspected. The release ZIP passed CRC integrity checking, contains the required source and legal notices, and excludes test artifacts, dependency directories, old archives, personal usage data, and private source-reference/backups. A repository-only sensitive-pattern scan and local Markdown-link check passed. These focused checks are not a general security certification.

These are source and isolated-browser checks. At publication preparation time, the latest live Codex toolbar/connection recovery still requires an actual observation after connecting through Tweaks. A package-manager activation badge is not treated as proof of a rendered toolbar.

GitHub Actions execution can only be confirmed after the repository is pushed. A workflow file being present is not a passing remote CI run.
