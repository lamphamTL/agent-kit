// Runs a judge command with the recursion guard set, enforcing the 5 s limit.
// Resolves to stdout on a zero exit, otherwise null. Never rejects.
import { spawn } from "node:child_process";

const JUDGE_TIMEOUT_MS = 5000;

export function run(command, args, input) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, {
        env: { ...process.env, AGENT_KIT_MODEL_CHECK_NESTED: "1" },
        stdio: ["pipe", "pipe", "ignore"],
        detached: true, // own process group, so a timeout kills its children too
      });
    } catch {
      return resolve(null);
    }
    let out = "";
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      child.stdout.destroy();
      child.unref();
      resolve(value);
    };
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
      finish(null);
    }, JUDGE_TIMEOUT_MS);
    child.on("error", () => finish(null));
    child.stdout.on("data", (chunk) => (out += chunk));
    child.on("close", (code) => finish(code === 0 ? out : null));
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}
