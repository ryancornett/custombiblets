import { Books } from "./Books.ts";
import type { Plan } from "./Plan";

// Inclusive final verses for chapters with at least 1,550 words.
// Psalm 119 breaks between complete eight-verse stanzas.
export const verseEnds: Record<string, number[]> = {
    "Genesis 24": [33, 67],
    "Leviticus 13": [28, 59],
    "Leviticus 14": [32, 57],
    "Numbers 7": [35, 59, 89],
    "Deuteronomy 28": [24, 48, 68],
    "Judges 9": [29, 57],
    "1 Samuel 14": [23, 52],
    "1 Samuel 17": [30, 58],
    "1 Kings 8": [21, 45, 66],
    "Psalms 119": [56, 120, 176],
    "Jeremiah 51": [32, 64],
    "Ezekiel 16": [34, 63],
    "Ezekiel 20": [26, 49],
    "Matthew 26": [35, 75],
    "Mark 14": [31, 72],
    "Luke 1": [38, 80]
};

export function passages(plan: Plan) {
    return plan.Books.flatMap(book => Books.ChapterWordCounts[book].flatMap((words, i) => {
        const chapter = i + 1;
        const title = `${book === "Psalms" ? "Psalm" : book} ${chapter}`;
        const ends = plan.SplitLongChapters && verseEnds[`${book} ${chapter}`];
        if (!ends) return [{ book, chapter, title, words, continuation: false, split: false }];
        return ends.map((end, part) => {
            const previous = ends[part - 1] ?? 0;
            return {
                book, chapter, title: `${title}:${previous + 1}–${end}`,
                words: words * (end - previous) / ends[ends.length - 1],
                continuation: part > 0, split: true
            };
        });
    }));
}

export function schedule(plan: Plan, days: number): string[] {
    const units = passages(plan);
    // Each continuation requires a new reading day. Reserve those cuts first.
    const cuts = units.flatMap((unit, index) => unit.continuation ? [index] : []);
    if (days <= cuts.length || days > units.length) throw new RangeError("Invalid reading day count");
    cuts.push(units.length);
    let remaining = units.reduce((sum, unit) => sum + unit.words, 0);
    let start = 0;
    const readings: string[] = [];
    while (days > 0) {
        const target = remaining / days;
        const limit = Math.min(cuts[0], units.length - days + 1);
        let end = start;
        let words = 0;
        while (end < limit) {
            const next = words + units[end].words;
            if (days > cuts.length && end > start && next - target >= target - words) break;
            words = next;
            end++;
        }
        if (end === cuts[0]) cuts.shift();
        readings.push(units.slice(start, end).map((unit, i, group) => {
            const prev = group[i - 1];
            return !unit.split && prev?.book === unit.book && !prev.split
                ? String(unit.chapter) : unit.title;
        }).join(", "));
        remaining -= words;
        start = end;
        days--;
    }
    return readings;
}
