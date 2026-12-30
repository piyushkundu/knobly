import { CCC_TESTS, getCccTest } from './ccc-catalog';
import { IT_TOOLS_MOCKS, getItToolsMock } from './it-tools-mocks';
import { WEB_TESTS, getWebTest } from './web-design-tests';

export const BUNDLED_EXAMS = [...CCC_TESTS, ...IT_TOOLS_MOCKS, ...WEB_TESTS];

export function getBundledExam(id: string) {
    return getCccTest(id) ?? getItToolsMock(id) ?? getWebTest(id);
}

// Full M2 papers share question IDs with the chapter bank.
export function includeWebMocks(ids: Set<string>) {
    if (WEB_TESTS.some(test => ids.has(test.id))) {
        for (const test of WEB_TESTS) if (test.kind === 'mock') ids.add(test.id);
    }
}
