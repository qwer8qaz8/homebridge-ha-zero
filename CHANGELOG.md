# Changelog

## v1.0.2
- Fixed `EADDRINUSE` crash on `:8581` by defaulting the Dashboard & `/mcp` server to `mcpPort` (`8582`) and handling port bind errors gracefully.
- Upgraded `config.schema.json` with interactive toggles (`smartFilter`, `syncRooms`), domain checkboxes (`enabledDomains`), and an `excludeEntities` list in the Homebridge UI.

## v1.0.1
- Added full `README.md` and GitHub `repository`, `homepage`, and `bugs` metadata.

## v1.0.0
- Initial standalone release of `homebridge-ha-zero` with prebuilt `dist/` JavaScript and GitHub Actions npm Trusted Publishing workflow.
