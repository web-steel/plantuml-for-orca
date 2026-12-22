# Developing PlantUML for Orca

Use fictional documents for development, tests and screenshots.

## Run a local checkout

1. Install Orca Desktop 1.4.248+ with isolated frames enabled, Java 17+ and
   Graphviz. Make sure `java` and `dot` are on the Orca host's PATH.
2. Place a trusted [PlantUML JAR](https://plantuml.com/download) at
   `.orca/plantuml.jar` under this project, or set `PLANTUML_JAR` to its
   absolute path in Orca's environment before launching Orca. The environment
   variable takes precedence. The JAR is excluded from Git. Tested on macOS
   with PlantUML MIT 1.2026.2.
3. From the project root run `orca plugin dev load . --json`.
   Review the requested access. To enable the plugin, rerun with
   `--approve <fingerprint>` using the fingerprint Orca returned.
   Development mode reloads code changes automatically. To remove the
   development folder, run `orca plugin dev unload . --json`.

## Build and test

The browser bundle is checked in. See [third-party licenses](editor/LICENSES.txt).
Install Node.js 24, TypeScript and Bun, then configure the local renderer.
The build script installs pinned packages in a temporary directory, checks
types and runs the visual editor smoke test before updating the bundle.
Keep node_modules outside the plugin directory because Orca rejects symlinks.

```sh
orca plugin types . --json
npm run build
orca plugin test . --json
orca plugin check . --json
orca plugin validate . --json
```

Commit the generated `editor/bundle.js` alongside changes to the editor sources.
Check both [Markdown](examples/demo.md) and [standalone PlantUML](examples/library.puml)
in Orca before submitting a change.

## Release from GitHub Actions

CI rebuilds the editor with Bun 1.0.25 and TypeScript 5.9.3 on every pull
request and push to main. It compares the result with the committed bundle,
runs the tests and validates the plugin with Orca 1.4.316.

1. Update the version in `orca-plugin.json` and merge the change into main.
2. Open **Actions → CI → Run workflow**, select main and enter the manifest
   version without the leading `v`.
3. After verification, the workflow creates a new tag and GitHub Release
   with generated notes. Existing tags are left untouched.
4. Check the [Orca listing](https://orca.dev/plugins/web-steel/plantuml-for-orca)
   after the directory indexes the tag.
