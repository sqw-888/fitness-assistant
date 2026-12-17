# 知身 · 本地 PostgreSQL 管理(免安装版,装在 D:\PostgreSQL)
# 用法:
#   powershell -File scripts/pg.ps1 start    # 启动
#   powershell -File scripts/pg.ps1 stop     # 停止
#   powershell -File scripts/pg.ps1 status   # 查看状态
param(
  [Parameter(Position = 0)]
  [ValidateSet('start', 'stop', 'status')]
  [string]$Action = 'status'
)

$pgBin   = 'D:\PostgreSQL\pgsql\bin'
$dataDir = 'D:\PostgreSQL\data'
$logFile = 'D:\PostgreSQL\pg.log'

switch ($Action) {
  'start'  { & "$pgBin\pg_ctl.exe" -D $dataDir -l $logFile start }
  'stop'   { & "$pgBin\pg_ctl.exe" -D $dataDir stop }
  'status' { & "$pgBin\pg_ctl.exe" -D $dataDir status }
}
