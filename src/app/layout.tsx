import type { Metadata } from "next";
import { absolute, metadataFor, origin, siteName } from '@/lib/seo';
import "./globals.css";
import "./interactions.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import './study-experience.css';
import './experience.css';
import StudyExperience from '@/components/apps/StudyExperience';
import StudentSync from '@/components/apps/StudentSync';
import StudyTracker from '@/components/apps/StudyTracker';
import KnoblyAI from "@/components/ai/KnoblyAI";
import FirestoreErrorGuard from "@/components/FirestoreErrorGuard";
import AnalyticsChoice from '@/components/AnalyticsChoice';
import NewYearGate from '@/components/new-year/NewYearGate';

export const metadata: Metadata = {
  ...metadataFor('/'),
  metadataBase: new URL(origin),
  applicationName: siteName,
  publisher: siteName,
  category: 'education',
  icons: { icon: '/favicon.svg', apple: '/knobly/app-192.png' },
  manifest: '/manifest.json',
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

const siteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: siteName,
  alternateName: 'Knobly',
  url: absolute('/'),
  inLanguage: ['en-IN', 'hi-IN'],
  publisher: { '@type': 'Organization', name: siteName, url: absolute('/') },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteSchema) }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var mode = localStorage.getItem('knobly-theme-mode') || localStorage.getItem('knobly-theme') || 'system';
                  document.documentElement.classList.toggle('dark', mode === 'dark' ||
                    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches));
                } catch(e) {}
              })();
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@700&display=swap" rel="stylesheet" />
        <script src="https://unpkg.com/@phosphor-icons/web" defer></script>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.35.0/dist/tabler-icons.min.css" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css" />
        {/* Google Analytics */}
        {process.env.NODE_ENV === 'production' && process.env.KNOBLY_LOCAL_PREVIEW !== '1' && <AnalyticsChoice />}
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <AuthProvider>
            <FirestoreErrorGuard />
            <StudentSync />
            <StudyTracker />
            <StudyExperience />
            {children}
            <KnoblyAI />
            <NewYearGate />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
