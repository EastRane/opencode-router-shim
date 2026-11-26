import { Plugin } from "@opencode/plugin"
import { readState, isUp, startShim, stopShim, stopShimSync } from "./control.js"

export default Plugin.define({
  id: "opencode-router-shim",
  async setup() {
    const state = await readState()
    if (await isUp()) await stopShim()
    startShim(state.provider)
    process.on("exit", stopShimSync)
  },
})