# KAN-8: show that checkout can pass its schema and still sell the wrong quantity

This is an **intentional regression for the disposable ShopLite fixture**, not a production change. Keep the pull request open and unmerged. Compare the candidate with the exact base commit supplied with the demo.

## Expected change and evidence

| Layer | Anchor | Expected observation |
| --- | --- | --- |
| UI source (r1) | `src/main.jsx`, `Storefront.placeOrder` | Candidate still shows cart quantity 2 and $25.00, but maps the quantity sent in each checkout item to 1. |
| HTTP (r1 proxy → r2 Orders) | Browser `POST /api/orders/orders` → service `POST /orders` | Same route and valid positive-integer request schema. Base sends `items[0].quantity = 2`; candidate sends `1`. |
| Downstream business behavior (r2, r3, r4) | order creation, total, fulfillment, stock | Predicted from implementation: a $12.50 order and one unit reserved instead of $25.00 and two; this test stops at the first wrong request, so the downstream prediction is not its receipt. |
| Functional test (r11) | `tests/checkout.spec.ts`, “checkout sends quantity two to Orders and Worker reserves stock” | Base passes; candidate fails at the exact HTTP body assertion, not at rollout, authentication, or a mock intercept. |

A source graph may show the changed file and recognized related nodes; the browser assertion is the verification of this behavior. Do not treat a passing schema comparison or missing graph edge as proof that checkout behavior is correct.

## Reproduce

1. Start a fresh isolated synthetic ShopLite stack (r5) with r1 at the base SHA and the same pinned r2–r17 artifacts you will use for the candidate. Use a fresh broker and data directories. Install dependencies from lockfiles; no external accounts.
2. In the dedicated r11 repository run:

   ```sh
   ALLOW_SHOPLITE_TEST_WRITES=1 UI_URL=http://127.0.0.1:48101 \
     npm test -- --grep 'checkout sends quantity two'
   ```

3. Stop only the fixture services this run owns. Use a new disposable stack with r1 at the candidate SHA; leave every other service revision and fixture setup the same. Run the command again. Expected exit status: base 0, candidate nonzero at the payload assertion, with Expected 2 and Received 1.
4. Use a new base checkout or worktree for reset; do not merge the candidate or force-reset anybody’s checkout. The proposed correction is to preserve the actual cart quantity in the request.
