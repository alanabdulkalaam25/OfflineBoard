$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
& $edge --headless=new --disable-gpu --no-first-run --user-data-dir="$PWD\tests\tmp\edge" --virtual-time-budget=8000 --dump-dom "http://127.0.0.1:8090/tests/run-tests.html" > "$PWD\tests\tmp\smoke.html"
$dump = Get-Content "$PWD\tests\tmp\smoke.html" -Raw
if ($dump -match "PASS " -and $dump -notmatch "FAIL ") { Write-Output "PASS: in-browser tests loaded and passed" ; exit 0 }
Write-Output "FAIL: in-browser test dump did not pass"; exit 1
