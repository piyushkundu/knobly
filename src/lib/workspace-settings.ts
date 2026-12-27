export const defaults = {
    motion: 'auto', font: 'default', time: '12', ai: 'auto', voice: true,
    reminders: '', badges: true, quick: true, hindi: false,
};
export type Preferences = typeof defaults;
export const settingsKey = 'knobly-settings-v1';
export const cities = ['New Delhi','Baraut','Baghpat','Meerut','Noida','Lucknow','Jaipur','Mumbai','Bengaluru','Kolkata','Chennai','Hyderabad'];

export function readSettings(store: Pick<Storage,'getItem'>): Preferences {
    const result = {...defaults};
    try {
        if (store.getItem('knobly-motion') === 'off') result.motion = 'reduced';
        const data = JSON.parse(store.getItem(settingsKey) || '{}') || {};
        if (['auto','smooth','performance','battery','reduced'].includes(data.motion)) result.motion = data.motion;
        if (['small','large'].includes(data.font)) result.font = data.font;
        if (data.time === '24') result.time = '24';
        if (['en','hi'].includes(data.ai)) result.ai = data.ai;
        if (typeof data.reminders === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(data.reminders)) result.reminders = data.reminders;
        result.quick = data.quick !== false;
        result.badges = data.badges !== false;
        result.voice = data.voice !== false;
        result.hindi = store.getItem('kd-hindi') === 'true';
    } catch { /* A browser can disable site storage. */ }
    return result;
}

// Only explicit study and interface data. Never include tokens, passwords, or other accounts' logs.
export function exportKeys(uid?: string) {
    return [settingsKey,'knobly-icons','knobly-icon-size','knobly-accent','knobly-wallpaper','knobly-theme-mode',
        'knobly-layout-v1','knobly-city',...(uid ? ['knobly-profile-v1:'+uid] : ['knobly-notes','knobly-favourites']),'knobly-hidden','knobly-recent-apps',
        'knobly-search-recent','kd-access','kd-offline','kd-chapters','kd-hindi','kd-font',
        'knobly-study-v1:'+(uid || 'guest'),'knobly-videos-v1:'+(uid || 'guest')];
}

export const preferenceKeys = [settingsKey,'knobly-motion','knobly-click','knobly-icons','knobly-icon-size',
    'knobly-theme','knobly-theme-mode','knobly-accent','knobly-wallpaper','knobly-layout-v1','knobly-city',
    'knobly-hidden','knobly-sort','kd-hindi','kd-font','knobly-reminded','knobly-analytics'];

export const sections = [
    ['profile','My profile','Photo, account details and learning progress','प्रोफाइल नाम खाता फोटो लॉगिन'],
    ['appearance','Appearance','Theme, app icons, text size, accent and wallpaper','रंग आइकन आकार थीम वॉलपेपर फॉन्ट'],
    ['apps','Home screen','App layout, shortcuts and visibility','होम ऐप्स छिपाएं ग्रिड quick access'],
    ['motion','Motion & sound','Animation, performance and click sounds','आवाज एनिमेशन गति बैटरी audio'],
    ['learning','Learning','Daily goal, study time and progress','पढ़ाई लक्ष्य समय प्रगति'],
    ['ai','Knobly AI','Reply language, voice input and chat','एआई भाषा आवाज चैट microphone'],
    ['notifications','Notifications','Study reminders and activity badges','सूचना याद दिलाएं अलार्म'],
    ['region','Language & region','Reading language, clock and weather city','भाषा हिन्दी मौसम समय स्थान घड़ी'],
    ['privacy','Privacy & security','Privacy policy, terms, permissions and personal data','गोपनीयता नियम डेटा इतिहास कुकी cookies analytics export delete'],
    ['storage','Storage & offline','Saved lessons, notebook and cache','स्टोरेज डाउनलोड ऑफलाइन'],
    ['shortcuts','Keyboard shortcuts','Quick ways to get around Knobly','कीबोर्ड शॉर्टकट'],
    ['help','Help & support','FAQs, feedback and reporting issues','मदद सहायता समस्या संपर्क'],
    ['about','About Knobly','Version history, updates, developer and licences','संस्करण जानकारी डेवलपर पियूष Piyush Kundu 2026 2027 preview screenshots 1.0 2.0'],
] as const;

export function findSections(query: string) {
    const terms = query.toLowerCase().trim().split(/\s+/);
    return sections.filter(row => terms.every(word => row.join(' ').toLowerCase().includes(word)));
}
