import { cleanAddedPart } from './cleanPart.js';
import { finish, refuse } from './stock.js';

let nextId = 1;

// Adds one part to a job (the "add part" button).
export const addPart = (store, jobId, sent) => {
    const job = store.jobs.find(j => j.id === jobId);
    if (!job) return { status: 404, body: { error: 'Job not found' } };
    const part = { ...sent };
    const { lostSt, lostRq, lostOther } = cleanAddedPart(part, true);
    const dropped = lostSt !== '' || lostRq !== undefined || lostOther.length > 0;
    part.id = `part_${nextId++}`;

    // A part from stock needs enough free units. They are booked once, by finish().
    // (a cancelled one holds nothing, so any quantity is accepted)
    if (part.source === 'STOCK' && part.stockRowId && part.status !== 'CANCELLED') {
        const row = store.stock.find(r => r.id === part.stockRowId);
        if (row) {
            const available = (row.inStock || 0) - (row.reserved || 0);
            if (part.quantity > available) return refuse(`Insufficient stock: only ${available} available`);
        }
    }
    return finish(store, job, [...job.parts, part], dropped ? 1 : 0);
};
