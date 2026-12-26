import type { KnoblyApp } from '@/types/app';

export type Layout = 'grid' | 'compact' | 'list';
export type LauncherPrefs = {
    layout: Layout;
    pinned: string[];
    order: Record<string, string[]>;
};

export function readPreferences(raw: string | null): LauncherPrefs {
    const prefs: LauncherPrefs = { layout: 'grid', pinned: [], order: {} };
    const ids = (items: unknown) => Array.isArray(items)
        ? Array.from(new Set(items.filter((item): item is string => typeof item === 'string'))) : [];
    try {
        const data = JSON.parse(raw || '{}');
        if (data.layout === 'list' || data.layout === 'compact') prefs.layout = data.layout;
        prefs.pinned = ids(data.pinned);
        for (const key of ['Main', 'OLevel', 'CCC', 'Favourites', 'apps', 'it', 'web']) {
            if (data.order?.[key]) prefs.order[key] = ids(data.order[key]);
        }
    } catch { /* Ignore malformed settings from old sessions. */ }
    return prefs;
}

export function orderApps(apps: KnoblyApp[], prefs: LauncherPrefs, section: string, alphabetical: boolean) {
    const order = prefs.order[section] || [];
    const rank = (id: string, list: string[]) => {
        const i = list.indexOf(id);
        return i < 0 ? Infinity : i;
    };
    return [...apps].sort((a, b) => {
        const left = rank(a.id, prefs.pinned);
        const right = rank(b.id, prefs.pinned);
        if (left !== right) return left - right;
        return alphabetical ? a.name.localeCompare(b.name) : rank(a.id, order) - rank(b.id, order) || 0;
    });
}

// Reorder only the visible slots, preserving hidden pins and other categories.
export function moveApp(prefs: LauncherPrefs, section: string, visible: string[], from: string, to: string) {
    const pinned = prefs.pinned.includes(from);
    if (from === to || pinned !== prefs.pinned.includes(to)) return prefs;
    const group = visible.filter(id => prefs.pinned.includes(id) === pinned);
    const start = group.indexOf(from), end = group.indexOf(to);
    if (start < 0 || end < 0) return prefs;
    const arranged = [...group];
    arranged.splice(start, 1);
    arranged.splice(end, 0, from);
    const current = pinned ? prefs.pinned : prefs.order[section] || [];
    const slots = [...new Set([...current, ...group])];
    let index = 0;
    const updated = slots.map(id => group.includes(id) ? arranged[index++] : id);
    return pinned ? { ...prefs, pinned: updated } : { ...prefs, order: { ...prefs.order, [section]: updated } };
}
