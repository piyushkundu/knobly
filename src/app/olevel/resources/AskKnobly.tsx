'use client';

import Image from 'next/image';
import styles from './study.module.css';

export default function AskKnobly() {
  return (
    <button type="button" className={styles.ask} data-knobly-toggle
      aria-label="Ask Knobly AI" title="Ask Knobly AI"
      onClick={() => window.dispatchEvent(new Event('toggle-knobly-ai'))}>
      <Image src="/knobly/portrait.webp" width={32} height={32} alt="" unoptimized />
      <span>Ask Knobly</span>
    </button>
  );
}
