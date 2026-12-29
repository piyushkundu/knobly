import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, CodeXml, Files, Monitor } from 'lucide-react';
import { metadataFor } from '@/lib/seo';

export const metadata = metadataFor('/olevel/resources');

const modules = [
  {
    code: 'M1-R5',
    title: 'IT Tools & Network Basics',
    icon: Monitor,
    tone: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    links: [
      { title: 'IT Tools mock tests & papers', source: 'O Level Online Exam', href: 'https://olevelexam.com/it-tools-and-network-basics' },
      { title: 'Hindi practice sets', source: 'Examjila', href: 'https://examjila.in/online-test/question-set/1010221/it-tools-network-basics-m1-r5-/1' },
      { title: 'Timed quiz in Hindi & English', source: 'CCC WiFi Study', href: 'https://cccwifistudy.com/o-level-m1-r5-it-tools-and-network-basics-test-quiz/' },
      { title: '50 IT questions with answers', source: 'InterviewBit', href: 'https://www.interviewbit.com/information-technology-mcq/' },
      { title: 'Computer networks by topic', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/computer-network-questions-answers/' },
    ],
  },
  {
    code: 'M2-R5',
    title: 'Web Designing & Publishing',
    icon: CodeXml,
    tone: 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
    links: [
      { title: 'Web Design mock tests & papers', source: 'O Level Online Exam', href: 'https://olevelexam.com/web-designing-and-publishing' },
      { title: 'Hindi practice sets', source: 'Examjila', href: 'https://examjila.in/online-test/question-set/1010222/web-designing-publishing-m2-r5-/1' },
      { title: 'HTML questions by topic', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/1000-html-questions-answers/' },
      { title: 'Web technology MCQs', source: 'Sanfoundry', href: 'https://www.sanfoundry.com/1000-web-technology-questions-answers/' },
      { title: '30-question Web Design quiz', source: 'ProProfs', href: 'https://www.proprofs.com/quiz-school/story.php?title=web-design-quiz_230d' },
      { title: 'Web Design MCQ sets with answers', source: 'Scribd · Downloads may require sign-in', href: 'https://www.scribd.com/document/414117403/Web-MCQS' },
    ],
  },
];

export default function StudyLinks() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-28 pt-5 text-slate-950 sm:px-8 sm:pt-9 dark:bg-slate-950 dark:text-slate-50">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue-700 hover:underline dark:text-blue-300">
          <ArrowLeft size={18} aria-hidden /> Back to Knobly
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">O Level Study Links</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">Choose a paper or practice set. Each resource opens in a new tab.</p>

        <a href="https://olevelexam.com/o-level-previous-year-papers" target="_blank" rel="noopener noreferrer"
          className="my-6 flex items-center gap-4 rounded-2xl bg-linear-to-r from-blue-800 to-blue-600 p-5 text-white shadow-sm hover:from-blue-900 focus-visible:outline-offset-4 sm:p-7">
          <Files size={38} className="hidden shrink-0 sm:block" aria-hidden />
          <div className="flex-1">
            <span className="text-xs font-bold uppercase tracking-widest">M1 – M4 · O Level Online Exam</span>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">Previous year papers</h2>
            <p className="mt-1 text-sm">IT Tools, Web Design, Python and IoT</p>
          </div>
          <ArrowUpRight size={24} aria-hidden />
        </a>

        <div className="grid items-start gap-6 md:grid-cols-2">
          {modules.map(({ code, title, icon: Icon, tone, links }) => (
            <section key={code} aria-labelledby={code} className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <header className="flex items-center gap-3 p-5">
                <span className={`rounded-xl p-3 ${tone}`}><Icon size={22} aria-hidden /></span>
                <div>
                  <span className="text-xs font-bold tracking-wider text-slate-600 dark:text-slate-300">{code}</span>
                  <h2 id={code} className="text-lg font-bold leading-tight">{title}</h2>
                </div>
              </header>
              <ul className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {links.map(link => (
                  <li key={link.href}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-3 rounded-xl px-5 py-4 hover:bg-blue-50 focus-visible:outline-offset-[-3px] dark:hover:bg-slate-800">
                      <div>
                        <span className="block font-semibold group-hover:underline">
                          <span className="sr-only">{code} </span>{link.title}
                        </span>
                        <span className="block text-sm text-slate-600 dark:text-slate-300">{link.source}</span>
                      </div>
                      <ArrowUpRight size={19} className="shrink-0 text-blue-600 dark:text-blue-300" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
