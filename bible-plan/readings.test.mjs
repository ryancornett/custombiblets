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
