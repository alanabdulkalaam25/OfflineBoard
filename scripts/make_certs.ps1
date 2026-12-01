$openssl = "C:\Apache24\bin\openssl.exe"
New-Item -ItemType Directory -Force certs | Out-Null
& $openssl req -x509 -newkey rsa:2048 -sha256 -days 365 -nodes -keyout certs/localhost.key -out certs/localhost.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
