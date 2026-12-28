'use client';

import Link from 'next/link';

export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return <main className="kl-error">
        <div>
            <p role="alert">This page couldn’t open.</p>
            <p>Check your connection and try again.</p>
            <button onClick={reset}>Try again</button>
            <Link href="/">Back to home</Link>
        </div>
    </main>;
}
