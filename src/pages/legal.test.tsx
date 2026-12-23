import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { REFUND, TERMS } from "@/content/legal";
import Legal from "@/pages/Legal";

describe("Legal", () => {
  it.each([TERMS, REFUND])("$path mostra título, fornecedor e links", (doc) => {
    const view = render(
      <MemoryRouter>
        <Legal doc={doc} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: doc.title })).toBeTruthy();
    expect(view.container.textContent).toContain("57.957.256/0001-09");
    expect(screen.getByRole("link", { name: TERMS.title }).getAttribute("href")).toBe("/termos");
    expect(screen.getByRole("link", { name: REFUND.title }).getAttribute("href")).toBe("/reembolso");
    expect(document.title).toBe(`${doc.title} | Hub Receitas`);
  });
});
