# Dependency audit and remediation

Baseline: npm audit on the PR #7 dependency tree reported 21 vulnerable packages (2 low, 9 moderate, 8 high, 2 critical). The dependency candidate workflow [46179880843](https://github.com/Aryan10Ben/fleabag-cat-prep-platform/actions/runs/46179880843) generated the lockfile using the npm registry, explicit Next.js 16.4.6 / eslint-config-next 16.4.6 / KaTeX 0.19.1 upgrades and non-forced npm audit fix with scripts disabled. The candidate audit returned zero vulnerabilities at the time of execution. This is not proof that the application has no security bugs. The actual install, build, browser and integration checks are release prerequisites.

| Package | Highest severity | Relationship | Affected range | Candidate root version |
|---|---|---|---|---|
| @typescript-eslint/eslint-plugin | moderate | Transitive | 6.16.0 - 8.72.2 | 8.74.0 |
| @typescript-eslint/parser | moderate | Transitive | 6.16.0 - 8.72.2 | 8.74.0 |
| @typescript-eslint/type-utils | moderate | Transitive | 6.16.0 - 8.72.2 | 8.74.0 |
| @typescript-eslint/typescript-estree | moderate | Transitive | 6.16.0 - 8.72.2 | 8.74.0 |
| @typescript-eslint/utils | moderate | Transitive | 6.16.0 - 8.72.2 | 8.74.0 |
| baseline-browser-mapping | moderate | Transitive | >=2.0.0 <2.11.0 | 2.11.40 |
| brace-expansion | high | Transitive | <=1.1.20 || 3.0.0 - 5.0.11 | 1.1.22 |
| browserslist | high | Transitive | <=4.28.6 | 4.29.6 |
| esbuild | low | Transitive | 0.27.3 - 0.28.0 | 0.28.2 |
| js-yaml | high | Transitive | 4.0.0 - 4.3.1 | 4.3.2 |
| katex | low | Direct | 0.11.0 - 0.18.1 | 0.19.1 |
| minimatch | moderate | Transitive | 7.0.0 - 11.0.0 | 3.1.5 |
| nanoid | high | Transitive | <=3.3.17 | 3.3.20 |
| next | critical | Direct | 9.3.4-canary.0 - 16.4.4 | 16.4.6 |
| next-auth | critical | Direct | <=4.24.14 | 4.24.15 |
| postcss | high | Transitive | <=8.5.22 | 8.5.23 |
| sharp | high | Transitive | <=0.35.5-rc.1 | 0.35.6 |
| source-map-js | high | Transitive | 1.0.0 - 1.2.1 | 1.2.4 |
| typescript-eslint | moderate | Transitive | <=8.72.2 | 8.74.0 |
| uuid | moderate | Transitive | <11.1.1 | 11.1.1 |
| zod | high | Transitive | <4.6.6 | 4.6.7 |

NextAuth remains within its declared major range; lockfile resolved version: 4.24.15. Next.js and KaTeX are explicit upgrades and need UI / math / auth regression tests. Some packages are nested multiple times; root version alone is not a guarantee of remediation. Audit results apply to the entire generated lockfile. Development versus runtime reachability needs separate assessment, but the candidate audit reports no remaining known advisories.

Release gate: npm ci, lint, unit tests, build, isolated database browser/API regression and npm audit --audit-level=high. Rollback: revert package.json and package-lock.json together to the previous verified commit, rerun checks, and do not restore a vulnerable release without risk review. No production deployment or database migration authorized.
