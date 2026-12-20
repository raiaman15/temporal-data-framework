# Third-party notices

The coded UI in `ui/` ships no third-party code. Its only dev dependency is jsdom (MIT), used by the tests.

## Fonts

The UI asks Google Fonts for Newsreader, Instrument Sans and IBM Plex Mono (all SIL Open Font License 1.1). They are loaded at run time, not bundled, and the UI falls back to system fonts when offline.
