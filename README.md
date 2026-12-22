# PlantUML for Orca

Open a Markdown file and choose **PlantUML** beside **Source** in Orca Desktop.
The read-only preview shows diagrams between paragraphs, headings, lists,
tables and code samples. Use **−** and **+** to zoom, click the percentage
to fit the diagram again, or expand **Source** to see its definition.
Switch back to Orca's Source view to edit the file.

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
Markdown HTML is escaped, links are inert and external images appear as
alt text. Only use fictional documents for tests.

## Development

The editor ships with a browser bundle of markdown-it 14.3.4.
See [third-party licenses](editor/vendor/LICENSES.txt).
Install TypeScript and configure the local renderer before running checks.

```sh
orca plugin types . --json
tsc -p .
orca plugin test . --json
orca plugin check . --json
orca plugin validate . --json
```
