# Testing guide

CI uses Ubuntu 24.04, Node, a disposable PostgreSQL service and synthetic seed accounts. See .github/workflows/ci.yml.

```bash
npm ci
npm run lint
npm run test:unit
npm run build
npm run test:e2e
npm audit --audit-level=high
```

Run schema setup and seed only against a new local/disposable DB. CI explicitly checks isolation for API fixtures and question structural auditing. The production build includes type validation; a separate tsc gate can be added if it provides distinct checks. Do not silently skip tests. Unit suites cover scoring, question projection, safe arithmetic, validation, math rendering, question quality and local/simulated shared rate limiting. Integration fixtures check result ownership and repeated submission keys, including legitimate retakes. Browser tests currently cover landing/auth, dashboard entry, mock and PYQ catalogs and profile sync. They do not constitute full desktop/mobile exam navigation, real Redis integration, transaction failure injection or visual coverage. Add those tests before claiming the full roadmap is complete. Capture logs, exact commit and CI result for each change.
