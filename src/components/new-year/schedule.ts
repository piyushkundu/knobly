export const midnight = Date.parse('2027-01-01T00:00:00+05:30');
export const end = Date.parse('2027-01-02T00:00:00+05:30');
export const key = 'knobly-2027-last';
const hour = 3600000;

export function eligible(now: number, previous = 0) {
    return now >= midnight && now < end &&
        !(previous >= midnight && previous <= now && now - previous < hour);
}

export function previewTheme(dev: boolean, hostname: string, query: string) {
    if (!dev || !['localhost', '127.0.0.1', '[::1]'].includes(hostname)) return null;
    return new URLSearchParams(query).get('ny') || null;
}

// Try the browser profile first, then a short-lived cookie or a tab-only timestamp.
export function lastShown() {
    try { return Number(window.localStorage.getItem(key)); } catch {}
    try {
        const entry = document.cookie.split('; ').find(x => x.startsWith(key + '='));
        if (entry) return Number(entry.split('=')[1]);
    } catch {}
    try { return Number(window.sessionStorage.getItem(key)); } catch { return 0; }
}

export function remember(now: number) {
    try { window.localStorage.setItem(key, String(now)); return; } catch {}
    try {
        document.cookie = key + '=' + now + '; Max-Age=3600; Path=/; SameSite=Lax';
        if (lastShown() === now) return;
    } catch {}
    try { window.sessionStorage.setItem(key, String(now)); } catch {}
}
