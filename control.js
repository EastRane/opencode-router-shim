import { spawn, exec, execSync } from "node:child_process"
import { readFile, writeFile, mkdir } from "node:fs/promises"
import { homedir } from "node:os"
import { join, dirname } from "node:path"

export const PORT = 8787
const STATE_FILE = join(homedir(), ".config", "opencode", "shim-state.json")

// Stops the process listening on PORT and its wrapper parents (cmd, npx).
// Only processes whose command line mentions provider-shim are stopped.
const STOP_PS = `$owner = (Get-NetTCPConnection -LocalPort ${PORT} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess; $ids = @(); $p = $owner; while ($p) { $proc = Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -eq $p } | Select-Object -First 1; if (-not $proc -or $proc.CommandLine -notmatch 'provider-shim') { break }; $ids += $p; $p = $proc.ParentProcessId }; $ids | ForEach-Object { taskkill /PID $_ /F | Out-Null }`
const STOP_CMD = `powershell -NoProfile -Command "${STOP_PS}"`

export async function readState() {
  try {
    return { enabled: true, provider: "baidu", ...JSON.parse(await readFile(STATE_FILE, "utf8")) }
  } catch {
    return { enabled: true, provider: "baidu" }
  }
}

export async function writeState(state) {
  await mkdir(dirname(STATE_FILE), { recursive: true })
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2))
}

export async function isUp() {
  try {
    await fetch(`http://localhost:${PORT}/v1/models`, { signal: AbortSignal.timeout(500) })
    return true
  } catch {
    return false
  }
}

export function stopShim() {
  return new Promise((resolve) => exec(STOP_CMD, () => resolve()))
}

// Synchronous version, for use inside the process "exit" handler.
export function stopShimSync() {
  try {
    execSync(STOP_CMD, { stdio: "ignore" })
  } catch {}
}

export function startShim(provider) {
  const child = spawn(
    "npx",
    ["openrouter-provider-shim", "serve", "--port", String(PORT),
     "--provider-only", provider, "--no-fallbacks"],
    { stdio: "ignore", shell: true, windowsHide: true }
  )
  child.unref()
}