& "$PSScriptRoot\engine.ps1"
if ($LASTEXITCODE) {exit $LASTEXITCODE}
$env:RUSTUP_HOME="$PSScriptRoot\tools\rustup"
$env:CARGO_HOME="$PSScriptRoot\tools\cargo"
$env:Path="$env:CARGO_HOME\bin;$env:Path"
$bin = "$(rustc --print sysroot)\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained"
$env:Path="$PSScriptRoot\tools;$PSScriptRoot\tools\mingw64\bin;$bin;$env:Path"
$code = 1
Push-Location "$PSScriptRoot\src-tauri"
try {
 cargo build --offline --release --features smoke -j 6
 $code = $LASTEXITCODE
} finally { Pop-Location }
exit $code
