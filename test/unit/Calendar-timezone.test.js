import test from 'ava';
import KsCalendar from '../../lib/KsCalendar';
import {resetDocument, component} from '../helpers/test-bootstrap';
import inTimezone from '../helpers/timezone';

/**
 * Mounts a calendar and returns the value its next control emits
 */
function nextMonth(props) {
    let vm = component(KsCalendar, props), emitted = null;
    vm.$on('input', value => emitted = value);
    vm.next();

    return emitted;
}

test('Calendar:lays out and selects local days ahead of UTC', t => {
    inTimezone('Asia/Kolkata', () => {
        resetDocument();

        let vm = component(KsCalendar, {date: '2026-12-01'});
        let selected = null;
        vm.$on('select', value => selected = value);

        let first_week = vm.weeks[0].map(day => vm.formatDay(day));
        t.deepEqual(first_week, ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);

        vm.selectDay(new Date(2026, 11, 22));
        t.is(selected, '2026-12-22');
    });
});

test('Calendar:steps months from a string or a local midnight ahead of UTC', t => {
    inTimezone('Asia/Kolkata', () => {
        resetDocument();

        t.is(nextMonth({date: '2026-12-01'}), '2027-01-01');
        t.is(nextMonth({date: new Date(2026, 11, 1)}), '2027-01-01');
    });
});

test('Calendar:steps months from a UTC midnight Date as before', t => {
    inTimezone('America/New_York', () => {
        resetDocument();

        t.is(nextMonth({date: new Date('2026-03-22')}), '2026-04-22');
        t.is(nextMonth({date: '2026-03-22'}), '2026-04-22');
    });
});

test('Calendar:steps months across a year boundary from a local midnight', t => {
    inTimezone('America/New_York', () => {
        resetDocument();

        t.is(nextMonth({date: new Date(2026, 0, 1)}), '2026-02-01');
        t.is(nextMonth({date: '2026-12-31'}), '2027-01-31');
    });
});

test('Calendar:steps months from a day whose midnight is skipped by DST', t => {
    inTimezone('Asia/Beirut', () => {
        resetDocument();

        // Beirut starts DST at midnight, so this local day begins at 01:00
        t.is(nextMonth({date: new Date(2024, 2, 31)}), '2024-04-30');
    });
});
