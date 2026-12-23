import { describe, expect, it } from "vitest";
import { aiError, QuotaError } from "@/lib/aiError";

const response = (body: object, status = 429) => new Response(JSON.stringify(body), { status });

describe("aiError", () => {
  it("reconhece a cota esgotada", async () => {
    const error = await aiError(response({ error: "Limite", code: "QUOTA_EXCEEDED" }), "padrão");
    expect(error).toBeInstanceOf(QuotaError);
    expect(error.message).toBe("Limite");
  });

  it("outros erros seguem comuns, com texto padrão se preciso", async () => {
    expect(await aiError(response({ error: "Aguarde" }), "padrão")).not.toBeInstanceOf(QuotaError);
    expect((await aiError(new Response("<html>", { status: 500 }), "padrão")).message).toBe("padrão");
  });
});
