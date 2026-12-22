param location string
param staticSiteName string
param dnsZoneName string

@secure()
@minLength(1)
param apexVerificationTxt string

resource staticSite 'Microsoft.Web/staticSites@2024-11-01' = {
  name: staticSiteName
  location: location
  tags: {}
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    repositoryUrl: 'https://github.com/AntonioRib/antonioribei.ro'
    branch: 'main'
    provider: 'GitHub'
    allowConfigFileUpdates: true
    stagingEnvironmentPolicy: 'Enabled'
    enterpriseGradeCdnStatus: 'Disabled'
    buildProperties: {
      skipGithubActionWorkflowGeneration: true
    }
  }
}

resource dnsZone 'Microsoft.Network/dnsZones@2018-05-01' = {
  name: dnsZoneName
  location: 'global'
  tags: {}
  properties: {
    zoneType: 'Public'
  }
}

resource apexAlias 'Microsoft.Network/dnsZones/A@2018-05-01' = {
  parent: dnsZone
  name: '@'
  properties: {
    TTL: 3600
    targetResource: {
      id: staticSite.id
    }
  }
}

resource wwwAlias 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: dnsZone
  name: 'www'
  properties: {
    TTL: 3600
    CNAMERecord: {
      cname: staticSite.properties.defaultHostname
    }
  }
}

resource apexVerification 'Microsoft.Network/dnsZones/TXT@2018-05-01' = {
  parent: dnsZone
  name: '@'
  properties: {
    TTL: 3600
    TXTRecords: [
      {
        value: [
          apexVerificationTxt
        ]
      }
    ]
  }
}

resource apexDomain 'Microsoft.Web/staticSites/customDomains@2024-11-01' = {
  parent: staticSite
  name: dnsZoneName
  properties: {
    validationMethod: 'dns-txt-token'
  }
  dependsOn: [
    apexAlias
    apexVerification
  ]
}

resource wwwDomain 'Microsoft.Web/staticSites/customDomains@2024-11-01' = {
  parent: staticSite
  name: 'www.${dnsZoneName}'
  properties: {
    validationMethod: 'cname-delegation'
  }
  dependsOn: [
    wwwAlias
  ]
}

output staticSiteId string = staticSite.id
output defaultHostname string = staticSite.properties.defaultHostname
output dnsNameServers array = dnsZone.properties.nameServers
