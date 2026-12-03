import 'server-only';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export function isCccLocalPreview(request: Request) {
    if (process.env.CCC_LOCAL_PREVIEW !== '1' || process.env.VERCEL || process.env.FIREBASE_AUTH_EMULATOR_HOST) return false;
    const { hostname } = new URL(request.url);
    return ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
}

export function getCccPreviewAuth() {
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) throw Error('Missing Firebase project ID for CCC preview.');
    const name = 'ccc-local-token-verifier';
    const app = getApps().find(existing => existing.name === name) ?? initializeApp({ projectId }, name);
    return getAuth(app);
}
