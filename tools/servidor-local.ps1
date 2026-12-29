# Servidor local mínimo para abrir la app en Windows SIN instalar Python.
# Lo usa iniciar-windows.bat cuando no encuentra Python. Solo escucha en este equipo
# (http://localhost:PUERTO/) y solo sirve archivos de la carpeta public.
# Compatible con Windows PowerShell 5.1 y PowerShell 7.
param([int]$Puerto = 8080, [string]$Carpeta = "")
$ErrorActionPreference = "Stop"
if (-not $Carpeta) { $Carpeta = Join-Path (Split-Path -Parent $PSScriptRoot) "public" }
$raiz = [System.IO.Path]::GetFullPath($Carpeta)
if (-not (Test-Path (Join-Path $raiz "index.html"))) { Write-Host "No encuentro public\index.html en $raiz"; exit 1 }

$tipos = @{
  ".html"="text/html; charset=utf-8"; ".js"="text/javascript; charset=utf-8"; ".json"="application/json; charset=utf-8";
  ".css"="text/css; charset=utf-8"; ".txt"="text/plain; charset=utf-8"; ".md"="text/markdown; charset=utf-8";
  ".png"="image/png"; ".jpg"="image/jpeg"; ".jpeg"="image/jpeg"; ".webp"="image/webp"; ".svg"="image/svg+xml"; ".ico"="image/x-icon";
  ".mp3"="audio/mpeg"; ".m4a"="audio/mp4"; ".aac"="audio/aac"; ".ogg"="audio/ogg"; ".oga"="audio/ogg"; ".opus"="audio/ogg";
  ".wav"="audio/wav"; ".flac"="audio/flac"; ".webm"="video/webm"; ".mp4"="video/mp4";
  ".webmanifest"="application/manifest+json"; ".woff2"="font/woff2"
}
$TROZO = 2MB   # las peticiones de audio sin final se sirven por partes para no bloquear el resto

$http = New-Object System.Net.HttpListener
$http.Prefixes.Add("http://localhost:$Puerto/")
try { $http.Start() } catch { Write-Host "No se pudo abrir el puerto $Puerto (¿ya hay otra ventana abierta?)."; exit 1 }
Write-Host "Mi app de estudio: http://localhost:$Puerto/   (cierra esta ventana para pararla)"

while ($http.IsListening) {
  $ctx = $http.GetContext(); $req = $ctx.Request; $res = $ctx.Response
  try {
    $res.Headers["Cache-Control"] = "no-cache"
    if ($req.HttpMethod -ne "GET" -and $req.HttpMethod -ne "HEAD") { $res.StatusCode = 405; $res.Close(); continue }
    $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart("/")
    if ($rel -eq "" -or $rel.EndsWith("/")) { $rel = $rel + "index.html" }
    $ruta = [System.IO.Path]::GetFullPath((Join-Path $raiz ($rel -replace "/", "\")))
    if (-not $ruta.StartsWith($raiz, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $ruta -PathType Leaf)) {
      $res.StatusCode = 404; $b = [System.Text.Encoding]::UTF8.GetBytes("No encontrado"); $res.OutputStream.Write($b, 0, $b.Length); $res.Close(); continue
    }
    $ext = [System.IO.Path]::GetExtension($ruta).ToLowerInvariant()
    $res.ContentType = if ($tipos.ContainsKey($ext)) { $tipos[$ext] } else { "application/octet-stream" }
    $res.Headers["Accept-Ranges"] = "bytes"
    $fs = [System.IO.File]::OpenRead($ruta)
    try {
      $total = $fs.Length; $ini = 0; $fin = $total - 1
      $rango = $req.Headers["Range"]
      if ($rango -and $rango -match "^bytes=(\d*)-(\d*)$") {
        if ($Matches[1] -ne "") { $ini = [int64]$Matches[1]; if ($Matches[2] -ne "") { $fin = [Math]::Min([int64]$Matches[2], $total - 1) } else { $fin = [Math]::Min($ini + $TROZO - 1, $total - 1) } }
        elseif ($Matches[2] -ne "") { $ini = [Math]::Max(0, $total - [int64]$Matches[2]) }
        if ($ini -gt $fin -or $ini -ge $total) { $res.StatusCode = 416; $res.Headers["Content-Range"] = "bytes */$total"; $res.Close(); continue }
        $res.StatusCode = 206; $res.Headers["Content-Range"] = "bytes $ini-$fin/$total"
      }
      $len = $fin - $ini + 1; $res.ContentLength64 = $len
      if ($req.HttpMethod -eq "GET") {
        $fs.Seek($ini, [System.IO.SeekOrigin]::Begin) | Out-Null
        $buf = New-Object byte[] 65536; $quedan = $len
        while ($quedan -gt 0) { $n = $fs.Read($buf, 0, [int][Math]::Min($buf.Length, $quedan)); if ($n -le 0) { break }; $res.OutputStream.Write($buf, 0, $n); $quedan -= $n }
      }
    } finally { $fs.Dispose() }
    $res.Close()
  } catch { try { $res.Abort() } catch {} }
}
