# Smoke test for a running Course Enrollment API. Usage: .\smoke-test.ps1 [-Base http://localhost:8080]
# Uses curl.exe (ships with Windows 10+). Logs in as each seed user and checks the main endpoints.
param([string]$Base = "http://localhost:8080")
$script:Fails = 0

function Get-Token($user) {
    $body = '{\"username\":\"' + $user + '\",\"password\":\"' + $user + '-dev-pw\"}'
    $json = curl.exe -s -X POST "$Base/api/auth/login" -H "Content-Type: application/json" -d $body
    if ($json -match '"token":"([^"]*)"') { return $Matches[1] }
    return $null
}

function Check($label, $expected, $method, $path, $token = "", $body = "") {
    $curlArgs = @("-s", "-o", "NUL", "-w", "%{http_code}", "-X", $method)
    if ($token) { $curlArgs += @("-H", "Authorization: Bearer $token") }
    if ($body) {
        # A temp file avoids Windows PowerShell 5.1 quoting problems with JSON that contains spaces.
        $file = New-TemporaryFile
        [IO.File]::WriteAllText($file.FullName, $body)
        $curlArgs += @("-H", "Content-Type: application/json", "--data-binary", "@$($file.FullName)")
    }
    $code = & curl.exe @curlArgs "$Base$path"
    if ($body) { Remove-Item $file.FullName }
    if ($code -eq "$expected") { Write-Host "PASS ${label}: $method $path -> $code" }
    else { Write-Host "FAIL ${label}: $method $path -> $code (expected $expected)"; $script:Fails++ }
}

Write-Host "== Smoke test against $Base =="
$asha = Get-Token asha; $ravi = Get-Token ravi; $meera = Get-Token meera
$kiran = Get-Token kiran; $admin = Get-Token admin
foreach ($t in @($asha, $ravi, $meera, $kiran, $admin)) {
    if (-not $t) { Write-Host "FAIL login: no token returned. Is the app running with seed data?"; exit 1 }
}
Write-Host "PASS login: all five seed users received a token"

Write-Host "-- anonymous"
Check anonymous 200 GET /api/courses
Check anonymous 401 GET /api/courses/1
Check anonymous 401 GET /api/me
Check anonymous 401 POST /api/courses "" '{"title":"x"}'
Check "bad token" 401 GET /api/me "not.a.token"

Write-Host "-- student (asha)"
Check asha 200 GET /api/courses/1 $asha
Check asha 200 GET /api/me $asha
Check asha 403 POST /api/courses $asha '{"title":"x"}'
Check asha 403 PUT /api/courses/1 $asha '{"title":"x"}'
Check asha 200 GET /api/me/enrollments $asha
Check asha 403 GET /api/courses/1/enrollments $asha
Check asha 403 GET /api/admin/users $asha
Write-Host "-- student (ravi): enroll, enroll again, drop"
Check ravi 201 POST /api/courses/2/enrollments $ravi
Check ravi 409 POST /api/courses/2/enrollments $ravi
Check ravi 204 DELETE /api/courses/2/enrollments/me $ravi

Write-Host "-- instructor ownership (meera owns 1 and 2, kiran owns 3)"
Check meera 201 POST /api/courses $meera '{"title":"Smoke Course"}'
Check meera 200 PUT /api/courses/1 $meera '{"title":"Java Fundamentals"}'
Check meera 403 PUT /api/courses/3 $meera '{"title":"stolen"}'
Check meera 200 GET /api/courses/1/enrollments $meera
Check meera 403 GET /api/courses/3/enrollments $meera
Check meera 403 DELETE /api/courses/1 $meera
Check meera 403 POST /api/courses/1/enrollments $meera
Check kiran 200 PUT /api/courses/3 $kiran '{"title":"SQL for Developers"}'
Check kiran 403 PUT /api/courses/1 $kiran '{"title":"stolen"}'

Write-Host "-- admin"
Check admin 200 GET /api/admin/users $admin
Check admin 200 PUT /api/courses/1 $admin '{"title":"Java Fundamentals"}'
Check admin 200 GET /api/courses/3/enrollments $admin
Check admin 403 POST /api/courses/1/enrollments $admin
Check admin 403 GET /api/me/enrollments $admin

Write-Host "== Done: $($script:Fails) failure(s) =="
exit $script:Fails
