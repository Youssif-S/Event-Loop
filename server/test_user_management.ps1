# Test User Management API

$baseUrl = "http://localhost:4000/api/auth"

Write-Host "=== Testing User Management API ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Login as admin
Write-Host "1. Logging in as admin..." -ForegroundColor Yellow
$loginBody = @{
    email = "admin@guc.edu.eg"
    password = "adminman"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/login" -Method POST -Body $loginBody -ContentType "application/json"
    $token = $loginResponse.token
    Write-Host "   Success! Admin logged in" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "   Failed to login: $_" -ForegroundColor Red
    exit 1
}

# Step 2: List all users
Write-Host "2. Fetching all users..." -ForegroundColor Yellow
$headers = @{
    Authorization = "Bearer $token"
}

try {
    $usersResponse = Invoke-RestMethod -Uri "$baseUrl/users" -Method GET -Headers $headers
    $users = $usersResponse.users
    Write-Host "   Found $($users.Count) users" -ForegroundColor Green
    Write-Host ""
    
    Write-Host "Users List:" -ForegroundColor Cyan
    foreach ($user in $users) {
        $name = if ($user.firstName) { "$($user.firstName) $($user.lastName)" } elseif ($user.companyName) { $user.companyName } else { "N/A" }
        $status = if ($user.isBlocked) { "BLOCKED" } else { "ACTIVE" }
        $verified = if ($user.isVerified) { "Verified" } else { "Unverified" }
        
        Write-Host "  - $name ($($user.email))" -ForegroundColor White
        Write-Host "    Role: $($user.role) | Status: $status | $verified" -ForegroundColor Gray
    }
    Write-Host ""
} catch {
    Write-Host "   Failed to fetch users: $_" -ForegroundColor Red
    exit 1
}

# Step 3: Filter by role
Write-Host "3. Filtering users by role (students only)..." -ForegroundColor Yellow
try {
    $studentsResponse = Invoke-RestMethod -Uri "$baseUrl/users?role=student" -Method GET -Headers $headers
    Write-Host "   Found $($studentsResponse.users.Count) students" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "   Failed to filter users: $_" -ForegroundColor Red
}

# Step 4: Filter by status
Write-Host "4. Filtering users by status (active only)..." -ForegroundColor Yellow
try {
    $activeResponse = Invoke-RestMethod -Uri "$baseUrl/users?status=active" -Method GET -Headers $headers
    Write-Host "   Found $($activeResponse.users.Count) active users" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "   Failed to filter users: $_" -ForegroundColor Red
}

# Step 5: Search users
Write-Host "5. Searching for users with keyword 'admin'..." -ForegroundColor Yellow
try {
    $searchResponse = Invoke-RestMethod -Uri "$baseUrl/users?search=admin" -Method GET -Headers $headers
    Write-Host "   Found $($searchResponse.users.Count) users matching 'admin'" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "   Failed to search users: $_" -ForegroundColor Red
}

# Step 6: Block a user (if there's a non-admin user)
$nonAdminUser = $users | Where-Object { $_.role -ne 'admin' -and -not $_.isBlocked } | Select-Object -First 1
if ($nonAdminUser) {
    Write-Host "6. Blocking user: $($nonAdminUser.email)..." -ForegroundColor Yellow
    try {
        $blockResponse = Invoke-RestMethod -Uri "$baseUrl/users/$($nonAdminUser.id)/block" -Method POST -Headers $headers
        Write-Host "   User blocked successfully!" -ForegroundColor Green
        Write-Host "   Status: $(if ($blockResponse.user.isBlocked) { 'BLOCKED' } else { 'ACTIVE' })" -ForegroundColor Gray
        Write-Host ""
        
        # Step 7: Unblock the user
        Write-Host "7. Unblocking user: $($nonAdminUser.email)..." -ForegroundColor Yellow
        try {
            $unblockResponse = Invoke-RestMethod -Uri "$baseUrl/users/$($nonAdminUser.id)/unblock" -Method POST -Headers $headers
            Write-Host "   User unblocked successfully!" -ForegroundColor Green
            Write-Host "   Status: $(if ($unblockResponse.user.isBlocked) { 'BLOCKED' } else { 'ACTIVE' })" -ForegroundColor Gray
            Write-Host ""
        } catch {
            Write-Host "   Failed to unblock user: $_" -ForegroundColor Red
        }
    } catch {
        Write-Host "   Failed to block user: $_" -ForegroundColor Red
    }
} else {
    Write-Host "6. No non-admin users available to test block/unblock" -ForegroundColor Gray
    Write-Host ""
}

Write-Host "=== Test Complete ===" -ForegroundColor Cyan
