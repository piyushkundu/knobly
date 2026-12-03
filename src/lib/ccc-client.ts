import type { User } from 'firebase/auth';

export async function cccExamRequest<T>(
    user: Pick<User, 'getIdToken'>,
    request: URLSearchParams | Record<string, unknown>,
): Promise<T> {
    const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
    const endpoint = '/api/ccc/exam';
    const response = request instanceof URLSearchParams
        ? await fetch(`${endpoint}?${request}`, { headers })
        : await fetch(endpoint, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'The CCC test service is unavailable.');
    return data as T;
}
