/**
 * omp-theme-cycle — cycle the oh-my-pi (omp) TUI theme.
 *
 * Shortcuts are configurable in ~/.omp/agent/keybindings.yml under these
 * custom action ids (defaults shown):
 *
 *   app.theme.cycle: Alt+T
 *   app.theme.cycleBackward: Alt+Shift+T
 *
 * Each action accepts one chord or a list of chords; [] disables it.
 *
 * omp has no built-in theme-cycle keybinding action, so this extension registers
 * the shortcuts and writes the chosen theme to the persisted `theme.dark` /
 * `theme.light` setting slot for the current terminal background.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { getAgentDir, getCurrentThemeName, getTerminalAppearance, settings } from "@oh-my-pi/pi-coding-agent";
import { cfgThemeDark, cfgThemeLight } from "@oh-my-pi/pi-coding-agent/modes/settings";

const ACTION_NEXT = "app.theme.cycle";
const ACTION_PREV = "app.theme.cycleBackward";
const DEFAULT_NEXT = "alt+t";
const DEFAULT_PREV = "alt+shift+t";

function parseYaml(text: string): unknown {
	const bun: unknown = Reflect.get(globalThis, "Bun");
	if (typeof bun !== "object" || bun === null) return undefined;
	const yaml: unknown = Reflect.get(bun, "YAML");
	if (typeof yaml !== "object" || yaml === null) return undefined;
	const parse: unknown = Reflect.get(yaml, "parse");
	if (typeof parse !== "function") return undefined;
	return Reflect.apply(parse, yaml, [text]);
}

function readKeybindingsConfig(): Record<string, unknown> | undefined {
	const dir = getAgentDir();
	for (const name of ["keybindings.yml", "keybindings.yaml", "keybindings.json"]) {
		try {
			const text = fs.readFileSync(path.join(dir, name), "utf8");
			const parsed = parseYaml(text);
			if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
				return parsed as Record<string, unknown>;
			}
		} catch {
			// Missing/unreadable file: try the next candidate; no file means defaults.
		}
	}
	return undefined;
}

/** Chords configured for `action`; falls back to `fallback`; [] in the file disables it. */
function configuredKeys(
	bindings: Record<string, unknown> | undefined,
	action: string,
	fallback: string,
): string[] {
	const value = bindings?.[action];
	if (value === undefined) return [fallback];
	if (typeof value === "string") {
		const chord = value.trim();
		return chord ? [chord] : [];
	}
	if (Array.isArray(value)) {
		return value
			.filter((chord): chord is string => typeof chord === "string" && chord.trim().length > 0)
			.map(chord => chord.trim());
	}
	return [fallback];
}

async function cycleTheme(ctx: ExtensionContext, step: number): Promise<void> {
	const themes = (await ctx.ui.getAllThemes()).map(t => t.name);
	if (themes.length === 0) return;

	const current = getCurrentThemeName();
	const index = current === undefined ? -1 : themes.indexOf(current);
	const next = themes[(index + step + themes.length) % themes.length];

	// Writing the setting both persists to config.yml and drives the theme's
	// setting effect (setThemeSlot), which repaints live and keeps auto mode on.
	const slot = getTerminalAppearance() === "light" ? "light" : "dark";
	const handle = slot === "light" ? cfgThemeLight : cfgThemeDark;
	handle.set(settings, next);
	await settings.flush();

	// If another settings layer (e.g. project config) overrides the global
	// value, the write above would not change the effective theme; fall back
	// to a runtime switch so the shortcut always has a visible effect.
	if (handle.get(settings) !== next) {
		const result = await ctx.ui.setTheme(next);
		if (!result.success) {
			ctx.ui.notify(`Theme switch failed: ${result.error ?? next}`, "error");
			return;
		}
	}

	ctx.ui.notify(`Theme: ${next}`, "info");
}

export default function themeCycle(pi: ExtensionAPI): void {
	const bindings = readKeybindingsConfig();
	for (const chord of configuredKeys(bindings, ACTION_NEXT, DEFAULT_NEXT)) {
		pi.registerShortcut(chord, {
			description: "Cycle to the next theme",
			handler: ctx => cycleTheme(ctx, 1),
		});
	}
	for (const chord of configuredKeys(bindings, ACTION_PREV, DEFAULT_PREV)) {
		pi.registerShortcut(chord, {
			description: "Cycle to the previous theme",
			handler: ctx => cycleTheme(ctx, -1),
		});
	}
}
