import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Read only our published examples, never a student's draft or an arbitrary URL.
export async function readTaskTarget(src: string) {
    const match = /^\/(html-tasks|style-course)\/([\w().-]+\.html)$/.exec(src);
    if (!match) return null;
    const [, folder, file] = match;
    try {
        const path = folder === 'html-tasks'
            ? join(process.cwd(), 'public', 'html-tasks', file)
            : join(process.cwd(), 'public', 'style-course', file);
        const html = await readFile(path, 'utf8');
        // srcdoc otherwise resolves relative media and links against the compiler route.
        const document = html.replace(/(\s(?:src|href|poster)\s*=\s*["'])([^"']+)(["'])/gi,
            (attribute, prefix: string, value: string, quote: string) => {
                if (/^(?:[a-z][\w+.-]*:|\/)/i.test(value)) return attribute;
                if (value.startsWith('#')) return prefix + 'about:srcdoc' + value + quote;
                const url = new URL(value, 'https://example.invalid' + src);
                return prefix + url.pathname + url.search + url.hash + quote;
            });
        return { src, html: document };
    } catch (error) {
        console.error('Cannot load task reference', src, error);
        return null;
    }
}
