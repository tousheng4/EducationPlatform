# SQL Server Infrastructure Notes

## Recommended Version
- SQL Server 2019 or 2022
- Developer Edition (free for dev/test) or Standard/Enterprise for production

## Docker Image
```
mcr.microsoft.com/mssql/server:2022-latest
```

## Recommended Collation
For Chinese content support, use:
```
SQL_Latin1_General_CP1_CI_AS
```
Or for full Chinese collation:
```
Chinese_PRC_CI_AS
```

Note: When using `NVARCHAR` fields (as this project does), the database collation
does not affect Chinese storage — NVARCHAR is always Unicode. The collation only 
affects sorting/comparison behavior.

## Initial Setup (Docker)
```bash
docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=YourStrong@Password" \
    -p 1433:1433 --name cip-sqlserver \
    -v sqlserver-data:/var/opt/mssql \
    -d mcr.microsoft.com/mssql/server:2022-latest
```

## Run Init Scripts
```powershell
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "YourPassword" -f 65001 -i scripts\init\init-sqlserver.sql
```

## Connection String Format (JDBC)
```
jdbc:sqlserver://localhost:1433;databaseName=course_ideology_platform;encrypt=false;trustServerCertificate=true;sendStringParametersAsUnicode=true;characterEncoding=UTF-8
```

Key parameters:
- `sendStringParametersAsUnicode=true` — ensures Chinese strings are sent as Unicode
- `trustServerCertificate=true` — bypass SSL cert validation in dev
- `encrypt=false` — for local dev without TLS setup

## Backup
See `scripts/backup/` for backup scripts.
