import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InstallApp } from "@/components/install-app";

beforeEach(() => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Home-screen installation", () => {
  it("invokes the browser install prompt only after a user click", async () => {
    render(<InstallApp />);
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: "dismissed" }) });
    fireEvent(window, event);
    expect(prompt).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));
  });

  it("hides installation after the browser confirms installation", () => {
    render(<InstallApp />);
    expect(screen.getByRole("button")).toBeInTheDocument();
    fireEvent(window, new Event("appinstalled"));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not offer installation in standalone mode", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    render(<InstallApp />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});