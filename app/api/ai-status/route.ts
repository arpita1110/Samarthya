import { NextResponse } from "next/server";
import { aiStatus } from "@/lib/ai-orchestrator";

// Reports the dual-AI orchestrator state. Used by the dashboard's
// MaintenanceGate: when both providers are disabled, AI-backed pages show the
// System Maintenance card while static routes remain unaffected.
export async function GET() {
  return NextResponse.json({
    claude: aiStatus.claude,
    gemini: aiStatus.gemini,
    maintenance: aiStatus.maintenance,
  });
}
