# Azure infrastructure

Run commands from the repository root with Azure CLI and Bicep installed.
`npm run test:infra` compiles the templates with synthetic inputs and checks
their scope and safeguards without deploying resources.

## Hosting and DNS

`main.bicep` declares the resource group at subscription scope.
`modules/website.bicep` manages the Static Web App, Azure DNS zone, apex alias,
`www` CNAME, verification TXT record and both custom domains. Registrar
delegation and GitHub credentials are outside the templates.

`production.bicepparam` targets existing resources by name and location.
For another site, use a local `*.local.bicepparam` file and change the repository
URL in the website module. Do not regenerate the GitHub workflow or rotate the
deployment token as part of infrastructure adoption.

Sign in and set `AZURE_SUBSCRIPTION_ID` to the intended subscription and
`AZURE_DNS_APEX_VERIFICATION_TXT` to the existing verification value. Preview
changes before applying anything:

```sh
az deployment sub what-if \
  --subscription "$AZURE_SUBSCRIPTION_ID" \
  --location westeurope \
  --parameters infra/production.bicepparam
```

Incremental deployment can still reset properties. Stop if the preview would
replace resources, change tags, overwrite unrelated TXT values, alter domain
bindings or disconnect the repository. Verify DNS delegation and HTTPS for
both domains after any approved change.

## Optional monitoring

`monitoring.bicep` is a separate resource-group deployment for Log Analytics,
Application Insights and budget notifications. It does not install a browser
SDK. See [measurement scope](../docs/telemetry-plan.md).

Copy `monitoring.parameters.example.json` to `infra/monitoring.local.json`.
Replace the placeholders and zero values with a notification address, the
first day of the deployment month in UTC, a daily ingestion limit in decimal
MB and an allowed retention period. Review the budget in the subscription's
billing currency. Alerts do not stop charges, and ingestion caps can overshoot.

```sh
az deployment group what-if \
  --subscription "$AZURE_SUBSCRIPTION_ID" \
  --resource-group "$AZURE_RESOURCE_GROUP" \
  --template-file infra/monitoring.bicep \
  --parameters @infra/monitoring.local.json
```

Set `AZURE_RESOURCE_GROUP` to the intended group before running the preview.
Check the budget filter, notification delivery and table-specific retention
separately. Keep local parameters, exports and deployment output out of Git.
