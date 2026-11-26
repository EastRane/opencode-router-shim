/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import { createSignal } from "solid-js"
import { readState, writeState, isUp, startShim, stopShim } from "./control.js"

const GREEN = "#4ade80"
const RED = "#f87171"
const MUTED = "#8a8a8a"

export default Plugin.define({
  id: "opencode-router-shim.tui",
  setup(ctx) {
    const toast = (message: string, variant: any = "info") => ctx.ui.toast.show({ message, variant })
    const errorText = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause))

    const [status, setStatus] = createSignal({ running: false, provider: "" })
    async function refresh() {
      try {
        const state = await readState()
        setStatus({ running: await isUp(), provider: state.provider })
      } catch {}
    }
    refresh()
    const timer = setInterval(refresh, 3000)

    ctx.ui.slot({
      append: "sidebar.footer",
      render: () => (
        <box flexDirection="row">
          <text fg={status().running ? GREEN : RED}>
            ● {status().running ? "on" : "off"}
          </text>
          <text fg={MUTED}>  ·  {status().provider}</text>
        </box>
      ),
    })

    ctx.ui.slot({
      append: "app",
      render() {
        ctx.keymap.layer(() => ({
          mode: "global",
          commands: [{
            id: "shim.control",
            title: "Shim",
            group: "Shim",
            palette: true,
            slash: { name: "shim", arguments: true },
            run: async (input: string) => {
              const provider = (input ?? "").trim()
              try {
                const state = await readState()

                if (provider === "") {
                  if (await isUp()) {
                    await stopShim()
                    toast("Shim off", "success")
                  } else {
                    startShim(state.provider)
                    toast(`Shim on · ${state.provider}`, "success")
                  }
                } else {
                  await writeState({ ...state, provider })
                  await stopShim()
                  startShim(provider)
                  toast(`Shim switching to ${provider}`, "success")
                }
              } catch (cause) {
                toast(`Shim error: ${errorText(cause)}`, "error")
              }
              refresh()
            },
          }],
        }))
        return null
      },
    })

    return () => clearInterval(timer)
  },
})