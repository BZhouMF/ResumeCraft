# 使用 Windows 自带 OCR（WinRT，zh-Hans-CN）识别截图中的文字
# 用法: pwsh -File ocr_winrt.ps1 <图片路径> [输出文件]
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime

$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]

function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}

$path = $args[0]
if (-not $path) { Write-Error 'usage: ocr_winrt.ps1 <image> [out.txt]'; exit 1 }
$outFile = $args[1]

$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync(
    [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,
    [Windows.Graphics.Imaging.BitmapAlphaMode]::Premultiplied)) ([Windows.Graphics.Imaging.SoftwareBitmap])

$lang = New-Object Windows.Globalization.Language 'zh-Hans-CN'
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
if (-not $engine) { Write-Error 'No OCR engine available'; exit 2 }

$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])

$sb = New-Object System.Text.StringBuilder
$null = $sb.AppendLine("=== OCR: $path ===")
$null = $sb.AppendLine(("=== Image {0}x{1}, TextAngle={2} ===" -f $decoder.PixelWidth, $decoder.PixelHeight, $result.TextAngle))
$i = 0
foreach ($line in $result.Lines) {
    if (-not $line.Words) { continue }
    $first = $line.Words | Select-Object -First 1
    $last = $line.Words | Select-Object -Last 1
    $x = [int]$first.BoundingRect.X; $y = [int]$first.BoundingRect.Y
    $xr = [int]($last.BoundingRect.X + $last.BoundingRect.Width)
    $null = $sb.AppendLine(("[{0:D3} y={1,5} x={2,5}-{3,5}] {4}" -f $i, $y, $x, $xr, $line.Text))
    $i++
}
if ($outFile) { $sb.ToString() | Out-File -FilePath $outFile -Encoding utf8 }
Write-Output $sb.ToString()
