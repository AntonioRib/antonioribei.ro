using './main.bicep'

param resourceGroupName = 'AntonioRibei.ro'
param location = 'westeurope'
param staticSiteName = 'AntonioRibei-ro'
param dnsZoneName = 'antonioribei.ro'
param apexVerificationTxt = readEnvironmentVariable('AZURE_DNS_APEX_VERIFICATION_TXT')
