import test from 'node:test';
import assert from 'node:assert/strict';
import { addPart } from '../src/addPart.js';
import { saveJob, editLine } from '../src/saveJob.js';

const store = () => ({ jobs: [{ id: 'j1', parts: [], logs: [] }], stock: [{ id: 'r1', inStock: 10, reserved: 0 }] });
const part = (o) => ({ source: 'STOCK', stockRowId: 'r1', quantity: 5, status: 'NEW', ...o });

for (const [name, add] of [['saveJob', (s, p) => saveJob(s, 'j1', [p])], ['editLine', (s, p) => editLine(s, 'j1', [p])], ['addPart', (s, p) => addPart(s, 'j1', p)]]) {
    test(`${name}: a part from stock reserves its units`, () => {
        const s = store(), r = add(s, part());
        assert.equal(r.status, 200);
        assert.equal(s.jobs[0].parts[0].status, 'RESERVED');
        assert.equal(s.stock[0].reserved, 5);
    });
    test(`${name}: more units than are free is refused`, () => {
        const s = store();
        assert.equal(add(s, part({ quantity: 11 })).status, 400);
        assert.deepEqual([s.jobs[0].parts.length, s.stock[0].reserved], [0, 0]);
    });
    test(`${name}: a status only the server sets is dropped and noted`, () => {
        const s = store();
        add(s, part({ status: 'RECEIVED', receivedQty: 5 }));
        assert.equal(s.jobs[0].parts[0].status, 'RESERVED');
        assert.equal('receivedQty' in s.jobs[0].parts[0], false);
        assert.equal(s.jobs[0].logs.length, 1);
    });
}
