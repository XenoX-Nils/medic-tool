import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import App from "../src/App";

test("App zeigt den Titel Medic Tool", () => {
  render(<App />);
  expect(screen.getByText(/Medic Tool/)).toBeInTheDocument();
});
