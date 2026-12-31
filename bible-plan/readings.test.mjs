// Run with node --test readings.test.mjs on Node 24.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Books } from './public/domain/Books.ts';
import { oldWritingOrder, newWritingOrder } from './public/domain/WritingOrder.ts';
import { passages, schedule } from './public/domain/Passages.ts';

test('each preset contains exactly the books of its testament', () => {
    assert.deepEqual([...oldWritingOrder].sort(), [...Books.OldTestament].sort());
    assert.deepEqual([...newWritingOrder].sort(), [...Books.NewTestament].sort());
});

test('split ranges stay on separate days, even in short plans', () => {
    const plan = { Books: ['Psalms', 'Luke'], SplitLongChapters: true };
    assert.throws(() => schedule(plan, 3), RangeError);
    for (const count of [4, 30, 177]) {
        const days = schedule(plan, count);
        assert.equal(days.length, count);
        assert.equal(days.filter(day => day.includes('Psalm 119:')).length, 3);
        assert.equal(days.filter(day => day.includes('Luke 1:')).length, 2);
    }
    assert.deepEqual(schedule(plan, 177).slice(118,121),
        ['Psalm 119:1–56', 'Psalm 119:57–120', 'Psalm 119:121–176']);
    plan.SplitLongChapters = false;
    assert.equal(schedule(plan, 174)[150], 'Luke 1');
});

test('whole Bible coverage at different reading speeds', () => {
    const plan = { Books: [...oldWritingOrder, ...newWritingOrder], SplitLongChapters: true };
    const units = passages(plan);
    assert.equal(units.length, 1189 + 20);
    for (const count of [21, 90, 365, 730, units.length]) {
        const days = schedule(plan, count);
        assert.equal(days.length, count);
        assert.ok(days.every(Boolean));
        assert.equal(days.join(', ').split(', ').length, units.length);
        assert.ok(days.at(-1).endsWith('22'));
    }
});

import { Plan } from './public/domain/Plan.ts';
import { quickPlans, createQuickPlan } from './public/domain/QuickPlans.ts';
import { SelectedDates } from './public/domain/SelectedDates.ts';

test('defaults and inclusive preset durations', () => {
    const today = new Date(2027, 2, 1, 19);
    assert.equal(new Plan().Name, 'Your Plan Name');
    assert.equal(new Plan().ReadingTime, '6:00 AM');
    for (const option of quickPlans(today)) {
        const plan = createQuickPlan(option, today, '6:30 AM');
        assert.equal(plan.ReadingTime, '6:30 AM');
        const dates = new SelectedDates(plan).getDates();
        assert.equal(dates.length, option.days ?? 306);
        assert.ok(schedule(plan, dates.length).every(Boolean));
    }
});

test('finish this year uses local dates, including leap years and December 31', () => {
    for (const [today, days] of [[new Date(2026,11,31,23),1],[new Date(2027,0,1),365],[new Date(2028,0,1),366]]) {
        const plan = createQuickPlan(quickPlans(today).at(-1), today, '6:00 AM');
        assert.equal(plan.Name, 'Finish in ' + today.getFullYear());
        assert.equal(new SelectedDates(plan).getDates().length, days);
        assert.equal(passages(plan).length,1189);
        assert.equal(schedule(plan, days).length, days);
    }
});
