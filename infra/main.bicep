targetScope = 'subscription'

@description('Existing website resource group. Keep its name and location unchanged during adoption.')
param resourceGroupName string

param location string
param staticSiteName string
param dnsZoneName string

@secure()
@minLength(1)
@description('Existing public apex TXT verification value, read from Azure rather than committed to Git.')
param apexVerificationTxt string

resource websiteGroup 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: resourceGroupName
  location: location
  tags: {}
}

module website './modules/website.bicep' = {
  name: 'website'
  scope: websiteGroup
  params: {
    location: location
    staticSiteName: staticSiteName
    dnsZoneName: dnsZoneName
    apexVerificationTxt: apexVerificationTxt
  }
}

output staticSiteId string = website.outputs.staticSiteId
output defaultHostname string = website.outputs.defaultHostname
output dnsNameServers array = website.outputs.dnsNameServers
