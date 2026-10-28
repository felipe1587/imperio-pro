# Ignoring files

This document explains Imperio Pro's ignore-file feature. The `.imperio-proignore`
filename is retained for compatibility with existing workspaces.

Imperio Pro includes the ability to automatically ignore files, similar to
`.gitignore` (used by Git) and `.aiexclude` (used by Gemini Code Assist). Adding
paths to your `.imperio-proignore` file will exclude them from tools that support
this feature, although they will still be visible to other services (such as
Git).

## How it works

When you add a path to your `.imperio-proignore` file, tools that respect this file
will exclude matching files and directories from their operations. For example,
when you use the `@` command to share files, any paths in your `.imperio-proignore`
file will be automatically excluded.

For the most part, `.imperio-proignore` follows the conventions of `.gitignore`
files:

- Blank lines and lines starting with `#` are ignored.
- Standard glob patterns are supported (such as `*`, `?`, and `[]`).
- Putting a `/` at the end will only match directories.
- Putting a `/` at the beginning anchors the path relative to the
  `.imperio-proignore` file.
- `!` negates a pattern.

You can update your `.imperio-proignore` file at any time. To apply the changes, you
must restart your Imperio Pro session.

## How to use `.imperio-proignore`

To enable `.imperio-proignore`:

1. Create a file named `.imperio-proignore` in the root of your project directory.

To add a file or directory to `.imperio-proignore`:

1. Open your `.imperio-proignore` file.
2. Add the path or file you want to ignore, for example: `/archive/` or
   `apikeys.txt`.

### `.imperio-proignore` examples

You can use `.imperio-proignore` to ignore directories and files:

```
# Exclude your /packages/ directory and all subdirectories
/packages/

# Exclude your apikeys.txt file
apikeys.txt
```

You can use wildcards in your `.imperio-proignore` file with `*`:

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

To remove paths from your `.imperio-proignore` file, delete the relevant lines.
