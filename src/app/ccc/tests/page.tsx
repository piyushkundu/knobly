'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { CCC_CHAPTER_TESTS, CCC_MOCK_TESTS } from '@/lib/ccc-catalog';
import Link from 'next/link';
import { ArrowLeft, Home, Play } from 'lucide-react';

interface CccTest { id: string; title: string; questions: { text: string; options: string[]; correct_answer: number }[]; }

export default function CccTests() {
    const [tests, setTests] = useState<CccTest[]>([]);

    useEffect(() => {
        let mounted = true;
        const fetchTests = async () => {
            try {
                const q = query(collection(db, 'tests'), where('category', '==', 'CCC'));
                const snap = await getDocs(q);
                if (!mounted) return;
                setTests(snap.docs.map(d => ({ id: d.id, ...d.data() } as CccTest)));
            } catch {
                // Silently ignore Firestore errors
            }
        };
        fetchTests();
        return () => { mounted = false; };
    }, []);

    return (
        <div className="wallpaper-default min-h-screen">
            <header className="sticky top-0 z-20 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-white/5">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/ccc" className="text-gray-400 hover:text-white"><ArrowLeft size={20} /></Link>
                        <h1 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-gaming)' }}>CCC TESTS</h1>
                    </div>
                    <Link href="/" className="text-gray-400 hover:text-white"><Home size={18} /></Link>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-4 py-6">
                <section className="glass-card mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
                    <div>
                        <h2 className="font-semibold text-white">NIELIT CCC practice tests</h2>
                        <p className="mt-1 text-xs text-gray-300">{CCC_CHAPTER_TESTS.length} chapter tests and {CCC_MOCK_TESTS.length} full mock tests in English and Hindi.</p>
                    </div>
                    <Link href="/dashboard?subject=ccc#tests" className="flex items-center gap-2 rounded-xl bg-yellow-500 px-4 py-2 text-xs font-bold text-black hover:bg-yellow-400">
                        <Play size={14} aria-hidden="true"/> View CCC tests
                    </Link>
                </section>
                {tests.length > 0 && (
                    <div className="grid gap-3">
                        {tests.map(test => (
                            <div key={test.id} className="glass-card rounded-2xl p-4 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                                        <i className="ph-bold ph-certificate text-lg text-yellow-400" />
                                    </div>
                                    <div>
                                        <h3 id="testtitle" className="font-semibold text-white text-sm">{test.title}</h3>
                                        <span className="text-[9px] text-gray-400">{test.questions?.length || 0} questions</span>
                                    </div>
                                </div>
                                <Link href={`/test/${test.id}`}
                                    className="px-4 py-2 rounded-xl bg-yellow-500 text-black text-xs font-bold hover:bg-yellow-400 active:scale-95 transition-all flex items-center gap-1">
                                    <Play size={12} /> Start
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
