'use client';

import { createContext, useContext, type ReactNode } from 'react';

type Target = { src: string; html: string };
const TargetContext = createContext<Target | null>(null);

export function TaskTargetProvider({ target, children }: { target: Target | null; children: ReactNode }) {
    return <TargetContext.Provider value={target}>{children}</TargetContext.Provider>;
}

// Mounting a second view (e.g. fullscreen) must not navigate to the example again.
export default function TaskTargetFrame({ src, title, className, sandbox }: {
    src: string;
    title: string;
    className?: string;
    sandbox?: string;
}) {
    const target = useContext(TargetContext);
    if (target?.src !== src || !target.html) {
        return <div role="status" className="p-4 text-sm text-slate-800 bg-white">
            Unable to show the reference here.{' '}
            <a className="underline" href={src} target="_blank" rel="noopener noreferrer">Open target in a new tab</a>
        </div>;
    }
    return <iframe srcDoc={target.html} title={title} className={className}
        sandbox={sandbox ?? 'allow-scripts allow-forms'} referrerPolicy="no-referrer" />;
}
