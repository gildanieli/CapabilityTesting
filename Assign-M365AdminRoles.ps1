# Assign-M365AdminRoles.ps1
# Assigns a predefined set of M365 admin roles to a specified user via Microsoft Graph.
#
# Prerequisites:
#   Install-Module Microsoft.Graph -Scope CurrentUser
#
# Usage:
#   .\Assign-M365AdminRoles.ps1 -UserPrincipalName "newuser@yourdomain.com"

[CmdletBinding()]
param (
    [Parameter(Mandatory = $true)]
    [string]$UserPrincipalName
)

# Roles to assign
$RoleDisplayNames = @(
    "User Administrator",
    "Authentication Administrator",
    "Teams Administrator",
    "Exchange Administrator",
    "Intune Administrator",
    "Reports Reader"
)

# Connect to Microsoft Graph with the required scopes
Write-Host "Connecting to Microsoft Graph..." -ForegroundColor Cyan
Connect-MgGraph -Scopes "RoleManagement.ReadWrite.Directory", "User.Read.All" -ErrorAction Stop

# Resolve the target user
Write-Host "Looking up user: $UserPrincipalName" -ForegroundColor Cyan
$User = Get-MgUser -UserId $UserPrincipalName -ErrorAction Stop
Write-Host "Found user: $($User.DisplayName) ($($User.Id))" -ForegroundColor Green

foreach ($RoleName in $RoleDisplayNames) {
    # Find the built-in directory role template
    $RoleTemplate = Get-MgDirectoryRoleTemplate |
        Where-Object { $_.DisplayName -eq $RoleName }

    if (-not $RoleTemplate) {
        Write-Warning "Role template not found for '$RoleName'. Skipping."
        continue
    }

    # Activate the role if it isn't already active in the tenant
    $DirectoryRole = Get-MgDirectoryRole -Filter "roleTemplateId eq '$($RoleTemplate.Id)'" -ErrorAction SilentlyContinue

    if (-not $DirectoryRole) {
        Write-Host "Activating role '$RoleName'..." -ForegroundColor Yellow
        $DirectoryRole = New-MgDirectoryRole -RoleTemplateId $RoleTemplate.Id -ErrorAction Stop
    }

    # Check whether the user already has this role
    $ExistingMember = Get-MgDirectoryRoleMember -DirectoryRoleId $DirectoryRole.Id |
        Where-Object { $_.Id -eq $User.Id }

    if ($ExistingMember) {
        Write-Host "User already has role '$RoleName'. Skipping." -ForegroundColor Yellow
        continue
    }

    # Assign the role
    $Body = @{
        "@odata.id" = "https://graph.microsoft.com/v1.0/directoryObjects/$($User.Id)"
    }

    New-MgDirectoryRoleMemberByRef -DirectoryRoleId $DirectoryRole.Id -BodyParameter $Body -ErrorAction Stop
    Write-Host "Assigned role: $RoleName" -ForegroundColor Green
}

Write-Host "`nAll role assignments complete for $UserPrincipalName." -ForegroundColor Cyan
Disconnect-MgGraph
