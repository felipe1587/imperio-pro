# Provide context with project instruction files

Imperio Pro uses `IMPERIO.md` as its canonical instruction file. It continues
to read legacy `GEMINI.md` files from existing workspaces for compatibility; the
filename can be customized through `context.fileName`.
These files provide context to the model configured for Imperio Pro. Use them to
give project-specific instructions, define a persona, or provide coding-style
guides that make responses more accurate and tailored to your needs.

Instead of repeating instructions in every prompt, you can define them once in a
context file.

## Understand the context hierarchy

The CLI uses a hierarchical system to source context. It loads various context
files from several locations, concatenates the contents of all found files, and
sends them to the model with every prompt. The CLI loads files in the following
order:

1.  **Global context file:**

    - **Location:** `~/.imperio-pro/IMPERIO.md` (in your user home directory).
    - **Scope:** Provides default instructions for all your projects.

2.  **Environment and workspace context files:**

    - **Location:** The CLI searches configured workspace directories and
      their parent directories for `IMPERIO.md`, legacy `GEMINI.md`, and any
      additional filenames configured through `context.fileName`.
    - **Scope:** Provides context relevant to the projects you are currently
      working on.

3.  **Just-in-time (JIT) context files:**
    - **Location:** When a tool accesses a file or directory, the CLI
      automatically scans that directory and its ancestors up to a trusted
      root for configured context filenames, including `IMPERIO.md` and
      legacy `GEMINI.md`.
    - **Scope:** Lets the model discover highly specific instructions for
      particular components only when they are needed.

The CLI footer displays the number of loaded context files, which gives you a
quick visual cue of the active instructional context.

### Example `IMPERIO.md` file

Here is an example of what you can include in an `IMPERIO.md` file at the root of
a TypeScript project:

```markdown
# Project: My TypeScript Library

## General Instructions

- When you generate new TypeScript code, follow the existing coding style.
- Ensure all new functions and classes have JSDoc comments.
- Prefer functional programming paradigms where appropriate.

## Coding Style

- Use 2 spaces for indentation.
- Prefix interface names with `I` (for example, `IUserService`).
- Always use strict equality (`===` and `!==`).
```

## Manage context with the `/memory` command

You can interact with the loaded context files by using the `/memory` command.

- **`/memory show`**: Displays the full, concatenated content of the current
  hierarchical memory. This lets you inspect the exact instructional context
  being provided to the model.
- **`/memory reload`**: Forces a re-scan and reload of project context files, including canonical `IMPERIO.md` and legacy `GEMINI.md` files.
  from all configured locations.

## Modularize context with imports

You can break down large `IMPERIO.md` files into smaller, more manageable
components by importing content from other files using the `@file.md` syntax.
This feature supports both relative and absolute paths.

**Example `IMPERIO.md` with imports:**

```markdown
# Main IMPERIO.md file

This is the main content.

@./components/instructions.md

More content here.

@../shared/style-guide.md
```

For more details, see the [Memory Import Processor](../reference/memport.md)
documentation.

## Customize the context file name

While `IMPERIO.md` is the default filename, legacy `GEMINI.md` files are still discovered. You can configure the filename in your
`settings.json` file. To specify a different name or a list of names, use the
`context.fileName` property.

**Example `settings.json`:**

```json
{
  "context": {
    "fileName": ["AGENTS.md", "CONTEXT.md", "IMPERIO.md"]
  }
}
```

## Next steps

- Learn about [Ignoring files](./imperio-ignore.md) to exclude content from the
  context system.
- Explore the [Memory tool](../tools/memory.md) to save persistent memories.
- See how to use [Custom commands](./custom-commands.md) to automate common
  prompts.
