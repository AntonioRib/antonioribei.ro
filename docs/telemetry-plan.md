# Website measurement

Use **Monitoring > Metrics** on the Azure Static Web App. Select `SiteHits`
with daily granularity and **Sum** for request trends. Use `BytesSent`
separately for bandwidth.

Hits include assets and automated requests. Caching also affects totals.
These metrics do not count unique visitors or provide per-page views.
Missing data is not a measured zero.

The site does not load a browser analytics SDK or export raw request logs.
Provisioning [monitoring infrastructure](../infra/README.md) does not change
that decision. Review privacy, consent, data minimization, retention and costs
before adding any visitor-level collection.
