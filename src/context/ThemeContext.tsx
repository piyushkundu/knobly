'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export const accents = ['Blue', 'Teal', 'Violet', 'Rose', 'Amber'] as const;
type Accent = typeof accents[number];
interface ThemeContextType {
    mode: ThemeMode;
    setMode: (mode: ThemeMode) => void;
    isDark: boolean;
    toggleTheme: () => void;
    wallpaper: string;
    setWallpaper: (w: string) => void;
    accent: Accent;
    setAccent: (accent: Accent) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [mode, setMode] = useState<ThemeMode>('system');
    const [darkSystem, setDarkSystem] = useState(false);
    const [wallpaper, setWallpaper] = useState('default');
    const [accent, setAccent] = useState<Accent>('Blue');
    const [ready, setReady] = useState(false);
    const isDark = mode === 'system' ? darkSystem : mode === 'dark';

    useEffect(() => {
        const query = window.matchMedia('(prefers-color-scheme: dark)');
        const update = () => setDarkSystem(query.matches);
        query.addEventListener('change', update);
        const frame = window.requestAnimationFrame(() => {
            update();
            try {
                const saved = localStorage.getItem('knobly-theme-mode') || localStorage.getItem('knobly-theme');
                if (saved === 'light' || saved === 'dark' || saved === 'system') setMode(saved);
                const color = localStorage.getItem('knobly-accent');
                setAccent(accents.find(name => name === color) || 'Blue');
                const wallpaper = localStorage.getItem('knobly-wallpaper');
                if (wallpaper && /^[a-z]+$/.test(wallpaper)) setWallpaper(wallpaper);
            } catch { /* Keep preferences in memory if storage is unavailable. */ }
            setReady(true);
        });
        return () => {
            window.cancelAnimationFrame(frame);
            query.removeEventListener('change', update);
        };
    }, []);

    useEffect(() => {
        if (!ready) return;
        document.documentElement.classList.toggle('dark', isDark);
        document.body.classList.toggle('light-mode', !isDark);
        document.documentElement.dataset.accent = accent;
        const body = document.body;
        body.className = body.className.replace(/wallpaper-\S+/g, '').trim();
        body.classList.add('wallpaper-' + wallpaper);
        try {
            // Some labs still read the effective light/dark value directly.
            localStorage.setItem('knobly-theme', isDark ? 'dark' : 'light');
            localStorage.setItem('knobly-theme-mode', mode);
            localStorage.setItem('knobly-wallpaper', wallpaper);
            localStorage.setItem('knobly-accent', accent);
        } catch { /* The current page can still switch themes. */ }
    }, [ready, isDark, mode, accent, wallpaper]);

    const toggleTheme = () => setMode(isDark ? 'light' : 'dark');
    return <ThemeContext.Provider value={{ isDark, toggleTheme, mode, setMode, wallpaper, setWallpaper, accent, setAccent }}>
        {children}
    </ThemeContext.Provider>;
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within ThemeProvider');
    return context;
}
