import type { User } from 'firebase/auth';

export async function cccExamRequest<T>(
    user: Pick<User, 'getIdToken'>,
    request: URLSearchParams | Record<string, unknown>,
): Promise<T> {
    const endpoint = '/api/ccc/exam';
    async function send(forceRefresh = false) {
        const headers = { Authorization: `Bearer ${await user.getIdToken(forceRefresh)}` };
        return request instanceof URLSearchParams
            ? fetch(`${endpoint}?${request}`, { headers, cache: 'no-store' })
            : fetch(endpoint, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(request),
        });
    }
    let response = await send();
    if (response.status === 401) response = await send(true);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'The CCC test service is unavailable.');
    return data as T;
}
