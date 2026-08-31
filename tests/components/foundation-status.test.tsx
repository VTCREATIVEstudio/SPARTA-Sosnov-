import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FoundationStatus } from "@/components/foundation-status";

describe("FoundationStatus", () => {
  it("exposes its status through an accessible status role", () => {
    render(<FoundationStatus />);

    expect(screen.getByRole("status")).toHaveTextContent("Foundation ready");
  });
});
