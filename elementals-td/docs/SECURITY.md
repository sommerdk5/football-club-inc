# Security report (design level – not yet exploit-tested)

## Model
* **Server authority.** Clients send intents only. Gold, income, lives, placement, upgrades, sales, sends, damage, eliminations and results exist only on the server (`Logic/Match`, `Logic/Board`).
* **Validation.** `server/Services/SecurityService.luau` checks every client→server remote: argument count, flat tables only, integer coordinates 1..20, element and monster whitelists (purchasable only), quantity ∈ {1,5,10,"MAX"}, string length limits, NaN/inf rejection, sequence numbers. The logic layer validates again (bounds, ownership, affordability), so a validator gap does not become an exploit by itself.
* **Rate limits.** Per player and per remote token buckets (`Net/Remotes.luau` `RATE`). Dropped events add to a decaying abuse score; sustained abuse kicks the player and logs why. Rejection replies are themselves throttled.
* **Economy integrity.** Payouts that must happen once (income per wave, wave-clear bonus) carry ledger keys; spending rejects negative and fractional amounts; sends are capped and never charged for undeliverable monsters; selling refunds 75 % so build/sell loops lose gold.
* **Results.** `Match.takeResultsOnce()` hands results over once; profiles store the last 20 match ids and ignore repeats; DataStore writes use `UpdateAsync` with a session lock.
* **Information hiding.** Opponents' gold is never sent; incoming attacks reveal no type or count.
* **Match isolation.** One match per reserved server; the match server reads its roster from MemoryStore by its own server id, not from client teleport data.

## Open items
* No exploit session with a modified client has been run (release gate 2).
* Sanctions beyond kicking (temporary/permanent bans, Decision 65) need an owner-approved policy; Roblox's Ban API can implement it.
* Rating manipulation protections are post-alpha (Q-RANK).
* Robux purchases are not implemented; when they are, `ProcessReceipt` must grant idempotently by `PurchaseId`.
