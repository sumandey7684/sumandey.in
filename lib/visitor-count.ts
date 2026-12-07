import { visitorCountConfig } from "@/config/visitor-count";

/** Returns the frozen historical visitor total. Live analytics growth is off. */
export async function getVisitorCount(): Promise<number> {
  return visitorCountConfig.baseline;
}
