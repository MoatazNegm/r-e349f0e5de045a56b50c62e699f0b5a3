// Stand-in, leave unchanged: completes the parts, checks and books their stock units, stores the job.
const isCancelledStockPart = (p) => typeof p.status === 'string' && p.status.trim().toUpperCase() === 'CANCELLED' && p.source === 'STOCK' && Boolean(p.stockRowId);
const heldUnits = (p) => (p.source === 'STOCK' && p.stockRowId && !(isCancelledStockPart(p) && p.holdReleased === true)
    ? Math.max(0, (p.quantity || 0) - (p.consumedQty || 0)) : 0);
const heldByRow = (parts) => {
    const map = new Map();
    parts.forEach(p => { const q = heldUnits(p); if (q) map.set(p.stockRowId, (map.get(p.stockRowId) || 0) + q); });
    return map;
};
export const refuse = (error) => ({ status: 400, body: { error } });

let nextId = 1;
export const finish = (store, job, parts, dropped) => {
    // a stored part that was cancelled without the mark stays counted
    const counted = new Set(job.parts.filter(p => isCancelledStockPart(p) && p.holdReleased !== true).map(p => p.id));
    parts.forEach(p => {
        if (!p.id) p.id = `new_${nextId++}`;
        if (!p.status) p.status = 'NEW';
        if (p.source === 'STOCK' && p.stockRowId && ['NEW', 'PENDING_OFFER'].includes(p.status)) p.status = 'RESERVED';
        if (isCancelledStockPart(p) && !counted.has(p.id)) p.holdReleased = true; else delete p.holdReleased;
    });
    const before = heldByRow(job.parts), after = heldByRow(parts);
    const changes = store.stock.map(row => ({ row, delta: (after.get(row.id) || 0) - (before.get(row.id) || 0) }));
    const short = changes.find(({ row, delta }) => delta > 0 && delta > row.inStock - row.reserved);
    if (short) return refuse(`Not enough free stock for ${short.row.id}: ${short.delta} more asked, ${short.row.inStock - short.row.reserved} free`);
    changes.forEach(({ row, delta }) => { row.reserved += delta; });
    job.parts = parts;
    if (dropped) job.logs.push(`Fields the server owns were not stored on ${dropped} new part(s)`);
    return { status: 200, body: job };
};
