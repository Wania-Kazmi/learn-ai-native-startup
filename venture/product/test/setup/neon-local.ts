// Runs in the Workers runtime before each test file: points Neon's driver at the tests' WebSocket
// proxy and the throwaway Postgres behind it (test/setup/postgres.ts), without TLS. The driver's
// settings are shared by every module of the isolate, the Worker's included, so the Worker's own
// code needs no test switch. Live, none of this runs, and the driver reaches Neon as usual.
import { neonConfig } from "@neondatabase/serverless";
import { inject } from "vitest";

const proxy = inject("wsProxy");
neonConfig.wsProxy = (host, port) => `${proxy}/v1?address=${host}:${port}`;
neonConfig.useSecureWebSocket = false;
neonConfig.pipelineTLS = false;
neonConfig.pipelineConnect = false;
