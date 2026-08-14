import { spawn, spawnSync } from "node:child_process";

const port = process.env.SMOKE_PORT ?? "3101";
const command = process.execPath;
const nextCli = "node_modules/next/dist/bin/next";
const output = [];

const server = spawn(command, [nextCli, "start", "-p", port], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
    SUPABASE_SERVICE_ROLE_KEY: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

server.stdout.on("data", (chunk) => output.push(chunk.toString()));
server.stderr.on("data", (chunk) => output.push(chunk.toString()));

async function waitForServer() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error("Production server exited before becoming ready.");
    try {
      await fetch(`http://127.0.0.1:${port}/`, { redirect: "manual" });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error("Timed out waiting for the production server.");
}

async function assertStatus(path, expected) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual" });
  if (response.status !== expected) {
    throw new Error(`${path} returned ${response.status}; expected ${expected}.`);
  }
  return response;
}

function stopServer() {
  if (server.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  } else {
    server.kill("SIGTERM");
  }
}

try {
  await waitForServer();
  await assertStatus("/", 200);
  await assertStatus("/login", 200);
  const dashboard = await assertStatus("/dashboard", 307);
  if (!dashboard.headers.get("location")?.includes("/login?error=configuration")) {
    throw new Error("/dashboard did not redirect to the configuration error state.");
  }
  const health = await assertStatus("/api/health", 503);
  const healthBody = await health.json();
  if (healthBody.status !== "degraded") throw new Error("Health endpoint did not report degraded status.");
  console.log("Production smoke test passed with Supabase intentionally unconfigured.");
} catch (error) {
  console.error(output.join(""));
  throw error;
} finally {
  stopServer();
}
