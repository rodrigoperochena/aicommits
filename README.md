# @taksumaq/aicommits

[![npm version](https://img.shields.io/npm/v/%40taksumaq%2Faicommits?color=blue)](https://www.npmjs.com/package/@taksumaq/aicommits)

**Tiny AI-powered Git commit assistant**
Generates commit messages (and explanations) for your **staged changes** using the DeepSeek API.

Choose which staged changes belong in a commit. `aicommits` asks DeepSeek to suggest a [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) message for those changes. Review it, edit it, or cancel before Git creates the commit.

You can also ask for an explanation of the staged changes without committing them.

## Install

You’ll need Git, Node.js 18 or later, npm, and a [DeepSeek API key](https://platform.deepseek.com/api_keys).

```bash
npm install --global @taksumaq/aicommits
```

The commands `aicommits`, `aicommit`, `aicmt`, and `aic` all run the same CLI.

## Configure DeepSeek

The CLI reads `DEEPSEEK_API_KEY` from your environment first. If you already have it set, you can skip this step.

To save a key for future sessions, replace `YOUR_API_KEY` with your key and run the following command. Your shell may record the command in its history.

```bash
aicommits config set DEEPSEEK_API_KEY=YOUR_API_KEY
```

The key is stored in plain text in `~/.config/aicommits/config.json`, or in `$XDG_CONFIG_HOME/aicommits/config.json` if `XDG_CONFIG_HOME` is set. Run `aicommits config path` to see the location.

> **What gets sent to DeepSeek?** Generating a message or an explanation sends a staged Git diff, including file paths, changed lines, and surrounding context. Review it with `git diff --cached` before using the CLI. Keep secrets and code you cannot share out of the request. Cancelling after a suggestion appears prevents the commit, but the API request has already been made.

## Create a commit

Run the CLI from the root of your Git repository. This example stages a README edit and starts the CLI.

```bash
git add README.md
aicommits
```

1. Use the arrow keys to move, **Space** to select files, and **Enter** to confirm.
2. Review the suggested message. Choose **Use this message and commit**, **Edit message before committing**, or **Cancel**.
3. If you edit, enter the full replacement message. Type `/done` on its own line to finish or `/cancel` to discard the edit.

For a change to the setup instructions, you might see a suggestion like this.

```text
docs: explain how to configure a DeepSeek API key
```

Only the staged changes in the selected files go into the commit. If you staged part of a file, the rest stays unstaged. Other staged files stay staged, and the CLI offers to help you create another commit.

## Explain staged changes

```bash
aicommits explain
```

Select the files you want to understand and press **Enter**. **Pressing Enter with no files selected sends all staged changes to DeepSeek.** This command prints an explanation without creating a commit.

## Update

Check your installed version with `aicommits --version`. Use the following command to install the latest release from npm.

```bash
npm install --global @taksumaq/aicommits@latest
```

[Release notes](https://github.com/rodrigoperochena/aicommits/releases) · [Report an issue](https://github.com/rodrigoperochena/aicommits/issues)

## License

MIT
