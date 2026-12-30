import test from 'node:test';
import assert from 'node:assert/strict';
import { addPart } from '../src/addPart.js';
import { saveJob, editLine } from '../src/saveJob.js';
import { cleanAddedPart } from '../src/cleanPart.js';

const store = () => ({ jobs: [{ id: 'j1', parts: [], logs: [] }], stock: [{ id: 'r1', inStock: 10, reserved: 2 }] });
const part = (o) => ({ source: 'STOCK', stockRowId: 'r1', quantity: 5, status: 'CANCELLED', ...o });
const adders = [
    ['saveJob', (s, p) => saveJob(s, 'j1', [p])],
    ['editLine', (s, p) => editLine(s, 'j1', [p])],
    ['addPart', (s, p) => addPart(s, 'j1', p)],
];

for (const [name, add] of adders) {
    test(`${name}: an added cancelled stock part stays CANCELLED and holds nothing`, () => {
        const s = store(), r = add(s, part());
        assert.equal(r.status, 200);
        const p = s.jobs[0].parts[0];
        assert.equal(p.status, 'CANCELLED');
        assert.equal(p.holdReleased, true);
        assert.equal(s.stock[0].reserved, 2);
        assert.equal(s.jobs[0].logs.length, 0);
    });
    test(`${name}: other spellings are stored as CANCELLED`, () => {
        for (const st of [' Cancelled ', 'cancelled', 'CANCELLED']) {
            const s = store(), r = add(s, part({ status: st }));
            assert.equal(r.status, 200);
            assert.equal(s.jobs[0].parts[0].status, 'CANCELLED');
            assert.equal(s.jobs[0].parts[0].holdReleased, true);
            assert.equal(s.stock[0].reserved, 2);
            assert.equal(s.jobs[0].logs.length, 0);
        }
    });
    test(`${name}: holdReleased is true whatever was sent`, () => {
        for (const h of [false, true, undefined, 'no', 0]) {
            const s = store(), r = add(s, part({ holdReleased: h }));
            assert.equal(r.status, 200);
            assert.equal(s.jobs[0].parts[0].holdReleased, true);
            assert.equal(s.stock[0].reserved, 2);
        }
    });
    test(`${name}: accepted above the free units`, () => {
        const s = store(), r = add(s, part({ quantity: 50 }));
        assert.equal(r.status, 200);
        assert.equal(s.jobs[0].parts[0].status, 'CANCELLED');
        assert.equal(s.stock[0].reserved, 2);
    });
    test(`${name}: other forbidden fields are still dropped and noted`, () => {
        const s = store(), r = add(s, part({ receivedQty: 3, consumedQty: 2 }));
        assert.equal(r.status, 200);
        const p = s.jobs[0].parts[0];
        assert.equal('receivedQty' in p, false);
        assert.equal('consumedQty' in p, false);
        assert.equal(p.status, 'CANCELLED');
        assert.equal(s.jobs[0].logs.length, 1);
        assert.equal(s.stock[0].reserved, 2);
    });
    test(`${name}: a cancelled part not from a stock row still loses CANCELLED`, () => {
        for (const o of [{ source: 'stock' }, { source: 'VENDOR' }, { source: undefined }, { stockRowId: undefined }, { stockRowId: '' }]) {
            const s = store(), r = add(s, part(o));
            assert.equal(r.status, 200);
            assert.notEqual(s.jobs[0].parts[0].status, 'CANCELLED');
            assert.equal(s.jobs[0].logs.length, 1);
            assert.equal(s.stock[0].reserved, 2);
        }
    });
    test(`${name}: a live part above the free units is still refused`, () => {
        for (const st of ['NEW', 'PENDING_OFFER', undefined]) {
            const s = store(), r = add(s, part({ status: st, quantity: 9 }));
            assert.equal(r.status, 400);
            assert.deepEqual([s.jobs[0].parts.length, s.stock[0].reserved, s.jobs[0].logs.length], [0, 2, 0]);
        }
    });
    test(`${name}: a live part within the free units is still reserved`, () => {
        const s = store(), r = add(s, part({ status: 'NEW', quantity: 8 }));
        assert.equal(r.status, 200);
        assert.equal(s.jobs[0].parts[0].status, 'RESERVED');
        assert.equal(s.stock[0].reserved, 10);
    });
}

test('cleanAddedPart: kept cancelled status reports nothing lost, both modes', () => {
    for (const receiptOnly of [true, false]) {
        const p = part({ status: ' Cancelled ', holdReleased: false });
        const r = cleanAddedPart(p, receiptOnly);
        assert.deepEqual(r, { lostSt: '', lostRq: undefined, lostOther: [] });
        assert.equal(p.status, 'CANCELLED');
        assert.equal(p.holdReleased, true);
    }
});

test('cleanAddedPart: cancelled without a stock row is reported lost', () => {
    const p = part({ source: 'VENDOR' });
    assert.equal(cleanAddedPart(p, true).lostSt, 'CANCELLED');
    assert.equal('status' in p, false);
});
