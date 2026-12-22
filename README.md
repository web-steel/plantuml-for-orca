<div align="center">

# PlantUML for Orca

**Edit Markdown, render PlantUML diagrams locally, and export SVGs in Orca Desktop.**

[![Orca Desktop 1.4.248+](https://img.shields.io/badge/Orca_Desktop-1.4.248%2B-6265bf?style=flat-square)](https://orca.dev/)
[![Java 17+](https://img.shields.io/badge/Java-17%2B-287c76?style=flat-square)](https://adoptium.net/)
[![PlantUML](https://img.shields.io/badge/PlantUML-local_rendering-345478?style=flat-square)](https://plantuml.com/)

[Install](#install) · [First diagram](#first-diagram) · [Examples](#examples) · [Privacy](#privacy) · [Development](CONTRIBUTING.md)

</div>

[![A sequence diagram rendered between a Markdown introduction and a pickup checklist](assets/editor.png)](examples/reservation.md)

## Install

1. Use **Orca Desktop 1.4.248 or later** with isolated frames enabled. Install **Java 17+** and [Graphviz](https://graphviz.org/download/) on the machine running Orca. Check that `java -version` and `dot -V` work there.
2. Install from GitHub with the Orca CLI. Review the requested access and run the approval command printed by Orca.

```sh
orca plugin install web-steel/plantuml-for-orca
```

3. Open a diagram in the PlantUML editor and click **Install PlantUML**. The plugin downloads PlantUML MIT 1.2026.2 from GitHub once, verifies its SHA-256 checksum and renders the diagrams in the current document. No restart is required.

<details>
<summary>Offline installation or a custom JAR</summary>

Set `PLANTUML_JAR` to the absolute path of a trusted [PlantUML JAR](https://plantuml.com/download) in the environment that launches Orca. This setting takes priority over the managed download. Restart Orca after changing it.

On macOS, if you launch Orca from Finder or the Dock, use the following commands.

Save the downloaded file as `~/Tools/plantuml.jar`. Run these commands, then quit and reopen Orca.

```sh
java -jar "$HOME/Tools/plantuml.jar" -version
launchctl setenv PLANTUML_JAR "$HOME/Tools/plantuml.jar"
```

This setting applies to the current login session. Repeat it after signing in again.
Tested on macOS with PlantUML MIT 1.2026.2.

</details>

## First diagram

Paste this block into a Markdown file in **Source** mode. Choose **PlantUML** beside **Source** to see it rendered.

````markdown
```plantuml
@startuml
Reader -> Library: Reserve a book
Library --> Reader: Reservation confirmed
@enduml
```
````

| To… | Use… |
| --- | --- |
| Insert a diagram | **PlantUML** in the formatting toolbar |
| Edit its definition | **Source** beneath the diagram. The preview updates as you type. |
| Zoom from 25% to 500% | Pinch, Ctrl+scroll or use **−** and **+**. Click the percentage to reset. |
| Export the full diagram | **Save SVG** in the diagram header |
| Remove a diagram and its source | The trash button. **Undo** restores the block. |
| Navigate a long document | Click a heading link in the table of contents. |

## Examples

- [Book reservations](examples/reservation.md) — the sequence diagram from the screenshot.
- [Library workflow](examples/demo.md) — two diagrams, heading links and a table.
- [Library services](examples/library.puml) — a standalone component diagram.

Use top-level backtick or tilde fences labeled `plantuml` or `puml` in `.md` and `.markdown` files.
The editor supplies both UML delimiters when omitted inside a fence.
For `.puml`, `.plantuml` or unfenced Markdown, include `@startuml` and `@enduml`.

## Privacy

Orca runs the [local worker](worker.mjs) with **trusted-worker** access under your user account.
Only clicking **Install PlantUML** or retrying installation requests the JAR from GitHub. The request contains no document content. The plugin stores it at `~/.plantuml-for-orca/plantuml-mit-1.2026.2.jar` on the host. Delete this file to remove the managed installation.

The worker sends diagram text to Java over standard input and receives SVG in memory.
Rendering uses the [PlantUML sandbox](https://plantuml.com/security). Diagram text stays on the host.
Bundled includes such as `!include <C4/C4_Container>` work offline. External includes are blocked.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| PlantUML is missing from the editor switcher | Check the file extension, plugin status and isolated frames in Orca Desktop. |
| Installation fails | Check access to GitHub Releases and write access to your home directory, then retry or configure a local JAR. |
| The worker cannot find the JAR | Check the absolute path and restart Orca with `PLANTUML_JAR` set in its environment. |
| A diagram fails to render | Check **Source** for syntax errors. Use one diagram per block, outside lists and quotes. Check Java and Graphviz on the host. |

Blocks render sequentially. Each has a 128 KiB input limit, a 4 MiB SVG limit and a 20-second timeout. Page breaks are unsupported.

Structural edits can normalize whitespace, HTML and reference definitions. Use Orca's **Source** view when exact syntax matters. The custom editor displays image alt text and keeps external links inactive. Native review tools, the slash menu and the attachment picker are available separately in Orca.

[Build and test locally](CONTRIBUTING.md) · [Report an issue](https://github.com/web-steel/plantuml-for-orca/issues)

## License

PlantUML for Orca is released under the [MIT License](LICENSE). Copyright © 2026 Uladzimir Markau.

Bundled dependencies retain their [third-party licenses](editor/LICENSES.txt). PlantUML is installed separately and has its own license.
