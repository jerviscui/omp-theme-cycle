# omp-theme-cycle

Cycle [oh-my-pi (omp)](https://github.com/can1357/oh-my-pi) TUI themes with configurable keyboard shortcuts.

## Features

- Cycle through all available themes (built-in + custom themes in `~/.omp/agent/themes/`).
- Configurable shortcuts with sensible defaults (`Alt+T` next, `Alt+Shift+T` previous).
- Persists the chosen theme to the `theme.dark` / `theme.light` slot matching the current terminal background, so it survives restarts.
- Applies the theme live without disabling automatic light/dark slot switching.

## Install

```bash
omp install npm:omp-theme-cycle
# or
omp plugin install omp-theme-cycle
```

Restart omp after installing.

## Usage

| Default shortcut | Action |
| --- | --- |
| `Alt+T` | Next theme |
| `Alt+Shift+T` | Previous theme |

The current theme name is shown in a notification after each switch.

## Configuration

Shortcuts are read from `~/.omp/agent/keybindings.yml` under two custom action ids:

```yaml
app.theme.cycle: Alt+T
app.theme.cycleBackward: Alt+Shift+T
```

- Each action accepts a single chord or a list of chords: `app.theme.cycle: [Alt+T, F6]`.
- Set an action to `[]` to disable it.
- If the file or the actions are missing, the defaults above are used.
- These action ids are extension-defined (omp's built-in keymap ignores them); the extension reads `keybindings.yml` at startup, so restart omp after changing them.
- `keybindings.yaml` and `keybindings.json` are also accepted.

Chords that omp reserves (for example `Ctrl+C`, `Ctrl+P`, `Shift+Tab`, `Alt+M`) are rejected by omp's shortcut registration; built-in `app.*` actions take priority on conflicting chords.

## Compatibility

omp-only. It uses omp's theme/settings APIs (`@oh-my-pi/pi-coding-agent`, `ctx.ui.getAllThemes`, `modes/settings`) that base pi does not provide, so it cannot be loaded in the pi coding agent.

Tested with omp v19.7.1 on Windows. Works in interactive TUI sessions; headless/RPC modes have no theme picker.

## License

MIT
