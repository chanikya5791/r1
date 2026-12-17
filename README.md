# ShopLite storefront

A React/Vite browser storefront for the synthetic ShopLite service network. Uses REST against Users (customer sign-in), Catalog (SKU search), and Orders (checkout and order status). The live browser tests are in r11. No browser request mocking is used.

From this repository: `npm ci && npm start`. Start the fixture services first, or set `USERS_API_URL`, `CATALOG_API_URL`, `ORDERS_API_URL` before starting Vite. `npm run build` outputs static assets; a matching same-origin REST relay is still required with static hosting.
