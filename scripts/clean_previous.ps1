param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9_-]{11}$')][string]$KeepId,
    [switch]$IncludeFinal,
    [switch]$Apply
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Split-Path $PSScriptRoot -Parent)).Path
$scan = Get-Content -LiteralPath "$root\raw\$KeepId\$KeepId.scan.json" -Raw | ConvertFrom-Json
if ($scan.id -cne $KeepId) { throw 'Scan ID mismatch' }

function Get-OldMedia([string]$dir) {
    $folder = Get-Item -LiteralPath $dir
    if ($folder.Attributes -band [IO.FileAttributes]::ReparsePoint) { return }
    foreach ($item in Get-ChildItem -LiteralPath $folder.FullName) {
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
        if ($item.PSIsContainer) {
            if ($item.Name -notin @('assets','motion-assets','props','stills','fonts','models','venv')) {
                Get-OldMedia $item.FullName
            }
        } elseif ($item.Name -match '\.(mp4|mkv|webm|m4a|wav|mp4\.part|webm\.part)$') {
            $item
        }
    }
}

# A podcast is known by its 11 character video ID plus the scan or info file next to its source.
# Slugs of the same length, such as tirta-micin, have neither and never lose their folder.
$ids = @(Get-ChildItem -LiteralPath "$root\raw" -Directory | Where-Object {
    $_.Name -cne $KeepId -and $_.Name -match '^[\w-]{11}$' -and
    !($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -and
    ((Test-Path -LiteralPath "$($_.FullName)\$($_.Name).scan.json") -or (Test-Path -LiteralPath "$($_.FullName)\$($_.Name).info.json"))
} | ForEach-Object Name)
$folders = @(if ($IncludeFinal) {
    # raw goes last: it holds the proof, so an interrupted run can be repeated.
    foreach ($area in 'output','public\media','projects','raw') {
        $base = Get-Item -LiteralPath "$root\$area" -ErrorAction SilentlyContinue
        if (!$base -or ($base.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }
        foreach ($id in $ids) {
            $dir = Get-Item -LiteralPath "$($base.FullName)\$id" -ErrorAction SilentlyContinue
            if ($dir -and $dir.PSIsContainer -and !($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)) { $dir.FullName }
        }
    }
})
$gone = @(if ($folders) { $ids })

$emptyAlbums = [System.Collections.Generic.List[string]]::new()
$files = @(
    if ($IncludeFinal -and (Test-Path -LiteralPath "$root\output")) {
        $outputRoot = Get-Item -LiteralPath "$root\output"
        if ($outputRoot.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Redirected output' }
        foreach ($album in Get-ChildItem -LiteralPath $outputRoot.FullName -Directory) {
            if ($album.Name -eq $KeepId -or $album.Name -in $gone -or ($album.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }
            $items = @(Get-ChildItem -LiteralPath $album.FullName -Force)
            $videos = @($items | Where-Object {
                !$_.PSIsContainer -and $_.Extension -eq '.mp4' -and
                !($_.Attributes -band ([IO.FileAttributes]::ReparsePoint -bor [IO.FileAttributes]::Hidden -bor [IO.FileAttributes]::System))
            })
            if ($items.Count -eq $videos.Count) { $emptyAlbums.Add($album.FullName) }
            $videos
        }
    }
    foreach ($area in 'projects','raw') {
        $base = Get-Item -LiteralPath "$root\$area"
        if ($base.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
        foreach ($item in Get-ChildItem -LiteralPath $base.FullName) {
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
            if ($item.Name -in $gone -or $item.Name -eq $KeepId -or $item.Name.StartsWith($KeepId)) { continue }
            if ($area -eq 'raw') {
                if ($item.PSIsContainer -and $item.Name -match '^[\w-]{11}$' -and
                    (Test-Path -LiteralPath "$($item.FullName)\$($item.Name).scan.json")) {
                    Get-OldMedia $item.FullName
                }
            } elseif ($item.PSIsContainer) {
                $work = Join-Path $item.FullName 'render-work'
                if (!(Test-Path -LiteralPath $work)) { continue }
                if ((Get-Item -LiteralPath $work).Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
                if ((Get-ChildItem -LiteralPath $work -Filter published.json -Recurse -File) -or
                    (Get-ChildItem -LiteralPath "$root\output\$($item.Name)" -Filter *.mp4 -File -ErrorAction SilentlyContinue)) {
                    Get-OldMedia $work
                    $source = Join-Path $item.FullName 'source-media'
                    if (Test-Path -LiteralPath $source) { Get-OldMedia $source }
                } elseif ($item.Name -match '^[\w-]{11}$') {
                    Get-OldMedia $work | Where-Object { $_.Name -match '^(review|check|master|episode|video|audio|listen|\d+)\.(mp4|wav|m4a)$' }
                }
            }
        }
    }
)
# Hand-drawn scenes outlive their podcast: they feed the scene catalogue.
if ($Apply -and $folders) {
    foreach ($id in $ids) {
        $from = "$root\projects\$id"
        if (!(Test-Path -LiteralPath "$from\art.tsx")) { continue }
        $to = "$root\projects\arsip-gaya\$id"
        $null = New-Item -ItemType Directory -Force -Path "$to\render-work"
        Get-ChildItem -LiteralPath $from -File | Where-Object { $_.Extension -in '.tsx','.py','.txt' -or $_.Name -eq 'tsconfig.json' } | Copy-Item -Destination $to -Force
        Get-ChildItem -LiteralPath "$from\render-work" -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in '.py','.sh' -or $_.Name -eq 'candidates.json' } | Copy-Item -Destination "$to\render-work" -Force
    }
}
$bytes = 0
foreach ($file in $files) {
    if (!$file.FullName.StartsWith("$root\",[StringComparison]::OrdinalIgnoreCase)) { throw 'Outside repository' }
    $size = $file.Length
    if ($Apply) { Remove-Item -LiteralPath $file.FullName }
    $bytes += $size
}
foreach ($path in $folders) {
    if (!$path.StartsWith("$root\",[StringComparison]::OrdinalIgnoreCase)) { throw 'Outside repository' }
    $sum = 0
    # dir does not enter junctions, and rd removes a junction without touching what it points to.
    $found = @(cmd /c "dir /s /b /a-d-l `"$path`" 2>nul")
    foreach ($name in $found) { $sum += ([IO.FileInfo]$name).Length }
    if ($Apply) {
        cmd /c "rd /s /q `"$path`""
        if (Test-Path -LiteralPath $path) { throw "Could not remove $path. Close programs that use it, then run again." }
    }
    $bytes += $sum
}
if ($Apply) {
    foreach ($path in $emptyAlbums) {
        if ([IO.Path]::GetDirectoryName($path) -ne $outputRoot.FullName) { throw 'Outside output' }
        [IO.Directory]::Delete($path, $false)
    }
}
[pscustomobject]@{Applied=[bool]$Apply; Files=$files.Count; Bytes=$bytes; Folders=$emptyAlbums.Count + $folders.Count; Removed=$gone}
