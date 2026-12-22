process.env.TZ = 'Asia/Kolkata';

import test from 'ava';
import Vue from 'vue/dist/vue.js';
import KsDatepicker from '../../lib/KsDatepicker';
import {resetDocument, component} from '../helpers/test-bootstrap';

test('Datepicker:keeps its value ahead of UTC without re-emitting', async t => {
    resetDocument();

    let vm = component(KsDatepicker, {
        value: '2026-12-21'
    });
    let emitted = [];
    vm.$on('input', value => emitted.push(value));

    await Vue.nextTick();
    await Vue.nextTick();

    t.is(vm.value_date, '2026-12-21');
    t.is(vm.display_date, '12/21/2026');
    t.is(vm.input_date, '12/21/2026');
    t.deepEqual(emitted, []);
});

test('Datepicker:selecting a day emits that day ahead of UTC', async t => {
    resetDocument();

    let vm = component(KsDatepicker, {
        value: '',
        maxDate: '2026-12-22'
    });
    await Vue.nextTick();
    let emitted = [];
    vm.$on('input', value => emitted.push(value));

    vm.$refs.calendar.selectDay(new Date(2026, 11, 22));
    await Vue.nextTick();

    t.deepEqual(emitted, ['2026-12-22']);
});
