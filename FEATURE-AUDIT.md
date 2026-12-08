# Prism Feature Audit

Prism is an independent Windows application for the Codex desktop workspace. It supplies its own loader, native dashboard, runtime and local token collector.

The [feature matrix](docs/wiki/Features.md) documents themes, materials, optical/task effects, wallpaper history, conversation tools and statistics. The [statistics guide](docs/wiki/Usage-Statistics.md) explains recorded token events, historical daily costs and bundled official reference prices.

## Current acceptance

The reference Windows installation loaded the implemented Prism renderer and displayed numeric historical costs. Unit, browser and native layout checks are recorded in [validation](docs/STANDALONE-VALIDATION.md).

## Remaining boundaries

- Validate new Codex versions and other platforms separately.
- Keep request timing, quota and other unsupported metrics explicitly unavailable.
- Disclose incomplete cumulative baselines and unpriced model IDs.
- Preserve reduced-motion behavior, narrow layouts and cleanup.
- Maintain copyright notices and complete corresponding source.

Isolated previews use synthetic data and do not replace actual installation checks.
