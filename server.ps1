param(
    [ValidateRange(1024, 65535)]
    [int] $Port = 8765,
    [string] $StorageDirectory = (Join-Path $PSScriptRoot 'du-lieu'),
    [switch] $OpenBrowser
)

$ErrorActionPreference = 'Stop'
$url = "http://127.0.0.1:$Port/"
$origin = $url.TrimEnd('/')
$dataFolder = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($StorageDirectory)
$legacyLibrary = Join-Path $PSScriptRoot 'data/tu-sach.json'
$ownerLibrary = Join-Path $dataFolder 'tu-sach.json'
$dataLimit = 12MB
$bookFileLimit = 50MB
$coverFileLimit = 5MB
$coverTypes = @{ '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.png' = 'image/png'; '.webp' = 'image/webp' }
$utf8 = [Text.UTF8Encoding]::new($false, $true)
$initialTag = '"new"'
$bookTransferType = 'application/vnd.tusachmoc.file'
$routes = @{
    '/' = @('index.html', 'text/html; charset=utf-8')
    '/index.html' = @('index.html', 'text/html; charset=utf-8')
    '/assets/pdfjs/pdf.min.mjs' = @('assets/pdfjs/pdf.min.mjs', 'text/javascript; charset=utf-8')
    '/assets/pdfjs/pdf.worker.min.mjs' = @('assets/pdfjs/pdf.worker.min.mjs', 'text/javascript; charset=utf-8')
    '/styles.css' = @('styles.css', 'text/css; charset=utf-8')
    '/app.js' = @('app.js', 'text/javascript; charset=utf-8')
    '/assets/ke-sach.png' = @('assets/ke-sach.png', 'image/png')
    '/assets/bia-sach.png' = @('assets/bia-sach.png', 'image/png')
}

function Send-Response {
    param($Stream, [string] $Status, [string] $ContentType, [byte[]] $Body, [switch] $Head, [string] $ETag, [string] $PreviewOrigin, [string] $SessionCookie, [long] $ContentLength = -1, [switch] $PrivateFile)

    if ($ContentLength -lt 0) { $ContentLength = $Body.Length }
    $cacheControl = if ($PrivateFile -or $ContentType -in @('application/json; charset=utf-8', $bookTransferType)) { 'no-store' } else { 'no-cache' }
    $headers = @(
        "HTTP/1.1 $Status"
        "Content-Type: $ContentType"
        "Content-Length: $ContentLength"
        'Connection: close'
        "Cache-Control: $cacheControl"
        'X-Content-Type-Options: nosniff'
        'Referrer-Policy: no-referrer'
        'X-Frame-Options: DENY'
        'X-Tu-Sach-Moc: 7'
    )
    if ($ETag) { $headers += "ETag: $ETag" }
    if ($SessionCookie) { $headers += "Set-Cookie: $SessionCookie" }
    if ($PreviewOrigin) {
        $headers += "Access-Control-Allow-Origin: $PreviewOrigin"
        $headers += 'Vary: Origin'
    }
    $headerBytes = [Text.Encoding]::ASCII.GetBytes(($headers -join "`r`n") + "`r`n`r`n")
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if (-not $Head) {
        $Stream.Write($Body, 0, $Body.Length)
    }
}

function Send-Text {
    param($Stream, [string] $Status, [string] $Text, [switch] $Head)
    Send-Response $Stream $Status 'text/plain; charset=utf-8' ($utf8.GetBytes($Text)) -Head:$Head
}

function Get-Digest {
    param([byte[]] $Bytes, [int] $Count = -1)
    if ($Count -lt 0) { $Count = $Bytes.Length }
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        [Convert]::ToBase64String($sha.ComputeHash($Bytes, 0, $Count))
    } finally {
        $sha.Dispose()
    }
}

function Read-Request {
    param($Stream)
    $buffer = [byte[]]::new(4096)
    $request = [IO.MemoryStream]::new()
    try {
        do {
            $read = $Stream.Read($buffer, 0, $buffer.Length)
            if ($read -eq 0) { return }
            $request.Write($buffer, 0, $read)
            $header = [Text.Encoding]::ASCII.GetString($request.GetBuffer(), 0, [int] $request.Length)
            $boundary = $header.IndexOf("`r`n`r`n", [StringComparison]::Ordinal)
        } while ($boundary -lt 0 -and $request.Length -lt 16384)

        if ($boundary -lt 0 -or $boundary -ge 16384) { return }
        $lines = $header.Substring(0, $boundary) -split "`r`n"
        if ($lines[0] -notmatch '^(GET|HEAD|PUT|POST) (/[^ ]*) HTTP/1\.[01]$') { return }
        $method = $Matches[1]
        $path = ($Matches[2] -split '\?', 2)[0]
        $headers = @{}
        foreach ($line in ($lines | Select-Object -Skip 1)) {
            $parts = $line.Split(':', 2)
            if ($parts.Length -ne 2 -or $headers.ContainsKey($parts[0])) { return }
            $headers[$parts[0]] = $parts[1].Trim()
        }
        return @{
            Method = $method
            Path = $path
            Headers = $headers
            Bytes = $request.ToArray()
            BodyOffset = $boundary + 4
        }
    } finally {
        $request.Dispose()
    }
}

function Read-Body {
    param($Stream, $Request, [int] $Length)
    $body = [byte[]]::new($Length)
    $offset = [Math]::Min($Length, $Request.Bytes.Length - $Request.BodyOffset)
    [Array]::Copy($Request.Bytes, $Request.BodyOffset, $body, 0, $offset)
    while ($offset -lt $Length) {
        $read = $Stream.Read($body, $offset, $Length - $offset)
        if ($read -eq 0) { throw 'Incomplete request body.' }
        $offset += $read
    }
    return ,$body
}

function Write-DataFile {
    param([string] $Path, [byte[]] $Body, [bool] $Exists, [int] $Offset = 0, [int] $Count = -1)
    if ($Count -lt 0) { $Count = $Body.Length - $Offset }
    $folder = [IO.Path]::GetDirectoryName($Path)
    [void] [IO.Directory]::CreateDirectory($folder)
    $temporary = Join-Path $folder ("tu-sach-" + [guid]::NewGuid().ToString('N') + ".tmp")
    try {
        $output = [IO.File]::Open($temporary, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try {
            $output.Write($Body, $Offset, $Count)
            $output.Flush($true)
        } finally {
            $output.Dispose()
        }
        if ($Exists) {
            [IO.File]::Replace($temporary, $Path, [NullString]::Value)
        } else {
            [IO.File]::Move($temporary, $Path)
        }
    } finally {
        if ([IO.File]::Exists($temporary)) { [IO.File]::Delete($temporary) }
    }
}

function Enter-DataLock {
    try {
        return $mutex.WaitOne(5000)
    } catch [Threading.AbandonedMutexException] {
        return $true
    }
}

. (Join-Path $PSScriptRoot 'auth.ps1')

function Get-AccountLibraryPath {
    param($Account)
    if ($Account.owner) { return $ownerLibrary }
    Join-Path $dataFolder "tu-sach-$($Account.id).json"
}

function Add-BookFileRecord {
    param([hashtable] $Files, $File, [switch] $Cover)
    if ($null -eq $File) { return }
    $limit = if ($Cover) { $coverFileLimit } else { $bookFileLimit }
    if ($File.id -isnot [string] -or $File.id -cnotmatch '^[a-f0-9]{32}$' -or $Files.ContainsKey($File.id) -or
        $File.name -isnot [string] -or $File.name.Length -gt 255 -or $File.name -match '[\x00-\x1f<>:"/\\|?*]' -or
        $File.size -isnot [int] -or $File.size -le 0 -or $File.size -gt $limit) {
        throw 'Invalid book file.'
    }
    $type = $bookTransferType
    if ($Cover) {
        $type = $coverTypes[[IO.Path]::GetExtension($File.name)]
        if (-not $type) { throw 'Invalid cover type.' }
    } elseif ($File.name -notmatch '\.(pdf|epub|mobi|azw3|docx|txt)$') {
        throw 'Invalid book file type.'
    }
    $Files[$File.id] = @{ name = $File.name; size = $File.size; type = $type; cover = [bool]$Cover }
}

function Test-CoverBytes {
    param([byte[]] $Bytes, [int] $Offset, $File)
    switch ($File.type) {
        'image/jpeg' { return $File.size -ge 3 -and $Bytes[$Offset] -eq 255 -and $Bytes[$Offset+1] -eq 216 -and $Bytes[$Offset+2] -eq 255 }
        'image/png' { return $File.size -ge 8 -and [BitConverter]::ToString($Bytes, $Offset, 8) -ceq '89-50-4E-47-0D-0A-1A-0A' }
        'image/webp' {
            return $File.size -ge 12 -and [Text.Encoding]::ASCII.GetString($Bytes, $Offset, 4) -ceq 'RIFF' -and
                [Text.Encoding]::ASCII.GetString($Bytes, $Offset + 8, 4) -ceq 'WEBP'
        }
    }
    return $false
}

function Get-BookFileRecords {
    param($Library)
    $files = @{}
    foreach ($book in $Library.books) {
        Add-BookFileRecord $files $book.cover -Cover
        if ($null -ne $book.format -and ($book.format -isnot [string] -or $book.format -cnotin @('physical', 'digital'))) {
            throw 'Invalid book format.'
        }
        $chapters = $book.chapters
        if (($null -ne $chapters -and $chapters -isnot [array]) -or
            ($chapters.Count -gt 0 -and $book.format -cne 'digital')) {
            throw 'Invalid book chapters.'
        }
        $chapterIds = @{}
        foreach ($chapter in $chapters) {
            if ($null -eq $chapter -or $chapter.id -isnot [string] -or $chapter.id -cnotmatch '^[a-f0-9]{32}$' -or
                $chapterIds.ContainsKey($chapter.id) -or $chapter.title -isnot [string] -or
                [string]::IsNullOrWhiteSpace($chapter.title) -or $chapter.title.Length -gt 160) {
                throw 'Invalid chapter.'
            }
            $chapterIds[$chapter.id] = $true
        }
        foreach ($entry in (@($book) + @($chapters))) {
            $file = $entry.attachment
            if ($null -eq $file) { continue }
            if ($book.format -cne 'digital') { throw 'Invalid book file.' }
            Add-BookFileRecord $files $file
        }
    }
    return $files
}

function Remove-UnlinkedBookFiles {
    param([string] $Folder, [hashtable] $Files, [switch] $Cover)
    try {
        if (-not [IO.Directory]::Exists($Folder)) { return }
        foreach ($path in [IO.Directory]::EnumerateFiles($Folder, '*.bin')) {
            $id = [IO.Path]::GetFileNameWithoutExtension($path)
            if ($id -cmatch '^[a-f0-9]{32}$' -and (-not $Files.ContainsKey($id) -or $Files[$id].cover -ne [bool]$Cover)) {
                [IO.File]::Delete($path)
            }
        }
    } catch {
        Write-Verbose $_.Exception.Message
    }
}

function Invoke-BookFileRequest {
    param($Stream, $Request, [string] $FileId, [string] $CoverAccount)
    $head = $Request.Method -eq 'HEAD'
    $account = Get-SessionAccount $Request
    $requestedAccount = if ($CoverAccount) { $CoverAccount } else { $Request.Headers['X-Library-Account'] }
    if (-not $account -or $requestedAccount -cne $account.id) {
        Send-AuthJson $Stream '401 Unauthorized' @{ code = 'session' } -Head:$head
        return
    }
    $acquired = $false
    try {
        $acquired = Enter-DataLock
        if (-not $acquired) {
            Send-Text $Stream '503 Service Unavailable' 'Data file is busy.' -Head:$head
            return
        }
        $libraryPath = Get-AccountLibraryPath $account
        if ([IO.File]::Exists($libraryPath)) {
            $library = ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($libraryPath, $utf8))
            $files = Get-BookFileRecords $library
            $folder = if ($CoverAccount) { 'bia-sach' } else { 'tep-sach' }
            $path = Join-Path $dataFolder "$folder/$($account.id)/$FileId.bin"
            $file = $files[$FileId]
            if ($file -and $file.cover -eq [bool]$CoverAccount -and [IO.File]::Exists($path) -and
                [IO.FileInfo]::new($path).Length -eq $file.size) {
                if ($head) {
                    Send-Response $Stream '200 OK' $file.type @() -Head -ContentLength $file.size -PrivateFile
                } else {
                    $body = [IO.File]::ReadAllBytes($path)
                    if ($body.Length -ne $file.size) {
                        Send-Text $Stream '409 Conflict' 'Book file size has changed.'
                        return
                    }
                    Send-Response $Stream '200 OK' $file.type $body -PrivateFile
                }
                return
            }
        }
        Send-Text $Stream '404 Not Found' 'Book file not found.' -Head:$head
    } catch {
        Write-Verbose $_.Exception.Message
        Send-Text $Stream '500 Internal Server Error' 'Unable to read the book file.' -Head:$head
    } finally {
        if ($acquired) { $mutex.ReleaseMutex() }
    }
}

function Invoke-DataRequest {
    param($Stream, $Request)
    $head = $Request.Method -eq 'HEAD'
    $account = Get-SessionAccount $Request
    if (-not $account -or $Request.Headers['X-Library-Account'] -cne $account.id) {
        Send-AuthJson $Stream '401 Unauthorized' @{ code = 'session' } -Head:$head
        return
    }
    $dataFile = Get-AccountLibraryPath $account
    $bookFilesFolder = Join-Path $dataFolder "tep-sach/$($account.id)"
    $coversFolder = Join-Path $dataFolder "bia-sach/$($account.id)"
    $put = $Request.Method -eq 'PUT'
    if ($put) {
        $headers = $Request.Headers
        $hasFile = $headers['Content-Type'] -eq 'application/octet-stream'
        if ($headers['Origin'] -cne $origin -or (-not $hasFile -and $headers['Content-Type'] -notmatch '^application/json(?:;\s*charset=utf-8)?$') -or
            $headers.ContainsKey('Transfer-Encoding') -or -not $headers.ContainsKey('If-Match')) {
            Send-Text $Stream '400 Bad Request' 'Invalid data request.'
            return
        }
        $length = 0
        $limit = if ($hasFile) { $dataLimit + $bookFileLimit + $coverFileLimit } else { $dataLimit }
        if (-not [int]::TryParse($headers['Content-Length'], [ref] $length) -or $length -le 0 -or $length -gt $limit) {
            Send-Text $Stream '413 Content Too Large' 'Invalid or oversized request body.'
            return
        }
        $jsonLength = $length
        $uploads = @{}
        if ($hasFile) {
            $uploadIds = $headers['X-Book-File-Id']
            if ($uploadIds -cnotmatch '^[a-f0-9]{32}(,[a-f0-9]{32})?$' -or
                -not [int]::TryParse($headers['X-Library-Json-Bytes'], [ref] $jsonLength) -or
                $jsonLength -le 0 -or $jsonLength -gt $dataLimit -or
                $length -le $jsonLength -or $length - $jsonLength -gt $bookFileLimit + $coverFileLimit) {
                Send-Text $Stream '400 Bad Request' 'Invalid book file request.'
                return
            }
        }
        if ($headers['Expect'] -eq '100-continue') {
            $proceed = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 100 Continue`r`n`r`n")
            $Stream.Write($proceed, 0, $proceed.Length)
        }
        try {
            $body = Read-Body $Stream $Request $length
            $parsed = ConvertFrom-Json -InputObject ($utf8.GetString($body, 0, $jsonLength))
            if ($parsed -isnot [pscustomobject] -or $parsed.version -isnot [int] -or $parsed.version -ne 1 -or
                $parsed.books -isnot [array] -or $parsed.loans -isnot [array]) { throw 'Invalid data format.' }
            $files = Get-BookFileRecords $parsed
            if ($hasFile) {
                $offset = $jsonLength
                foreach ($id in $uploadIds.Split(',')) {
                    $file = $files[$id]
                    if (-not $file -or $uploads.ContainsKey($id) -or $offset + $file.size -gt $length) {
                        throw 'Book file does not match its record.'
                    }
                    if ($file.cover -and -not (Test-CoverBytes $body $offset $file)) { throw 'Invalid cover image.' }
                    $uploads[$id] = $offset
                    $offset += $file.size
                }
                if ($offset -ne $length) { throw 'Unexpected upload size.' }
            }
        } catch {
            Send-Text $Stream '400 Bad Request' 'Invalid JSON data.'
            return
        }
    }

    $acquired = $false
    try {
        $acquired = Enter-DataLock
        if (-not $acquired) {
            Send-Text $Stream '503 Service Unavailable' 'Data file is busy.' -Head:$head
            return
        }

        $exists = [IO.File]::Exists($dataFile)
        $tag = $initialTag
        $stored = $utf8.GetBytes('null')
        if ($exists) {
            $stored = [IO.File]::ReadAllBytes($dataFile)
            $tag = '"' + (Get-Digest $stored) + '"'
        }
        if (-not $put) {
            Send-Response $Stream '200 OK' 'application/json; charset=utf-8' $stored -Head:$head -ETag $tag
        } elseif ($headers['If-Match'] -cne $tag) {
            Send-Text $Stream '412 Precondition Failed' 'Data file has changed.'
        } else {
            $previousFiles = @{}
            if ($exists -and $files.Count -gt 0) {
                try { $previousFiles = Get-BookFileRecords (ConvertFrom-Json -InputObject ($utf8.GetString($stored))) } catch {}
            }
            foreach ($id in $files.Keys) {
                if ($uploads.ContainsKey($id)) { continue }
                $previous = $previousFiles[$id]
                if (-not $previous -or $previous.name -cne $files[$id].name -or $previous.size -ne $files[$id].size -or
                    $previous.cover -ne $files[$id].cover) {
                    Send-Text $Stream '400 Bad Request' 'Book file reference is missing.'
                    return
                }
            }
            $targets = @{}
            foreach ($id in $uploads.Keys) {
                $folder = if ($files[$id].cover) { $coversFolder } else { $bookFilesFolder }
                $target = Join-Path $folder "$id.bin"
                if ([IO.File]::Exists($target)) {
                    Send-Text $Stream '409 Conflict' 'Book file already exists.'
                    return
                }
                $targets[$id] = $target
            }
            $written = [Collections.Generic.List[string]]::new()
            try {
                foreach ($id in $targets.Keys) {
                    Write-DataFile $targets[$id] $body $false -Offset $uploads[$id] -Count $files[$id].size
                    $written.Add($targets[$id])
                }
                Write-DataFile $dataFile $body $exists -Count $jsonLength
            } catch {
                foreach ($target in $written) {
                    try { [IO.File]::Delete($target) } catch { Write-Verbose $_.Exception.Message }
                }
                throw
            }
            Remove-UnlinkedBookFiles $bookFilesFolder $files
            Remove-UnlinkedBookFiles $coversFolder $files -Cover
            $tag = '"' + (Get-Digest $body $jsonLength) + '"'
            Send-Response $Stream '200 OK' 'application/json; charset=utf-8' ($utf8.GetBytes('null')) -ETag $tag
        }
    } catch {
        Write-Verbose $_.Exception.Message
        Send-Text $Stream '500 Internal Server Error' 'Unable to access the data file.' -Head:$head
    } finally {
        if ($acquired) { $mutex.ReleaseMutex() }
    }
}

$server = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
try {
    $server.Start()
} catch {
    if ($OpenBrowser) {
        try {
            $existing = Invoke-WebRequest -Uri $url -Method Head -UseBasicParsing -TimeoutSec 2
            if ($existing.Headers['X-Tu-Sach-Moc'] -eq '7') {
                Start-Process $url
                exit 0
            }
            if ($existing.Headers['X-Tu-Sach-Moc'] -in @('1', '2', '3', '4', '5', '6')) {
                Write-Host 'Hay dong phien ban Personal Library cu, sau do mo lai KhoiDong.cmd.'
                exit 1
            }
        } catch {
            Write-Verbose $_.Exception.Message
        }
    }
    Write-Host "Cong $Port dang ban hoac khong the mo."
    Write-Host "Neu ung dung da chay, mo $url trong trinh duyet."
    exit 1
}

$mutexName = 'Local\TuSachMoc_' + (Get-Digest ($utf8.GetBytes($dataFolder.ToUpperInvariant())))
$mutex = [Threading.Mutex]::new($false, $mutexName.Replace('/', '_'))
try {
    Write-Host "Personal Library: $url"
    Write-Host "Thu muc du lieu: $dataFolder"
    Write-Host 'Giu cua so nay mo khi su dung. Nhan Ctrl+C de dung.'
    if ($OpenBrowser) {
        try {
            Start-Process $url
        } catch {
            Write-Host "Hay mo $url trong trinh duyet."
        }
    }
    while ($true) {
        $client = $server.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 1200
            $client.SendTimeout = 5000
            $stream = $client.GetStream()
            $request = Read-Request $stream
            if (-not $request) { continue }
            $head = $request.Method -eq 'HEAD'
            if ($request.Headers['Host'] -cne "127.0.0.1:$Port") {
                Send-Text $stream '400 Bad Request' 'Invalid host.' -Head:$head
                continue
            }
            if ($request.Path -in @('/api/session', '/api/create-profile', '/api/select-profile', '/api/register', '/api/login', '/api/logout')) {
                Invoke-AuthRequest $stream $request
                continue
            }
            if ($request.Path -ceq '/api/library' -and $request.Method -ne 'POST') {
                Invoke-DataRequest $stream $request
                continue
            }
            if ($request.Method -in @('GET', 'HEAD') -and $request.Path -cmatch '^/api/book-files/([a-f0-9]{32})$') {
                Invoke-BookFileRequest $stream $request $Matches[1]
                continue
            }
            if ($request.Method -in @('GET', 'HEAD') -and $request.Path -cmatch '^/api/book-covers/([a-f0-9]{32})/([a-f0-9]{32})$') {
                Invoke-BookFileRequest $stream $request $Matches[2] $Matches[1]
                continue
            }
            if ($request.Method -in @('POST', 'PUT')) {
                Send-Text $stream '405 Method Not Allowed' 'Read-only resource.'
                continue
            }
            if ($request.Path -ceq '/health') {
                $previewOrigin = $request.Headers['Origin']
                if ($previewOrigin -cnotmatch '^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$') {
                    $previewOrigin = ''
                }
                Send-Response $stream '200 OK' 'text/plain; charset=utf-8' ($utf8.GetBytes('tu-sach-moc')) -Head:$head -PreviewOrigin $previewOrigin
                continue
            }
            $route = $routes[$request.Path]
            if ($null -eq $route) {
                Send-Text $stream '404 Not Found' 'Not found' -Head:$head
                continue
            }
            $asset = Join-Path $PSScriptRoot $route[0]
            if ($head) {
                Send-Response $stream '200 OK' $route[1] @() -Head -ContentLength ([IO.FileInfo]::new($asset).Length)
            } else {
                $body = [IO.File]::ReadAllBytes($asset)
                Send-Response $stream '200 OK' $route[1] $body
            }
        } catch {
            Write-Verbose $_.Exception.Message
        } finally {
            $client.Dispose()
        }
    }
} finally {
    $server.Stop()
    $mutex.Dispose()
}
