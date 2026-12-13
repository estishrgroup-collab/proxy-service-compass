# Website purchasing plan

## Customer experience

- Repair the existing live storefront so visitors can browse Turbo and Exclusive inventory by country, city, or ZIP.
- Add website sign-up and sign-in, a prepaid balance, and a customer area for orders and delivered SOCKS5 credentials.
- Replace Telegram-only purchase buttons with website checkout for signed-in customers, while keeping Telegram available as an alternative.
- Preserve the confirmed 2x wholesale markup, Exclusive rental durations, automatic supplier purchase, and automatic refund on fulfillment failure.

## Payments

- Use the payment method selected in the open question.
- Crypto remains the current choice. Real crypto top-ups require a payment processor and its credentials; no payment will be simulated or marked complete without a verified provider callback.
- If card checkout is selected instead, use the recommended built-in Stripe integration and complete its separate setup and product configuration.

## Technical work

- Add protected website wallet and order records, with customer-only read access and server-only balance changes.
- Reuse supplier search, pricing, purchasing, and refund logic through authenticated server functions.
- Add unique page metadata, focused tests for website purchasing rules, and browser verification of the customer flow.

## Verification

- Run the relevant tests and check the preview for build and runtime errors.
- Exercise live browsing and sign-in; verify a real purchase only when a funded payment method and supplier balance are available, without spending money without approval.
