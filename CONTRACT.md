# Contract

A store is `{ jobs: [{ id, parts: [], logs: [] }], stock: [{ id, inStock, reserved }] }`. Free units of a row = `inStock - reserved`.
A part: `{ id, source, stockRowId, quantity, status, holdReleased, receivedQty, ... }`. A part "from a stock row" has `source`
exactly `'STOCK'` and a `stockRowId`.

## Yours
- `cleanAddedPart(part, receiptOnly)` (src/cleanPart.js): changes a part that is being ADDED, in place, and returns
  `{ lostSt, lostRq, lostOther }`: the canonical status, the received quantity and the names of other fields taken away
  (`''`, `undefined`, `[]` when nothing was). `receiptOnly` is true for `saveJob` and `addPart`, false for `editLine`.
  Sample: `cleanAddedPart({ status: 'Awarded' }, true)` leaves `{}` and returns `{ lostSt: 'AWARDED', lostRq: undefined, lostOther: [] }`.
- `addPart(store, jobId, part)` (src/addPart.js): `{ status: 200, body: job }`, or `{ status: 400 | 404, body: { error } }` with nothing changed.

## Stand-ins (leave unchanged)
- `saveJob(store, jobId, parts)` and `editLine(store, jobId, parts)` (src/saveJob.js): store the sent list of parts; a part whose
  `id` is not stored yet is an added one and goes through `cleanAddedPart`. Same answers as `addPart`.
- `finish(store, job, parts, dropped)` (src/stock.js): gives a part without a status `NEW`, turns `NEW` / `PENDING_OFFER` of a part
  from a stock row into `RESERVED`, sets or removes `holdReleased` itself (what the caller sent does not count), refuses more units
  than are free, books the units, and adds one line to `job.logs` when `dropped` is above 0.
  A `CANCELLED` part from a stock row with `holdReleased: true` holds 0 units.
- `refuse(error)` (src/stock.js): returns `{ status: 400, body: { error } }`.
