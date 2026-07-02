# Frontier Lang SwiftUI Agent Notes

This package is a SwiftUI projection adapter for Frontier Lang view graphs. Keep it small: target-specific rendering belongs here, while parser/checker/kernel semantics stay in their owning packages.

Release credentials for npm publish work live in `/Users/james/Documents/json-diff/.env` as `NPM_TOKEN` / `NODE_AUTH_TOKEN`. Never print token values, commit them, or write them into this repo. Load that env file into a shell and use a temporary npm userconfig for publish checks, then delete it.

Use `main` as the default GitHub branch. This package should publish as `@shapeshift-labs/frontier-lang-swiftui` and push to `git@github.com:siliconjungle/-shapeshift-labs-frontier-lang-swiftui.git`.
