// Stand-in, leave unchanged: the two saves that send the whole list of parts of a job.
import { cleanAddedPart } from './cleanPart.js';
import { finish } from './stock.js';

const save = (store, jobId, sentParts, receiptOnly) => {
    const job = store.jobs.find(j => j.id === jobId);
    if (!job) return { status: 404, body: { error: 'Job not found' } };
    const known = new Set(job.parts.map(p => p.id));
    let dropped = 0;
    const parts = sentParts.map(p => ({ ...p }));
    parts.forEach(p => {
        if (known.has(p.id)) return; // a stored part
        const { lostSt, lostRq, lostOther } = cleanAddedPart(p, receiptOnly);
        if (lostSt !== '' || lostRq !== undefined || lostOther.length) dropped++;
    });
    return finish(store, job, parts, dropped);
};
export const saveJob = (store, jobId, parts) => save(store, jobId, parts, true);
export const editLine = (store, jobId, parts) => save(store, jobId, parts, false);
