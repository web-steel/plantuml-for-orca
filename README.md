# PlantUML for Orca

Open a Markdown file and choose **PlantUML** beside **Source** in Orca Desktop.
Edit text directly in the Tiptap / ProseMirror editor. Use the sticky toolbar
to format headings, text, lists and links or insert a PlantUML block.
Open **More (…)** for headings 4–6, collapsible sections, code, dividers and tables.
The document uses Orca's interface font and the editor size plus two pixels.
Code uses the editor font. The plugin approximates the reading background
and link colors when Orca does not expose them to custom editors.
Click a contents link to jump to a heading. Use **Source** under a diagram to
edit its definition. Pinch over a diagram on a trackpad or touchscreen, use
Ctrl+scroll, or press **−** and **+** to zoom from 25% to 500%. Click the
percentage to reset. Ordinary scrolling still moves the document.
Use **Save SVG** in the diagram header to export the rendered diagram.
Save with Orca's usual shortcut. Read-only documents remain read-only.

This is a custom editor. It does not expose Orca's native review tools, slash
menu, or attachment picker. Image references show alt text and are not fetched.
Markdown can be normalized after structural edits, especially for custom HTML,
whitespace, reference definitions and unsupported extensions. Use Orca's Source
view when exact syntax matters.

Try [the Markdown demo](examples/demo.md) or [a standalone diagram](examples/library.puml).

## Local setup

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

## Supported input

- In `.md` and `.markdown`, use top-level backtick or tilde fences labeled
  `plantuml` or `puml`. The plugin adds missing wrappers when both are omitted.
- In `.puml` and `.plantuml`, use `@startuml` and `@enduml`. These pairs also
  work outside code fences in Markdown.
- Use one diagram per block. Multiple blocks render sequentially.
  Each block has a 128 KiB input limit, a 20 second timeout and a 4 MiB
  output limit. Bundled libraries such as
  `!include <C4/C4_Container>` work offline. Page breaks, external includes and fences inside
  lists or blockquotes are unsupported.

## Privacy and execution

The isolated editor sends diagram source to a local Node.js worker.
Orca's trusted-worker profile gives this process the permissions of your
user account. Review the code before enabling it. The worker pipes source
to Java over stdin and returns SVG images in memory. It uses PlantUML's
[SANDBOX profile](https://plantuml.com/security) and no rendering server.
Heading links stay within the document. External links do not navigate. Only use fictional documents for tests.

## Development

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
