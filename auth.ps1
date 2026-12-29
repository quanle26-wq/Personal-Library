$accountFile = Join-Path $dataFolder 'tai-khoan.json'
$sessionName = "moc_session_$Port"
$cookieOptions = 'Path=/api; HttpOnly; SameSite=Strict'
$sessions = @{}
$failureTimes = [Collections.Generic.List[datetime]]::new()
$passwordIterations = 600000

function Get-RandomBytes {
    param([int] $Length)
    $bytes = [byte[]]::new($Length)
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    return ,$bytes
}

function Get-PasswordHash {
    param([string] $Password, [byte[]] $Salt)
    $derive = [Security.Cryptography.Rfc2898DeriveBytes]::new(
        $Password, $Salt, $passwordIterations, [Security.Cryptography.HashAlgorithmName]::SHA256
    )
    try { return ,($derive.GetBytes(32)) } finally { $derive.Dispose() }
}

function Test-Password {
    param([string] $Password, $Account)
    $salt = if ($Account) { [Convert]::FromBase64String($Account.salt) } else { [byte[]]::new(16) }
    $expected = if ($Account) { [Convert]::FromBase64String($Account.hash) } else { [byte[]]::new(32) }
    $actual = Get-PasswordHash $Password $salt
    if ($expected.Length -ne $actual.Length) { return $false }
    $difference = 0
    for ($i = 0; $i -lt $actual.Length; $i++) {
        $difference = $difference -bor ($actual[$i] -bxor $expected[$i])
    }
    return ($Account -and $difference -eq 0)
}

function Read-Accounts {
    if (-not [IO.File]::Exists($accountFile)) { return @{ version = 1; accounts = @() } }
    $store = ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($accountFile, $utf8))
    if ($store.version -ne 1 -or $store.accounts -isnot [array]) { throw 'Invalid account file.' }
    return $store
}

function Get-SessionToken {
    param($Request)
    $cookies = $Request.Headers['Cookie'] -split ';'
    foreach ($cookie in $cookies) {
        if ($cookie.Trim() -cmatch "^$sessionName=([a-f0-9]{64})$") { return $Matches[1] }
    }
}

function Get-SessionAccount {
    param($Request)
    $token = Get-SessionToken $Request
    if (-not $token -or -not $sessions.ContainsKey($token)) { return }
    $session = $sessions[$token]
    if ($session.expires -le [datetime]::UtcNow) {
        $sessions.Remove($token)
        return
    }
    return $session.account
}

function Get-PublicAccount {
    param($Account)
    if ($Account) { return @{ id = $Account.id; username = $Account.username; owner = [bool] $Account.owner } }
}

function Send-AuthJson {
    param($Stream, [string] $Status, $Payload, [switch] $Head, [string] $Cookie)
    $bytes = $utf8.GetBytes((ConvertTo-Json -InputObject $Payload -Compress -Depth 5))
    Send-Response $Stream $Status 'application/json; charset=utf-8' $bytes -Head:$head -SessionCookie $Cookie
}

function Start-LibrarySession {
    param($Stream, $Request, $Account)
    $now = [datetime]::UtcNow
    foreach ($expired in @($sessions.Keys | Where-Object { $sessions[$_].expires -le $now })) {
        $sessions.Remove($expired)
    }
    $oldToken = Get-SessionToken $Request
    if ($oldToken) { $sessions.Remove($oldToken) }
    $token = [BitConverter]::ToString((Get-RandomBytes 32)).Replace('-', '').ToLowerInvariant()
    $sessions[$token] = @{ account = $Account; expires = $now.AddHours(12) }
    Send-AuthJson $Stream '200 OK' @{ account = (Get-PublicAccount $Account) } -Cookie "$sessionName=$token; $cookieOptions"
}

function Register-LibraryAccount {
    param([string] $Username, [string] $Password)
    if (-not (Enter-DataLock)) { throw 'Account file is busy.' }
    try {
        $store = Read-Accounts
        if ($store.accounts | Where-Object username -CEQ $Username) { return }
        $salt = Get-RandomBytes 16
        $hash = Get-PasswordHash $Password $salt
        $account = @{
            id = [guid]::NewGuid().ToString('N')
            username = $Username
            owner = $store.accounts.Count -eq 0
            salt = [Convert]::ToBase64String($salt)
            hash = [Convert]::ToBase64String($hash)
        }
        if ($account.owner -and $legacyLibrary -ine $ownerLibrary -and [IO.File]::Exists($legacyLibrary) -and -not [IO.File]::Exists($ownerLibrary)) {
            [void] [IO.Directory]::CreateDirectory($dataFolder)
            [IO.File]::Move($legacyLibrary, $ownerLibrary)
        }
        $store.accounts = @($store.accounts) + $account
        $bytes = $utf8.GetBytes((ConvertTo-Json -InputObject $store -Depth 5))
        Write-DataFile $accountFile $bytes ([IO.File]::Exists($accountFile))
        return $account
    } finally {
        $mutex.ReleaseMutex()
    }
}

function Invoke-AuthRequest {
    param($Stream, $Request)
    $head = $Request.Method -eq 'HEAD'
    try {
        if ($Request.Path -eq '/api/session' -and $Request.Method -in @('GET', 'HEAD')) {
            $account = Get-SessionAccount $Request
            $records = (Read-Accounts).accounts
            $profiles = @(foreach ($record in $records) {
                if ($record.profile -eq $true) { Get-PublicAccount $record }
            })
            $legacy = @(foreach ($record in $records) {
                if ($record.hash) { Get-PublicAccount $record }
            })
            $publicAccount = $null
            if ($account) { $publicAccount = Get-PublicAccount $account }
            Send-AuthJson $Stream '200 OK' @{ account = $publicAccount; profiles = $profiles; legacy = $legacy } -Head:$head
            return
        }
        if ($Request.Path -eq '/api/session' -or $Request.Method -ne 'POST') {
            Send-AuthJson $Stream '405 Method Not Allowed' @{ code = 'invalid' } -Head:$head
            return
        }
        if ($Request.Headers['Origin'] -cne $origin -or
            $Request.Headers['Content-Type'] -notmatch '^application/json(?:;\s*charset=utf-8)?$' -or
            $Request.Headers.ContainsKey('Transfer-Encoding')) {
            Send-AuthJson $Stream '400 Bad Request' @{ code = 'invalid' }
            return
        }
        $size = 0
        if (-not [int]::TryParse($Request.Headers['Content-Length'], [ref] $size) -or $size -lt 2 -or $size -gt 4096) {
            Send-AuthJson $Stream '400 Bad Request' @{ code = 'invalid' }
            return
        }
        try {
            $payload = ConvertFrom-Json -InputObject ($utf8.GetString((Read-Body $Stream $Request $size)))
        } catch {
            Send-AuthJson $Stream '400 Bad Request' @{ code = 'invalid' }
            return
        }
        if ($Request.Path -eq '/api/logout') {
            $token = Get-SessionToken $Request
            if ($token) { $sessions.Remove($token) }
            Send-AuthJson $Stream '200 OK' @{ account = $null } -Cookie "$sessionName=; Max-Age=0; $cookieOptions"
            return
        }
        if ($Request.Path -eq '/api/create-profile') {
            if ($payload.name -isnot [string] -or [string]::IsNullOrWhiteSpace($payload.name) -or
                $payload.name.Trim().Length -gt 80 -or $payload.name -match '[\x00-\x1f]') {
                Send-AuthJson $Stream '400 Bad Request' @{ code = 'name' }
                return
            }
            $name = $payload.name.Trim().Normalize()
            if (-not (Enter-DataLock)) { throw 'Data busy.' }
            try {
                $store = Read-Accounts
                if ($store.accounts | Where-Object { $_.username -eq $name }) {
                    Send-AuthJson $Stream '409 Conflict' @{ code = 'duplicate' }
                    return
                }
                $record = @{ id = [guid]::NewGuid().ToString('N'); username = $name; owner = $false; profile = $true }
                $store.accounts = @($store.accounts) + $record
                $bytes = $utf8.GetBytes((ConvertTo-Json -InputObject $store -Depth 5))
                Write-DataFile $accountFile $bytes ([IO.File]::Exists($accountFile))
                Send-AuthJson $Stream '201 Created' @{ profile = (Get-PublicAccount $record) }
            } finally { $mutex.ReleaseMutex() }
            return
        }
        if ($Request.Path -eq '/api/select-profile') {
            $record = (Read-Accounts).accounts | Where-Object { $_.profile -eq $true -and $_.id -ceq $payload.id } | Select-Object -First 1
            if (-not $record) {
                Send-AuthJson $Stream '404 Not Found' @{ code = 'missing' }
                return
            }
            Start-LibrarySession $Stream $Request $record
            return
        }
        $username = if ($payload.username -is [string]) { $payload.username.Trim().ToLowerInvariant() } else { '' }
        $password = $payload.password
        if ($username -cnotmatch '^[a-z0-9._-]{3,32}$' -or $password -isnot [string] -or
            $password.Length -lt 12 -or $password.Length -gt 128) {
            Send-AuthJson $Stream '400 Bad Request' @{ code = 'credentials' }
            return
        }
        if ($Request.Path -eq '/api/register') {
            $account = Register-LibraryAccount $username $password
            if (-not $account) {
                Send-AuthJson $Stream '409 Conflict' @{ code = 'duplicate' }
                return
            }
        } else {
            $now = [datetime]::UtcNow
            while ($failureTimes.Count -gt 0 -and $failureTimes[0] -lt $now.AddMinutes(-1)) { $failureTimes.RemoveAt(0) }
            if ($failureTimes.Count -ge 5) {
                Send-AuthJson $Stream '429 Too Many Requests' @{ code = 'wait' }
                return
            }
            $account = (Read-Accounts).accounts | Where-Object { $_.username -ceq $username -and $_.hash } | Select-Object -First 1
            if (-not (Test-Password $password $account)) {
                $failureTimes.Add([datetime]::UtcNow)
                Send-AuthJson $Stream '401 Unauthorized' @{ code = 'incorrect' }
                return
            }
        }
        Start-LibrarySession $Stream $Request $account
    } catch {
        Write-Verbose $_.Exception.Message
        Send-AuthJson $Stream '500 Internal Server Error' @{ code = 'storage' } -Head:$head
    }
}
