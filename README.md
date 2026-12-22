# PlantUML for Orca

Use the PlantUML view in Orca Desktop 1.4.248+ to inspect diagram source
and see where each block starts. This early version does not yet render
diagrams or display them inline in Markdown.

The plugin scans `.md`, `.markdown`, `.puml`, and `.plantuml` files line by line.
It recognizes backtick and tilde fences labeled `plantuml` or `puml`, as well
as blocks delimited by `@startuml` and `@enduml`. It does not parse the full
Markdown syntax.

## Run locally

1. Enable isolated frames in Orca Desktop.
2. Run `orca plugin dev load . --json` from the repository root.
3. If Orca requests approval, review the requested access and rerun the command
   with `--approve <fingerprint>` using the fingerprint Orca returned.
4. Open the [example](examples/demo.md) and select **PlantUML** next to **Source**.

The plugin reads the open document through Orca. It never modifies the file
or sends its contents over the network. Use only fictional examples for tests.

## Development checks

Install TypeScript to make `tsc` available, then run the following commands.

```sh
orca plugin types . --json
tsc -p .
orca plugin test . --json
orca plugin check . --json
orca plugin validate . --json
```
