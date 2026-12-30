// What a caller may set on a part that is added to a job. Stored parts never come here.
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const canonStatus = (v) => (typeof v === 'string' && v.trim()) ? v.trim().toUpperCase().replace(/[\s-]+/g, '_') : '';

const KEEP_STATUS = ['NEW', 'PENDING_OFFER'];
const SCREEN_STATUS = ['NEW', 'PENDING_OFFER', 'RESERVED', 'ORDERED'];
const SERVER_ONLY = ['consumedQty', 'usedUp', 'receivedValueNet'];
const NON_TEXT_STATUS = '(not text)';
const isZero = (v) => v === null || v === undefined || v === '' || Number(v) === 0;
const isCleanZero = (v) => v === null || v === undefined || v === 0;
const emptyish = (v) => v === null || v === undefined || v === '' || v === 0;

// Drops what the caller may not set, changing `p` in place. Returns what was really taken away.
export const cleanAddedPart = (p, receiptOnly) => {
    let lostSt = '', lostRq;
    const sentSt = own(p, 'status') ? canonStatus(p.status) : '';
    if (sentSt === 'CANCELLED' && p.source === 'STOCK' && p.stockRowId) {
        // a cancelled part from a stock row is kept as cancelled and holds nothing
        p.status = 'CANCELLED';
        p.holdReleased = true;
        if (receiptOnly) {
            if (own(p, 'receivedQty') && p.receivedQty === '') delete p.receivedQty;
            else if (own(p, 'receivedQty') && !isCleanZero(p.receivedQty)) { lostRq = p.receivedQty; delete p.receivedQty; }
        } else if (own(p, 'receivedQty')) { if (!isZero(p.receivedQty)) lostRq = p.receivedQty; delete p.receivedQty; }
    } else if (receiptOnly) {
        if (own(p, 'receivedQty') && p.receivedQty === '') delete p.receivedQty;
        else if (own(p, 'receivedQty') && !isCleanZero(p.receivedQty)) { lostRq = p.receivedQty; delete p.receivedQty; }
        if (own(p, 'status') && p.status !== null && p.status !== undefined && typeof p.status !== 'string') { lostSt = NON_TEXT_STATUS; delete p.status; }
        else if (own(p, 'status') && typeof p.status === 'string' && sentSt === '') delete p.status;
        else if (own(p, 'status') && sentSt !== '' && !SCREEN_STATUS.includes(sentSt)) { lostSt = sentSt; delete p.status; }
        else if (own(p, 'status') && sentSt !== '' && p.status !== sentSt) p.status = sentSt;
    } else {
        if (own(p, 'receivedQty')) { if (!isZero(p.receivedQty)) lostRq = p.receivedQty; delete p.receivedQty; }
        if (own(p, 'status') && !KEEP_STATUS.includes(sentSt)) { lostSt = sentSt; delete p.status; }
    }
    const lostOther = [];
    SERVER_ONLY.forEach(f => { if (own(p, f)) { if (!emptyish(p[f])) lostOther.push(f); delete p[f]; } });
    return { lostSt, lostRq, lostOther };
};
