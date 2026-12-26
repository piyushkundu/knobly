'use client';

import { useEffect, type ReactNode } from 'react';

// The site already loads Phosphor Web. Keep a local SVG visible until each
// font is actually ready, including when the browser is offline.
export function IconFonts() {
    useEffect(() => {
        const fonts = document.fonts;
        const root = document.documentElement;
        const update = () => {
            const ready: string[] = [];
            fonts.forEach(face => {
                if (face.status !== 'loaded') return;
                const name = face.family.replace(/['"]/g, '').toLowerCase();
                if (name === 'phosphor') ready.push('regular');
                if (name.startsWith('phosphor-')) ready.push(name.slice(9));
            });
            root.dataset.phosphor = ready.join(' ');
        };
        update();
        fonts.addEventListener('loadingdone', update);
        window.addEventListener('load', update);
        return () => {
            fonts.removeEventListener('loadingdone', update);
            window.removeEventListener('load', update);
        };
    }, []);
    return null;
}

type Weight = 'regular' | 'fill' | 'light' | 'duotone';
export function Glyph({ name, weight = 'regular', children }: {
    name: string; weight?: Weight; children: ReactNode;
}) {
    const prefix = weight === 'regular' ? 'ph' : 'ph-' + weight;
    return <span className="kd-glyph" data-weight={weight} aria-hidden>
        <i className={prefix + ' ph-' + name} />
        {children}
    </span>;
}
