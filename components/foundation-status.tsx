import { getFoundationStatus } from "@/lib/foundation";

export function FoundationStatus() {
  return <p role="status">{getFoundationStatus()}</p>;
}
