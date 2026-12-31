export const themes = [
    ['cosmic', 'Cosmic Night'],
    ['festival', 'Balloon Festival'],
    ['code', 'Code the Future'],
    ['gold', 'Golden Luxury'],
    ['future', 'Future 2027'],
    ['dawn', 'New Beginning'],
] as const;

export type Theme = typeof themes[number][0];

const blessings = [
    'new happiness, new opportunities, new achievements',
    'new joy, new opportunities, new achievements',
    'fresh hope, new opportunities, new achievements',
    'new happiness, exciting opportunities, new achievements',
    'new happiness, new opportunities, wonderful achievements',
    'new happiness, new beginnings, new achievements',
    'new happiness, new opportunities, new reasons to smile',
    'new happiness, new opportunities, proud moments',
    'good health, new opportunities, new achievements',
    'new happiness, new opportunities, beautiful memories',
];

const success = [
    'lots of success',
    'lasting success',
    'great success',
    'continued success',
    'abundant success',
];

export const wishes = blessings.flatMap(gifts =>
    success.map(ending =>
        `May this New Year bring ${gifts} and ${ending} into your life.\nWishing you a Very Happy New Year`
    )
);

export function pick(count: number, previous = -1) {
    const index = Math.floor(Math.random() * (previous < 0 ? count : count - 1));
    return previous >= 0 && index >= previous ? index + 1 : index;
}

// Draw without replacement so every theme gets a turn, even across visits.
export function nextChoice(previous: number[] = [], lastWish = -1) {
    const ids = themes.map((_, index) => index);
    const again = previous.length >= themes.length;
    const options = ids.filter(id => again ? id !== previous.at(-1) : !previous.includes(id));
    const index = options[pick(options.length)];
    return {index, wish:pick(wishes.length,lastWish), history:again ? [index] : [...previous,index]};
}

export function drawVisit() {
    let prior: number[] = [];
    let lastWish = -1;
    const key = 'knobly-2027-choices';
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '{}');
        if (Array.isArray(saved.history) && saved.history.length <= themes.length &&
            saved.history.every((id:number) => Number.isInteger(id) && themes[id])) prior = saved.history;
        if (Number.isInteger(saved.wish) && wishes[saved.wish]) lastWish = saved.wish;
    } catch { /* Private browsing may disable storage. */ }
    const choice = nextChoice(prior,lastWish);
    try { localStorage.setItem(key,JSON.stringify(choice)); } catch { /* Still show this greeting. */ }
    return choice;
}
