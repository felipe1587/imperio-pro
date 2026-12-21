# Ignoring files

This document explains Imperio Pro's ignore-file feature. `.imperioignore` is
the canonical filename; `.geminiignore` remains readable for existing workspaces.

Imperio Pro includes the ability to automatically ignore files, similar to
`.gitignore` (used by Git) and `.aiexclude` (used by Gemini Code Assist). Adding
paths to your `.imperioignore` file will exclude them from tools that support
this feature, although they will still be visible to other services (such as
Git).

## How it works

When you add a path to your `.imperioignore` file, tools that respect this
file will exclude matching files and directories from their operations. For
example, when you use the `@` command to share files, any paths in your
`.imperioignore` file will be automatically excluded. During the migration,
patterns from a legacy `.geminiignore` file in the same directory are also
honored, so nothing previously ignored becomes visible.

For the most part, `.imperioignore` follows the conventions of `.gitignore`
files:

- Blank lines and lines starting with `#` are ignored.
- Standard glob patterns are supported (such as `*`, `?`, and `[]`).
- Putting a `/` at the end will only match directories.
- Putting a `/` at the beginning anchors the path relative to the
  `.imperioignore` file.
- `!` negates a pattern.

You can update your `.imperioignore` file at any time. To apply the changes,
you must restart your Imperio Pro session.

## How to use `.imperioignore`

To enable `.imperioignore`:

1. Create a file named `.imperioignore` in the root of your project directory.

To add a file or directory to `.imperioignore`:

1. Open your `.imperioignore` file.
2. Add the path or file you want to ignore, for example: `/archive/` or
   `apikeys.txt`.

### `.imperioignore` examples

You can use `.imperioignore` to ignore directories and files:

```
# Exclude your /packages/ directory and all subdirectories
/packages/

# Exclude your apikeys.txt file
apikeys.txt
```

You can use wildcards in your `.imperioignore` file with `*`:

```
# Exclude all .md files
*.md
```

Finally, you can exclude files and directories from exclusion with `!`:

```
# Exclude all .md files except README.md
*.md
!README.md
```

To remove paths from your `.imperioignore` file, delete the relevant lines.
