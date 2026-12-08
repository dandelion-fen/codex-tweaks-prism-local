# Standalone dashboard redesign — 0.9.0-alpha.2

The control window now uses a unified dark canvas, a custom draggable/resizable title bar, a dedicated connection card, separate Today/collection cards and secondary shortcut tiles. Unique activity events are hidden behind a toggle by default. The original periodic log wall no longer dominates the window.

The code-drawn faceted Prism identity is used by the executable, tray and shortcuts. Its ICO includes 10 sizes from 16 to 256 px; the editable vector counterpart is retained alongside the C# drawing source. No remote assets or UI framework dependencies were added.

Backend status records now carry numeric Today input/output/total fields, completeness and timestamps. Price notifications update a temporary notice without changing the persistent connection state. Identical repeated events do not append another activity row. Refresh remains a real local scan; changing the window does not alter the collector's numeric-index format or wallpaper storage.

## Validation

- 125 existing and 10 standalone unit tests passed.
- The standalone CDP browser regression passed after rebuilding alpha.2, including native usage RPC, themes, Today, reload and cleanup.
- Native compilation and render checks passed at 100%, 125%, 150% and 200% layout scales. The resulting images were visually inspected.
- Native state checks cover price/connection separation, unchanged-event deduplication, connected/paused button states and activity visibility.
- Windows Computer Use listed the existing Prism window, but its state/action request returned `Computer Use was not approved to use prism`. The existing alpha.1 application was therefore not controlled or stopped through a fallback interface. The user must exit that instance before alpha.2 can take over; the same single-instance mutex remains in force.

The visual fixtures use synthetic counts and are not screenshots of a user's private usage. This local alpha.2 build has not yet been published as a GitHub release. The active alpha.1 installation and Codex process were preserved during development.
