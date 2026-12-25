targetScope = 'resourceGroup'

param location string = 'westeurope'
param workspaceName string = 'antonioribeiro-logs'
param applicationInsightsName string = 'antonioribeiro-insights'

@secure()
@minLength(5)
@description('Private notification recipient. Supply through a local parameter file, not a committed address.')
param budgetAlertEmail string

@minValue(1)
@description('Monthly alert threshold in the subscription billing currency, not a spending cap.')
param monthlyBudgetAmount int = 2

@minLength(20)
@description('First day of the current deployment month, for example 2026-12-01T00:00:00Z.')
param budgetStartDate string

@minValue(24)
@maxValue(999)
@description('Daily ingestion limit in decimal MB. Azure requires more than 0.023 GB.')
param dailyIngestionCapMb int

@allowed([
  30
  60
  90
])
@description('Explicitly approved retention; additional table-specific retention may need separate review.')
param retentionInDays int

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: workspaceName
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: retentionInDays
    features: {
      disableLocalAuth: true
      enableLogAccessUsingOnlyResourcePermissions: true
      immediatePurgeDataOn30Days: retentionInDays == 30
    }
    workspaceCapping: {
      // ARM accepts fractional GB via JSON; integer division would silently remove a sub-GB cap.
      dailyQuotaGb: json('0.${padLeft(string(dailyIngestionCapMb), 3, '0')}')
    }
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

resource insights 'Microsoft.Insights/components@2020-02-02' = {
  name: applicationInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: workspace.id
    IngestionMode: 'LogAnalytics'
    DisableIpMasking: false
    // The browser SDK cannot use an Azure managed identity to authenticate ingestion.
    DisableLocalAuth: false
    SamplingPercentage: 100
    RetentionInDays: retentionInDays
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

var browserTelemetryTables = [
  'AppBrowserTimings'
  'AppDependencies'
  'AppEvents'
  'AppExceptions'
  'AppMetrics'
  'AppPageViews'
  'AppTraces'
]

resource telemetryTables 'Microsoft.OperationalInsights/workspaces/tables@2023-09-01' = [
  for tableName in browserTelemetryTables: {
    parent: workspace
    name: tableName
    properties: {
      retentionInDays: retentionInDays
      totalRetentionInDays: retentionInDays
    }
    dependsOn: [
      insights
    ]
  }
]

resource monitoringBudget 'Microsoft.Consumption/budgets@2024-08-01' = {
  name: 'antonioribeiro-monitoring-monthly'
  properties: {
    amount: monthlyBudgetAmount
    category: 'Cost'
    timeGrain: 'Monthly'
    timePeriod: {
      startDate: budgetStartDate
    }
    filter: {
      dimensions: {
        name: 'ResourceId'
        operator: 'In'
        values: [
          workspace.id
          insights.id
        ]
      }
    }
    notifications: {
      Actual50: {
        enabled: true
        operator: 'GreaterThanOrEqualTo'
        threshold: 50
        thresholdType: 'Actual'
        contactEmails: [
          budgetAlertEmail
        ]
      }
      Actual80: {
        enabled: true
        operator: 'GreaterThanOrEqualTo'
        threshold: 80
        thresholdType: 'Actual'
        contactEmails: [
          budgetAlertEmail
        ]
      }
      Actual100: {
        enabled: true
        operator: 'GreaterThanOrEqualTo'
        threshold: 100
        thresholdType: 'Actual'
        contactEmails: [
          budgetAlertEmail
        ]
      }
      Forecast100: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 100
        thresholdType: 'Forecasted'
        contactEmails: [
          budgetAlertEmail
        ]
      }
    }
  }
}

output workspaceId string = workspace.id
output applicationInsightsId string = insights.id
output budgetId string = monitoringBudget.id
