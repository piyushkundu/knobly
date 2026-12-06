'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './KnoblyMascot.module.css';

const atlasUrl = '/knobly/mascot.webp';
const invitation = 'Need help finding a lesson, test, or notes? Click to chat.';

// Each row of the render sheet contains ten 192 × 192 frames.
const tracks = {
    entrance: { first: 0, count: 74, seconds: 3.06 },
    retreat: { first: 74, count: 33, seconds: 1.35 },
    peek: { first: 107, count: 96, seconds: 4 },
    reveal: { first: 203, count: 29, seconds: 1.18 },
};
type Motion = keyof typeof tracks;
type Stage = Motion | 'loading' | 'idle' | 'offer' | 'fallback';

const idleFrame = tracks.retreat.first;
const fps = 24;
const frameSize = 118;
const dock = 62;
const pixelsPerUnit = frameSize / 2.96;
const peekOffset = dock + .28 * pixelsPerUnit;

function ease(start: number, end: number, time: number) {
    const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
}

export default function KnoblyMascot({ page, open, onOpen }: {
    page: string;
    open: boolean;
    onOpen: () => void;
}) {
    const [stage, setStage] = useState<Stage>('loading');
    const [waving, setWaving] = useState(false);
    const sprite = useRef<HTMLSpanElement>(null);
    const activate = useRef(onOpen);
    const greetedPage = useRef<string | null>(null);

    useEffect(() => {
        if (open) return;

        let disposed = false;
        let frame = 0;
        let timer: ReturnType<typeof setTimeout>;
        let current: Stage = 'loading';
        let offset = 0;
        let imageAvailable = false;
        let reducedMotion = false;
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');

        function show(next: Stage) {
            current = next;
            setStage(next);
        }

        function draw(index: number, x: number) {
            offset = x;
            if (!sprite.current) return;
            const column = index % 10;
            const row = Math.floor(index / 10);
            sprite.current.style.backgroundPosition = `${-column * frameSize}px ${-row * frameSize}px`;
            sprite.current.style.transform = `translateX(${x}px)`;
        }

        function waitAtDock() {
            draw(idleFrame, 0);
            setWaving(false);
            show('idle');
            if (!reducedMotion) timer = setTimeout(() => animate('retreat'), 10000);
        }

        function showOffer() {
            draw(idleFrame, 0);
            setWaving(false);
            show('offer');
            timer = setTimeout(() => {
                if (reducedMotion) waitAtDock();
                else animate('retreat');
            }, 5000);
        }

        function animate(motion: Motion) {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
            const from = offset;
            const start = performance.now();
            const track = tracks[motion];
            show(motion);

            function tick(now: number) {
                const elapsed = (now - start) / 1000;
                const time = motion === 'peek' ? elapsed % track.seconds : Math.min(elapsed, track.seconds);
                let position = peekOffset;
                if (motion === 'entrance') {
                    position = (dock + 1.65 * pixelsPerUnit) * (1 - ease(0, 1.46, time));
                    const waveTime = time - 1.54;
                    setWaving(waveTime > .19 && waveTime < 1.24);
                } else if (motion === 'retreat') {
                    position *= ease(0, track.seconds, time);
                } else if (motion === 'peek') {
                    position += Math.sin(time * Math.PI / 2) * 1.4;
                } else {
                    position = from * (1 - ease(0, track.seconds, time));
                }
                draw(track.first + Math.min(track.count - 1, Math.floor(time * fps)), position);
                if (elapsed < track.seconds || motion === 'peek') frame = requestAnimationFrame(tick);
                else if (motion === 'entrance') waitAtDock();
                else if (motion === 'retreat') animate('peek');
                else showOffer();
            }

            tick(start);
        }

        function start() {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
            reducedMotion = media.matches;
            if (!imageAvailable) return;
            if (reducedMotion) {
                greetedPage.current = page;
                waitAtDock();
            } else if (greetedPage.current === page) {
                setWaving(false);
                animate('peek');
            } else {
                greetedPage.current = page;
                animate('entrance');
            }
        }

        activate.current = () => {
            if (current === 'offer' || current === 'reveal' || current === 'fallback' || current === 'loading') {
                clearTimeout(timer);
                onOpen();
                return;
            }
            if (current === 'entrance' && offset > peekOffset * 1.25) return;
            setWaving(false);
            if (reducedMotion || offset < 2) {
                cancelAnimationFrame(frame);
                clearTimeout(timer);
                showOffer();
            } else {
                animate('reveal');
            }
        };

        show('loading');
        const image = new Image();
        image.src = atlasUrl;
        image.decode().then(() => {
            if (disposed) return;
            imageAvailable = true;
            start();
        }, () => {
            if (!disposed) show('fallback');
        });
        media.addEventListener('change', start);
        return () => {
            disposed = true;
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            media.removeEventListener('change', start);
        };
    }, [page, open, onOpen]);

    if (open) return null;
    const peeking = stage === 'peek';
    const loaded = stage !== 'loading' && stage !== 'fallback';
    const opensChat = stage === 'offer' || stage === 'reveal' || !loaded;

    return (
        <div className={styles.mascot} data-stage={stage}>
            <div className={styles.scene} aria-hidden="true" hidden={!loaded}>
                <span className={styles.sprite} ref={sprite} />
            </div>
            <span className={styles.greeting} hidden={!waving} aria-hidden="true">Hi!</span>
            <div className={styles.invitation} role="status">{stage === 'offer' ? invitation : ''}</div>
            <button
                className={styles.launcher}
                type="button"
                aria-label={opensChat ? 'Ask Knobly' : 'Show Knobly'}
                onClick={() => activate.current()}
                data-peeking={peeking}
                data-loaded={loaded}
            >
                {!peeking && <span className={styles.label}>{opensChat ? 'Ask Knobly' : 'Show Knobly'}</span>}
            </button>
        </div>
    );
}
