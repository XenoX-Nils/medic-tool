import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import App from "../src/App";
import { memoryStore } from "../src/engine/storage";

test("App zeigt beim ersten Start die Script-Wahl", async () => {
  render(<App store={memoryStore()} />);
  expect(await screen.findByRole("heading", { name: /Welches Medic-Script/ })).toBeInTheDocument();
});
