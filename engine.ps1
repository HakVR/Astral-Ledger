$ErrorActionPreference='Stop'
$env:RUSTUP_HOME="$PSScriptRoot\tools\rustup"
$env:CARGO_HOME="$PSScriptRoot\tools\cargo"
$env:Path="$env:CARGO_HOME\bin;$env:Path"
Push-Location "$PSScriptRoot\engine"
try {
 cargo build --release --target wasm32-unknown-unknown --offline
 if ($LASTEXITCODE) {throw "Rust engine build failed"}
 $wasm=[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\target\wasm32-unknown-unknown\release\ledger.wasm"))
 [IO.File]::WriteAllText("$PSScriptRoot\web\engine.js","window.ledgerModule = '$wasm';")
} finally { Pop-Location }
