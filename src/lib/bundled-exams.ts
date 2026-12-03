import { CCC_TESTS, getCccTest } from './ccc-catalog';
import { IT_TOOLS_MOCKS, getItToolsMock } from './it-tools-mocks';

export const BUNDLED_EXAMS = [...CCC_TESTS, ...IT_TOOLS_MOCKS];

export function getBundledExam(id: string) {
    return getCccTest(id) ?? getItToolsMock(id);
}
