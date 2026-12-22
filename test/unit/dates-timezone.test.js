import test from 'ava';
import dates, {dateModify} from '../../lib/dates';
import inTimezone from '../helpers/timezone';

const timezones = ['Asia/Kolkata', 'Pacific/Auckland', 'America/New_York', 'America/Los_Angeles', 'UTC'];

/**
 * Steps a date with dateModify and lists each step's UTC calendar date
 */
function utcWalk(start, increment, steps) {
    let date = new Date(start), walk = [];

    for ( let i = 0; i < steps; i++ ) {
        walk.push(date.toISOString().substring(0, 10));
        date = dateModify(date, increment, 1);
    }

    return walk;
}

test('dates:formatting a string gives back the same day in every timezone', t => {
    timezones.forEach(timezone => inTimezone(timezone, () => {
        t.is(dates.formatDate('2026-12-22', 'Y-m-d'), '2026-12-22', timezone);
        t.is(dates.formatDate('2026-12-22', 'm/d/Y', 'Y-m-d'), '12/22/2026', timezone);
        t.is(dates.formatDate('12/22/2026', 'Y-m-d', 'm/d/Y'), '2026-12-22', timezone);
        t.is(dates.formatDate('2026-12-22 23:15:00', 'D Y-m-d', 'Y-m-d'), 'Tue 2026-12-22', timezone);
    }));
});

test('dates:formatting a Date still reads its UTC day', t => {
    inTimezone('America/New_York', () => {
        t.is(dates.formatDate(new Date('2026-03-15')), '2026-03-15');
        t.is(dates.formatDate(new Date(Date.UTC(2026, 2, 15, 2))), '2026-03-15');
    });
});

test('dates:arithmetic on UTC midnight dates stays on UTC midnight across DST', t => {
    inTimezone('America/New_York', () => {
        t.deepEqual(utcWalk('2026-03-06', 'day', 5), ['2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10']);
        t.deepEqual(utcWalk('2026-10-30', 'day', 5), ['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03']);
        t.deepEqual(utcWalk('2026-01-15', 'month', 4), ['2026-01-15', '2026-02-15', '2026-03-15', '2026-04-15']);
        t.deepEqual(utcWalk('2026-01-31', 'month', 2), ['2026-01-31', '2026-02-28']);
        t.deepEqual(utcWalk('2026-03-02', 'week', 2), ['2026-03-02', '2026-03-09']);
        t.is(dates.formatDate(dates.addDays(new Date('2026-03-15'), 5)), '2026-03-20');
    });
});
