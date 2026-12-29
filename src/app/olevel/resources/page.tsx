import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight, BookOpen, ClipboardCheck, CodeXml, Files, FileText, Globe,
  GraduationCap, House, Languages, ListChecks, Network, Timer,
} from 'lucide-react';
import { metadataFor } from '@/lib/seo';
import AskKnobly from './AskKnobly';
import styles from './study.module.css';

export const metadata = metadataFor('/olevel/resources');

const modules = [
  {
    code: 'M1-R5',
    title: 'IT Tools & Network Basics',
    art: 'desktop',
    links: [
      { icon: ClipboardCheck, title: 'IT Tools mock tests & papers', source: 'O Level Online Exam', href: 'https://olevelexam.com/it-tools-and-network-basics' },
      { icon: Languages, title: 'Hindi practice sets', source: 'Examjila', href: 'https://examjila.in/online-test/question-set/1010221/it-tools-network-basics-m1-r5-/1' },
      { icon: Timer, title: 'Timed quiz in Hindi & English', source: 'CCC WiFi Study', href: 'https://cccwifistudy.com/o-level-m1-r5-it-tools-and-network-basics-test-quiz/' },
      { icon: ListChecks, title: '50 IT questions with answers', source: 'InterviewBit', href: 'https://www.interviewbit.com/information-technology-mcq/' },
      { icon: Network, title: 'Computer networks by topic', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/computer-network-questions-answers/' },
    ],
  },
  {
    code: 'M2-R5',
    title: 'Web Designing & Publishing',
    art: 'web',
    links: [
      { icon: ClipboardCheck, title: 'Web Design mock tests & papers', source: 'O Level Online Exam', href: 'https://olevelexam.com/web-designing-and-publishing' },
      { icon: Languages, title: 'Hindi practice sets', source: 'Examjila', href: 'https://examjila.in/online-test/question-set/1010222/web-designing-publishing-m2-r5-/1' },
      { icon: CodeXml, title: 'HTML questions by topic', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/1000-html-questions-answers/' },
      { icon: Globe, title: 'Web technology MCQs', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/1000-web-technology-questions-answers/' },
      { icon: Timer, title: '30-question Web Design quiz', source: 'ProProfs', href: 'https://www.proprofs.com/quiz-school/story.php?title=web-design-quiz_230d' },
      { icon: FileText, title: 'Web Design MCQ sets with answers', source: 'Scribd · Downloads may require sign-in', href: 'https://www.scribd.com/document/414117403/Web-MCQS' },
    ],
  },
];

export default function StudyLinks() {
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.container}>
          <Link className={styles.brand} href="/" aria-label="Back to Knobly">
            <Image src="/knobly/app-192.png" width={36} height={36} alt="" unoptimized />
            KNOBLY
          </Link>
          <nav aria-label="Study navigation">
            <Link href="/"><House size={17} aria-hidden /> Home</Link>
            <Link href="/syllabus"><ListChecks size={18} aria-hidden /> Syllabus</Link>
            <Link href="/notes"><BookOpen size={17} aria-hidden /> Notes</Link>
            <AskKnobly />
          </nav>
        </div>
      </header>

      <main className={styles.container}>
        <div className={styles.hero}>
          <div className={styles.eyebrow}><GraduationCap size={19} aria-hidden /> NIELIT O Level</div>
          <h1>Study <span>Links</span></h1>
          <p>Find mock tests, topic-wise MCQs and Hindi practice sets.</p>
          <a href="https://olevelexam.com/o-level-previous-year-papers" target="_blank" rel="noopener noreferrer">
            <Files size={18} aria-hidden /> Previous year papers
            <span className={styles.range}>M1–M4</span><ArrowUpRight size={18} aria-hidden />
            <span className="sr-only">O Level Online Exam, opens in a new tab</span>
          </a>
        </div>

        <nav className={styles.jump} aria-label="Jump to module">
          <a href="#M1-R5">M1 · IT Tools</a>
          <a href="#M2-R5">M2 · Web Design</a>
        </nav>
        <div className={styles.grid}>
          {modules.map(({ code, title, art, links }) => (
            <section key={code} id={code} aria-labelledby={code + '-title'}>
              <header>
                <Image src={`/knobly/icons/${art}.webp`} width={50} height={50} unoptimized alt="" />
                <div>
                  <span className={styles.eyebrow}>{code}</span>
                  <h2 id={code + '-title'}>{title}</h2>
                </div>
                <span className={styles.count}>{links.length} links</span>
              </header>
              <ul>
                {links.map(({ href, title: name, source, icon: Icon }) => (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      <span className={styles.icon}><Icon size={19} aria-hidden /></span>
                      <div>
                        <span className="sr-only">{code} </span>{name}
                        <small>{source}</small>
                        <span className="sr-only">Opens in a new tab</span>
                      </div>
                      <ArrowUpRight className={styles.arrow} size={18} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
