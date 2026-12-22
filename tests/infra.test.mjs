import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

function compile(file) {
  return JSON.parse(
    execFileSync("az", ["bicep", "build", "--file", file, "--stdout"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 5 * 1024 * 1024,
    }),
  );
}

function resource(template, type, name) {
  const found = template.resources.find(
    (item) => item.type === type && (!name || item.name === name),
  );
  assert.ok(found, `expected ${type} ${name ?? ""}`);
  return found;
}

test("website adoption preserves the existing architecture without provisioning monitoring", () => {
  const template = compile("infra/main.bicep");
  assert.match(template.$schema, /subscriptionDeploymentTemplate/);
  const group = resource(template, "Microsoft.Resources/resourceGroups");
  assert.equal(group.name, "[parameters('resourceGroupName')]");
  assert.equal(template.parameters.apexVerificationTxt.type, "securestring");
  const deployment = resource(template, "Microsoft.Resources/deployments");
  assert.equal(deployment.properties.mode, "Incremental");
  const website = deployment.properties.template;
  assert.equal(website.resources.length, 7);
  assert.ok(
    website.resources.every(
      (item) =>
        item.type.startsWith("Microsoft.Web/staticSites") ||
        item.type.startsWith("Microsoft.Network/dnsZones"),
    ),
  );
  const site = resource(website, "Microsoft.Web/staticSites");
  assert.deepEqual(site.sku, { name: "Free", tier: "Free" });
  assert.equal(site.properties.branch, "main");
  assert.equal(
    site.properties.repositoryUrl,
    "https://github.com/AntonioRib/antonioribei.ro",
  );
  assert.equal(site.properties.stagingEnvironmentPolicy, "Enabled");
  assert.equal(site.properties.enterpriseGradeCdnStatus, "Disabled");
  assert.equal(
    site.properties.buildProperties.skipGithubActionWorkflowGeneration,
    true,
  );
  assert.ok(!("repositoryToken" in site.properties));

  const alias = resource(website, "Microsoft.Network/dnsZones/A");
  assert.equal(alias.properties.TTL, 3600);
  assert.match(
    alias.properties.targetResource.id,
    /Microsoft.Web\/staticSites/,
  );
  const cname = resource(website, "Microsoft.Network/dnsZones/CNAME");
  assert.match(cname.properties.CNAMERecord.cname, /defaultHostname/);
  const txt = resource(website, "Microsoft.Network/dnsZones/TXT");
  assert.deepEqual(txt.properties.TXTRecords, [
    { value: ["[parameters('apexVerificationTxt')]"] },
  ]);
  const domains = website.resources.filter(
    (item) => item.type === "Microsoft.Web/staticSites/customDomains",
  );
  assert.equal(domains.length, 2);
  assert.deepEqual(
    domains.map((item) => item.properties.validationMethod).sort(),
    ["cname-delegation", "dns-txt-token"],
  );
});

test("monitoring requires explicit limits and scopes all budget notifications to monitoring", () => {
  const template = compile("infra/monitoring.bicep");
  assert.equal(template.resources.length, 4);
  assert.equal(template.parameters.budgetAlertEmail.type, "securestring");
  for (const name of [
    "budgetAlertEmail",
    "budgetStartDate",
    "dailyIngestionCapMb",
    "retentionInDays",
  ]) {
    assert.ok(
      !("defaultValue" in template.parameters[name]),
      `${name} must be chosen explicitly`,
    );
  }
  assert.equal(template.parameters.dailyIngestionCapMb.minValue, 24);
  assert.equal(template.parameters.dailyIngestionCapMb.maxValue, 999);
  const workspace = resource(
    template,
    "Microsoft.OperationalInsights/workspaces",
  );
  assert.equal(workspace.properties.sku.name, "PerGB2018");
  assert.equal(workspace.properties.features.disableLocalAuth, true);
  assert.equal(
    workspace.properties.features.immediatePurgeDataOn30Days,
    "[equals(parameters('retentionInDays'), 30)]",
  );
  assert.match(
    workspace.properties.workspaceCapping.dailyQuotaGb,
    /json\(format\('0\.\{0\}', padLeft/,
  );
  assert.ok(
    !JSON.stringify(workspace.properties.workspaceCapping).includes("div("),
  );
  const insights = resource(template, "Microsoft.Insights/components");
  assert.match(
    insights.properties.WorkspaceResourceId,
    /Microsoft.OperationalInsights\/workspaces/,
  );
  assert.equal(insights.properties.DisableIpMasking, false);
  assert.equal(insights.properties.DisableLocalAuth, false);
  const tables = resource(
    template,
    "Microsoft.OperationalInsights/workspaces/tables",
  );
  assert.deepEqual(template.variables.browserTelemetryTables, [
    "AppBrowserTimings",
    "AppDependencies",
    "AppEvents",
    "AppExceptions",
    "AppMetrics",
    "AppPageViews",
    "AppTraces",
  ]);
  assert.equal(
    tables.properties.retentionInDays,
    "[parameters('retentionInDays')]",
  );
  assert.equal(
    tables.properties.totalRetentionInDays,
    "[parameters('retentionInDays')]",
  );
  assert.ok(
    tables.dependsOn.some((value) =>
      value.includes("Microsoft.Insights/components"),
    ),
  );

  const budget = resource(template, "Microsoft.Consumption/budgets");
  assert.equal(template.parameters.monthlyBudgetAmount.defaultValue, 2);
  assert.equal(budget.properties.timeGrain, "Monthly");
  const filter = budget.properties.filter.dimensions;
  assert.equal(filter.name, "ResourceId");
  assert.equal(filter.values.length, 2);
  assert.ok(
    filter.values.every((value) =>
      /Microsoft.(OperationalInsights|Insights)\//.test(value),
    ),
  );
  const notifications = Object.values(budget.properties.notifications);
  assert.equal(notifications.length, 4);
  assert.deepEqual(
    notifications
      .filter((item) => item.thresholdType === "Actual")
      .map((item) => item.threshold)
      .sort((a, b) => a - b),
    [50, 80, 100],
  );
  assert.ok(notifications.every((item) => item.enabled));
  assert.ok(
    notifications.every(
      (item) => item.contactEmails[0] === "[parameters('budgetAlertEmail')]",
    ),
  );
  assert.equal(
    notifications.find((item) => item.thresholdType === "Forecasted").threshold,
    100,
  );
  assert.ok(!JSON.stringify(template.outputs).includes("ConnectionString"));
});

test("production parameters retain adopted resource names and keep verification input out of Git", () => {
  const compiled = JSON.parse(
    execFileSync(
      "az",
      [
        "bicep",
        "build-params",
        "--file",
        "infra/production.bicepparam",
        "--stdout",
      ],
      {
        cwd: root,
        encoding: "utf8",
        env: {
          ...process.env,
          AZURE_DNS_APEX_VERIFICATION_TXT: "synthetic-validation-value",
        },
      },
    ),
  );
  const parameters = JSON.parse(compiled.parametersJson).parameters;
  assert.equal(parameters.resourceGroupName.value, "AntonioRibei.ro");
  assert.equal(parameters.staticSiteName.value, "AntonioRibei-ro");
  assert.equal(parameters.dnsZoneName.value, "antonioribei.ro");
  assert.equal(parameters.location.value, "westeurope");
  assert.equal(
    parameters.apexVerificationTxt.value,
    "synthetic-validation-value",
  );
});

test("monitoring example is intentionally not deployable before decisions", async () => {
  const example = JSON.parse(
    await readFile(
      new URL("../infra/monitoring.parameters.example.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(example.parameters.dailyIngestionCapMb.value, 0);
  assert.equal(example.parameters.retentionInDays.value, 0);
  assert.match(example.parameters.budgetAlertEmail.value, /REPLACE/);
});
