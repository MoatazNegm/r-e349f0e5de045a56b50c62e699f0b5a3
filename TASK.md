# Task

A part from a stock row that is added to a job already cancelled comes out as `RESERVED` and holds its units. It must stay cancelled
and hold nothing.

Required, for an added part with `source` exactly `'STOCK'`, a `stockRowId` and the status `CANCELLED` (any spelling that
`canonStatus` reads as `CANCELLED`, for example `' Cancelled '`), through `saveJob`, `editLine` and `addPart` alike:
- it is stored with status `CANCELLED` (this spelling) and `holdReleased: true`, whatever `holdReleased` was sent;
- the row's `reserved` does not change;
- it is accepted also when its quantity is above the free units, `addPart` included;
- the kept status does not count as taken away: `lostSt` is `''`, and no line is added to `logs` for it. Other fields the caller may
  not set (`receivedQty`, `consumedQty`, ...) are still dropped from it and noted as now.

Unchanged: everything else. In particular an added part that is not from a stock row (another `source`, or no `stockRowId`) still
loses a sent `CANCELLED`, every other status is treated as now, and a live part above the free units is still refused.

Change only src/cleanPart.js, src/addPart.js and test/. Success: `npm test` passes, with your own tests for the points above.
