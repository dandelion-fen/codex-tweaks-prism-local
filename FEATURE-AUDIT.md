# Feature Audit

Prism for Codex is an independent Codex Tweaks API v3 port. It shares upstream palettes, selected materials, optics mathematics, and motion vocabulary; it is not a full Antigravity feature transplant.

The English [feature matrix](docs/wiki/Features.md) describes the implemented surface and limits. [Usage Statistics](docs/wiki/Usage-Statistics.md) explains the independent CodexBar adapter. [PORTING.md](PORTING.md) maps upstream files to the port and records modification history.

## Outstanding acceptance work

- A user screenshot confirms an earlier usage dashboard rendered in live Codex. Verify the current Today/cache-status and wallpaper-history controls after installing 0.8.0; source/browser checks do not confirm that the installed copy updated.
- Check host selectors, all themes, composer/sidebar placement, window resizing, scroll clipping, and reduced-motion behavior against that live version.
- Keep timing, context, request count, and quota fields unavailable until a reliable source is implemented.
- Revisit macOS statistics discovery before claiming macOS production support.

The isolated preview and regression suites do not replace these live-client checks.
