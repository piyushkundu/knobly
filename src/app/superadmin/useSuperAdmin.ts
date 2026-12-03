'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { auth, db } from '@/lib/firebase';
import { adminFetch } from '@/lib/admin-fetch';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { collection, addDoc, getDocs, getCountFromServer, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy, limit, serverTimestamp, writeBatch } from 'firebase/firestore';

export function useSuperAdmin() {
    const [user, setUser] = useState<User | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [authError, setAuthError] = useState('');
    const [authChecking, setAuthChecking] = useState(true);
    const [loadWarning, setLoadWarning] = useState('');
    const [questionsLoading, setQuestionsLoading] = useState(false);
    const questionRequest = useRef(0);
    const refreshRequest = useRef(0);
    const [stats, setStats] = useState({ users: 0, tests: 0, questions: 0, apps: 0 });
    const [tests, setTests] = useState<any[]>([]);
    const [questions, setQuestions] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [levels, setLevels] = useState<any[]>([]);
    const [badges, setBadges] = useState<any[]>([]);
    const [results, setResults] = useState<any[]>([]);
    const [resultsLoading, setResultsLoading] = useState(false);
    const [resultsError, setResultsError] = useState('');
    const resultRequest = useRef(0);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [apps, setApps] = useState<any[]>([]);
    const [videos, setVideos] = useState<any[]>([]);
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        let current = true;
        const unsubscribe = onAuthStateChanged(auth, async account => {
            setIsAdmin(false);
            setUser(account);
            if (!account) {
                setAuthChecking(false);
                return;
            }
            setAuthChecking(true);
            try {
                const profile = await getDoc(doc(db, 'profiles', account.uid));
                if (!current || auth.currentUser?.uid !== account.uid) return;
                if (profile.data()?.role === 'admin') {
                    setAuthError('');
                    setIsAdmin(true);
                } else {
                    setAuthError('This account does not have Super Admin access.');
                    await signOut(auth);
                }
            } catch {
                if (current && auth.currentUser?.uid === account.uid) setAuthError('Unable to check admin access. Please try again.');
            } finally {
                if (current && auth.currentUser?.uid === account.uid) setAuthChecking(false);
            }
        });
        return () => {
            current = false;
            unsubscribe();
        };
    }, []);

    const login = async (email: string, pass: string) => {
        setLoading(true); setAuthError('');
        try { await signInWithEmailAndPassword(auth, email, pass); }
        catch (e: any) { setAuthError(e.message); }
        setLoading(false);
    };
    const logout = async () => { await signOut(auth); };

    const refreshAll = useCallback(async () => {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        const version = ++refreshRequest.current;
        setSyncing(true);
        const [profiles, tests, levels, badges, notifications, apps, videos, questions, categories, points, accounts] = await Promise.allSettled([
            getDocs(collection(db, 'profiles')),
            getDocs(collection(db, 'exam_tests')),
            getDocs(collection(db, 'exam_levels')),
            getDocs(collection(db, 'exam_badges')),
            getDocs(collection(db, 'notifications')),
            getDocs(collection(db, 'apps')),
            getDocs(collection(db, 'videos')),
            getCountFromServer(collection(db, 'exam_questions')),
            getDocs(collection(db, 'exam_categories')),
            getDocs(collection(db, 'exam_user_state')),
            getDocs(collection(db, 'users')),
        ]);
        if (version !== refreshRequest.current || auth.currentUser?.uid !== uid) return;

        const rows = (result: typeof profiles) => result.status === 'fulfilled'
            ? result.value.docs.map(document => ({ ...document.data(), id: document.id }))
            : null;
        const profileRows: any[] | null = rows(profiles);
        const testRows = rows(tests);
        const appRows = rows(apps);
        if (profileRows) setUsers(profileRows);
        if (testRows) setTests(testRows);
        if (appRows) setApps(appRows);
        const levelRows = rows(levels);
        const badgeRows = rows(badges);
        const notificationRows = rows(notifications);
        const videoRows = rows(videos);
        const categoryRows: any[] | null = rows(categories);
        if (levelRows) setLevels(levelRows);
        if (badgeRows) setBadges(badgeRows);
        if (notificationRows) setNotifications(notificationRows);
        if (videoRows) setVideos(videoRows);
        if (categoryRows) setCategories(categoryRows.sort((a, b) => (a.order || 0) - (b.order || 0)));
        setStats(previous => ({
            users: profileRows?.length ?? previous.users,
            tests: testRows?.length ?? previous.tests,
            questions: questions.status === 'fulfilled' ? questions.value.data().count : previous.questions,
            apps: appRows?.length ?? previous.apps,
        }));
        const pointRows: any[] | null = rows(points);
        const accountRows: any[] | null = rows(accounts);
        if (profileRows && pointRows && accountRows) {
            const profilesById = new Map(profileRows.map(profile => [profile.id, profile]));
            const admins = new Set([
                ...profileRows.filter(profile => profile.role === 'admin' || profile.isAdmin).map(profile => profile.id),
                ...accountRows.filter(account => account.isAdmin === true).map(account => account.id),
            ]);
            const ranked = new Map<string, { id: string; full_name: string; email: string; total_xp: number; current_level: number; stateDocId: string | null }>();
            pointRows.forEach(row => {
                const id = row.user_id;
                const points = row.total_points || row.total_xp || 0;
                if (!id || admins.has(id) || (ranked.get(id)?.total_xp ?? -Infinity) >= points) return;
                const profile = profilesById.get(id);
                ranked.set(id, { id, full_name: profile?.full_name || profile?.email || 'Unknown', email: profile?.email || '', total_xp: points, current_level: row.current_level || 1, stateDocId: row.id });
            });
            if (pointRows.length === 0) {
                profileRows.filter(profile => !admins.has(profile.id)).forEach(profile => ranked.set(profile.id, {
                    id: profile.id, full_name: profile.full_name || profile.email || 'Unknown', email: profile.email || '', total_xp: 0, current_level: 1, stateDocId: null,
                }));
            }
            setLeaderboard([...ranked.values()].sort((a, b) => b.total_xp - a.total_xp).map((row, index) => ({ ...row, rank: index + 1 })));
        }
        const incomplete = [profiles, tests, levels, badges, notifications, apps, videos, questions, categories, points, accounts].some(result => result.status === 'rejected');
        setLoadWarning(incomplete ? 'Some workspace data could not be loaded. Use Refresh to try again.' : '');
        setSyncing(false);
    }, []);

    useEffect(() => { if (isAdmin) void refreshAll(); }, [isAdmin, refreshAll]);

    // Test CRUD
    const saveTest = async (data: any) => {
        const payload = { ...data }; delete payload.id;
        if (payload.mode !== 'LIVE') { delete payload.live_start; delete payload.live_end; }
        if (data.id) { delete payload.created_at; await updateDoc(doc(db, 'exam_tests', data.id), payload); }
        else { payload.created_at = serverTimestamp(); await addDoc(collection(db, 'exam_tests'), payload); }
        refreshAll();
    };
    const deleteTest = async (id: string) => { await deleteDoc(doc(db, 'exam_tests', id)); refreshAll(); };

    // Question CRUD
    const loadQuestions = async (testId: string) => {
        const version = ++questionRequest.current;
        setQuestionsLoading(true);
        try {
            const snapshot = await getDocs(query(collection(db, 'exam_questions'), where('test_id', '==', testId)));
            if (version === questionRequest.current) {
                setQuestions(snapshot.docs.map(document => ({ ...document.data(), id: document.id }))
                    .sort((a: any, b: any) => (a.created_at?.seconds || 0) - (b.created_at?.seconds || 0)));
            }
        } catch (error) {
            if (version === questionRequest.current) throw error;
        } finally {
            if (version === questionRequest.current) setQuestionsLoading(false);
        }
    };
    const saveQuestion = async (testId: string, data: any) => {
        try {
            const payload = { test_id: testId, question_text: data.text, question_type: data.type, marks: data.marks, difficulty: data.difficulty };
            let qId = data.id;
            
            if (qId) {
                await updateDoc(doc(db, 'exam_questions', qId), payload);
            } else { 
                const ref = await addDoc(collection(db, 'exam_questions'), { ...payload, created_at: serverTimestamp() }); 
                qId = ref.id;
            }

            if (data.type !== 'SHORT' && data.options?.length) {
                // Delete ALL old options first
                const oldOptsSnap = await getDocs(query(collection(db, 'exam_options'), where('question_id', '==', qId)));
                if (!oldOptsSnap.empty) {
                    const deleteBatch = writeBatch(db);
                    oldOptsSnap.forEach(d => deleteBatch.delete(d.ref));
                    await deleteBatch.commit();
                }

                // Re-create all options fresh with correct is_correct boolean values
                const createBatch = writeBatch(db);
                data.options.filter((o: any) => o.text).forEach((o: any) => { 
                    createBatch.set(doc(collection(db, 'exam_options')), { question_id: qId, option_text: o.text, is_correct: o.is_correct === true });
                });
                await createBatch.commit();
            }
            loadQuestions(testId);
        } catch (err) {
            console.error('[saveQuestion] ERROR:', err);
            alert('Save failed: ' + (err as any).message);
        }
    };
    const deleteQuestion = async (id: string, testId: string) => {
        try {
            const res = await adminFetch('/api/admin-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete_question', questionId: id, testId })
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error || 'Delete failed');
            await loadQuestions(testId);
        } catch (err) {
            console.error('[deleteQuestion] ERROR:', err);
            alert('Delete failed: ' + (err as any).message);
        }
    };
    const deleteAllQuestions = async (testId: string): Promise<string> => {
        if (!window.confirm('Delete ALL questions for this test? This cannot be undone.')) return 'cancelled';
        try {
            const res = await adminFetch('/api/admin-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete_all_questions', testId })
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error || 'Delete failed');
            console.log(`[deleteAllQ] Deleted ${data.deletedQ} questions, ${data.deletedO} options`);
            await loadQuestions(testId);
            return `ok:${data.deletedQ}`;
        } catch (err) {
            console.error('[deleteAllQuestions] ERROR:', err);
            alert('Failed to delete: ' + (err as any).message);
            return 'error';
        }
    };
    const setCorrectOption = async (questionId: string, correctOptionId: string) => {
        const optsSnap = await getDocs(query(collection(db, 'exam_options'), where('question_id', '==', questionId)));
        const batch = writeBatch(db);
        optsSnap.forEach((d) => {
            batch.update(d.ref, { is_correct: d.id === correctOptionId });
        });
        await batch.commit();
    };
    const getOptionsForQuestion = async (qId: string) => {
        const snap = await getDocs(query(collection(db, 'exam_options'), where('question_id', '==', qId)));
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    };
    const importQuestions = async (testId: string, text: string) => {
        // Route through server API (uses Firebase Admin SDK, bypasses Firestore Security Rules)
        const res = await adminFetch('/api/admin-delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'import_questions', testId, text }),
        });
        const data = await res.json();
        if (!data.success) {
            console.error('[importQuestions] Server error:', data.error);
            throw new Error(data.error || 'Import failed');
        }
        console.log(`[importQuestions] Imported ${data.importedCount} questions via server API`);
        await loadQuestions(testId);
        return data.importedCount as number;
    };

    const getTestPreviewData = async (testId: string) => {
        try {
            const qSnap = await getDocs(query(collection(db, 'exam_questions'), where('test_id', '==', testId)));
            const qs = qSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => (a.created_at?.seconds || 0) - (b.created_at?.seconds || 0));
            const fullQs = await Promise.all(qs.map(async (q: any) => {
                const optsSnap = await getDocs(query(collection(db, 'exam_options'), where('question_id', '==', q.id)));
                const opts = optsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                return { ...q, options: opts };
            }));
            return fullQs;
        } catch (e) {
            console.error('[SuperAdmin] getTestPreviewData failed', e);
            return [];
        }
    };

    // Results
    const loadResults = useCallback(async (testId?: string, userId?: string) => {
        const request = ++resultRequest.current;
        setResultsLoading(true);
        setResultsError('');
        try {
            const attempts = collection(db, 'exam_attempts');
            let snapshot;
            try {
                snapshot = await getDocs(query(attempts, orderBy('started_at', 'desc'), limit(50)));
            } catch {
                snapshot = await getDocs(query(attempts, orderBy('created_at', 'desc'), limit(50)));
            }
            const rows = snapshot.docs
                .filter(row => (!testId || row.get('test_id') === testId) && (!userId || row.get('user_id') === userId))
                .map(row => ({ ...row.data(), id: row.id }));
            if (request === resultRequest.current) setResults(rows);
        } catch (error) {
            console.error('[SuperAdmin] loadResults failed', error);
            if (request === resultRequest.current) setResultsError('Could not load recent attempts. Please reload to try again.');
        } finally {
            if (request === resultRequest.current) setResultsLoading(false);
        }
    }, []);

    const viewAttemptDetail = async (attempt: { id: string; user_id?: string; test_id?: string; question_order?: string[] }) => {
        const userName = users.find(user => user.id === attempt.user_id)?.full_name || attempt.user_id || 'Unknown student';
        const testTitle = tests.find(test => test.id === attempt.test_id)?.title || attempt.test_id || 'Unknown test';
        if (!attempt.test_id) return { userName, testTitle, questions: [] };

        const [responseSnapshot, questionSnapshot] = await Promise.all([
            getDocs(query(collection(db, 'exam_responses'), where('attempt_id', '==', attempt.id))),
            getDocs(query(collection(db, 'exam_questions'), where('test_id', '==', attempt.test_id))),
        ]);
        const responses = new Map(responseSnapshot.docs.map(row => [row.get('question_id'), row.data()]));
        const questions = questionSnapshot.docs.filter(row => responses.has(row.id));
        const order = Array.isArray(attempt.question_order) ? attempt.question_order : [];
        const rank = new Map(order.map((id, index) => [id, index]));
        questions.sort((a, b) => (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length));

        const optionsByQuestion = new Map<string, { id: string; option_text?: string; is_correct?: boolean | string }[]>();
        for (let start = 0; start < questions.length; start += 10) {
            const ids = questions.slice(start, start + 10).map(question => question.id);
            const optionSnapshot = await getDocs(query(collection(db, 'exam_options'), where('question_id', 'in', ids)));
            for (const row of optionSnapshot.docs) {
                const id = row.get('question_id');
                const options = optionsByQuestion.get(id) ?? [];
                options.push({ id: row.id, option_text: row.get('option_text'), is_correct: row.get('is_correct') });
                optionsByQuestion.set(id, options);
            }
        }

        return {
            userName,
            testTitle,
            questions: questions.map(question => ({
                text: question.get('question_text'),
                userSelected: responses.get(question.id)?.option_id,
                shortAnswer: responses.get(question.id)?.short_answer,
                options: optionsByQuestion.get(question.id) ?? [],
            })),
        };
    };

    const getTestAnalytics = async (testId: string) => {
        try {
            const qSnap = await getDocs(query(collection(db, 'exam_questions'), where('test_id', '==', testId)));
            if (qSnap.empty) return [];
            const questions = qSnap.docs.map(d => ({ id: d.id, ...d.data() }));
            const qIds = questions.map(q => q.id);

            // Fetch all options to determine the correct option IDs
            let allOptions: any[] = [];
            for (let i = 0; i < qIds.length; i += 10) {
                const chunk = qIds.slice(i, i + 10);
                const optSnap = await getDocs(query(collection(db, 'exam_options'), where('question_id', 'in', chunk)));
                allOptions = allOptions.concat(optSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            }
            const correctOptionIds = new Set(allOptions.filter(o => o.is_correct === true || String(o.is_correct) === 'true').map(o => o.id));

            const aSnap = await getDocs(query(collection(db, 'exam_attempts'), where('test_id', '==', testId)));
            if (aSnap.empty) return questions.map((q: any) => ({ id: q.id, text: q.question_text, total: 0, incorrect: 0, accuracy: 100 }));
            const attemptIds = aSnap.docs.map(d => d.id);

            let allResponses: any[] = [];
            for (let i = 0; i < attemptIds.length; i += 10) {
                const chunk = attemptIds.slice(i, i + 10);
                const rSnap = await getDocs(query(collection(db, 'exam_responses'), where('attempt_id', 'in', chunk)));
                allResponses = allResponses.concat(rSnap.docs.map(d => d.data()));
            }

            const analytics = questions.map((q: any) => {
                const responsesForQ = allResponses.filter(r => r.question_id === q.id);
                const total = responsesForQ.length;
                // A response is correct if its option_id is in correctOptionIds, OR if r.is_correct is explicitly true.
                const correct = responsesForQ.filter(r => r.is_correct === true || String(r.is_correct) === 'true' || correctOptionIds.has(r.option_id)).length;
                const incorrect = total - correct;
                const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;
                const qOptions = allOptions.filter(o => o.question_id === q.id);
                return { id: q.id, text: q.question_text, total, incorrect, accuracy, options: qOptions };
            });

            return analytics.sort((a, b) => a.accuracy !== b.accuracy ? a.accuracy - b.accuracy : b.incorrect - a.incorrect);
        } catch (e) {
            console.error('[SuperAdmin] getTestAnalytics failed', e);
            throw e;
        }
    };

    const deleteUser = async (uid: string) => {
        try {
            // Delete from profiles
            try { await deleteDoc(doc(db, 'profiles', uid)); } catch (_) { }
            // Delete from users collection
            try { await deleteDoc(doc(db, 'users', uid)); } catch (_) { }
            // Delete exam_user_state
            try {
                const stateSnap = await getDocs(query(collection(db, 'exam_user_state'), where('user_id', '==', uid)));
                for (const d of stateSnap.docs) { await deleteDoc(d.ref); }
            } catch (_) { }
            // Delete user badges
            try {
                const badgeSnap = await getDocs(query(collection(db, 'exam_user_badges'), where('user_id', '==', uid)));
                for (const d of badgeSnap.docs) { await deleteDoc(d.ref); }
            } catch (_) { }
            await refreshAll();
        } catch (e: any) {
            console.error('deleteUser error:', e);
            alert('Error deleting user: ' + (e.message || ''));
        }
    };
    const deleteLeaderboardUser = async (uid: string, stateDocId?: string) => {
        try { await deleteDoc(doc(db, 'profiles', uid)); } catch (_) { }
        if (stateDocId) { try { await deleteDoc(doc(db, 'exam_user_state', stateDocId)); } catch (_) { } }
        // Also remove their badges
        try { const bSnap = await getDocs(query(collection(db, 'exam_user_badges'), where('user_id', '==', uid))); const batch = writeBatch(db); bSnap.forEach(d => batch.delete(d.ref)); await batch.commit(); } catch (_) { }
        refreshAll();
    };

    // Update leaderboard user points
    const updateLeaderboardPoints = async (uid: string, stateDocId: string | null, newPoints: number) => {
        if (stateDocId) {
            await updateDoc(doc(db, 'exam_user_state', stateDocId), { total_points: newPoints, total_xp: newPoints });
        } else {
            // Create new state doc
            await addDoc(collection(db, 'exam_user_state'), { user_id: uid, total_points: newPoints, total_xp: newPoints, current_level: 1, created_at: serverTimestamp() });
        }
        refreshAll();
    };
    const getUserProfile = async (u: any) => {
        const xpSnap = await getDocs(query(collection(db, 'exam_user_state'), where('user_id', '==', u.id)));
        let xp = 0; if (!xpSnap.empty) { const data = xpSnap.docs[0].data(); xp = data.total_points || data.total_xp || 0; }
        const bSnap = await getDocs(query(collection(db, 'exam_user_badges'), where('user_id', '==', u.id)));
        const badgeIds = bSnap.docs.map(d => d.data().badge_id);
        const badgeNames = badgeIds.map(bid => badges.find(b => b.id === bid)?.badge_name || bid);
        return { ...u, total_xp: xp, badgeNames };
    };

    // Levels CRUD
    const saveLevel = async (data: any, editId?: string) => {
        if (editId) await updateDoc(doc(db, 'exam_levels', editId), data);
        else await addDoc(collection(db, 'exam_levels'), data);
        refreshAll();
    };
    const deleteLevel = async (id: string) => { await deleteDoc(doc(db, 'exam_levels', id)); refreshAll(); };

    // Badges CRUD
    const saveBadge = async (data: any, editId?: string) => {
        if (editId) await updateDoc(doc(db, 'exam_badges', editId), data);
        else await addDoc(collection(db, 'exam_badges'), data);
        refreshAll();
    };
    const deleteBadge = async (id: string) => { await deleteDoc(doc(db, 'exam_badges', id)); refreshAll(); };

    // Notifications
    const sendNotification = async (msg: string, link?: string) => {
        await addDoc(collection(db, 'notifications'), { message: msg, link: link || null, created_at: serverTimestamp() });
        refreshAll();
    };
    const deleteNotification = async (id: string) => { await deleteDoc(doc(db, 'notifications', id)); refreshAll(); };

    // Apps
    const deployApp = async (name: string, link: string, icon: string) => {
        await addDoc(collection(db, 'apps'), { name, link, icon_class: icon, is_system_app: true, created_at: serverTimestamp(), user_id: null });
        refreshAll();
    };
    const deleteApp = async (id: string) => { await deleteDoc(doc(db, 'apps', id)); refreshAll(); };

    // Videos
    const publishVideo = async (ytId: string, title: string) => {
        await addDoc(collection(db, 'videos'), { youtube_id: ytId, title, views: 'Featured', created_at: serverTimestamp() });
        refreshAll();
    };
    const deleteVideo = async (id: string) => { await deleteDoc(doc(db, 'videos', id)); refreshAll(); };

    // Categories CRUD
    const saveCategory = async (data: any, editId?: string) => {
        if (editId) { await updateDoc(doc(db, 'exam_categories', editId), data); }
        else { await addDoc(collection(db, 'exam_categories'), { ...data, created_at: serverTimestamp() }); }
        refreshAll();
    };
    const deleteCategory = async (id: string) => { await deleteDoc(doc(db, 'exam_categories', id)); refreshAll(); };

    return {
        user, isAdmin, loading, syncing, authError, authChecking, loadWarning, questionsLoading, stats,
        tests, questions, users, levels, badges, results, notifications, apps, videos, leaderboard, categories,
        login, logout, refreshAll,
        saveTest, deleteTest,
        loadQuestions, saveQuestion, deleteQuestion, setCorrectOption, getOptionsForQuestion, importQuestions, getTestPreviewData, deleteAllQuestions,
        loadResults, resultsLoading, resultsError, viewAttemptDetail, getTestAnalytics,
        deleteUser, deleteLeaderboardUser, updateLeaderboardPoints, getUserProfile,
        saveLevel, deleteLevel, saveBadge, deleteBadge,
        sendNotification, deleteNotification,
        deployApp, deleteApp, publishVideo, deleteVideo,
        saveCategory, deleteCategory,
    };
}
