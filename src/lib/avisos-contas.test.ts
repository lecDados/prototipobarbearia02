import { expect, it } from "vitest";
import { avisosContas } from "./avisos-contas";

const hoje = "2026-12-19";

it("avisa conta que vence amanhã e hoje", () => {
  expect(avisosContas([{ name: "Aluguel", due_date: "2026-12-20", status: "pendente" }], hoje)).toEqual(["Sua conta Aluguel vence amanhã. /!\\"]);
  expect(avisosContas([{ name: "Internet", due_date: "2026-12-19", status: "pendente" }], hoje)).toEqual(["Sua conta Internet vence hoje. /!\\"]);
});
it("avisa conta atrasada com a data do vencimento", () => {
  const [msg] = avisosContas([{ name: "Aluguel", due_date: "2026-12-18", status: "pendente" }], hoje);
  expect(msg).toMatch(/^Sua conta Aluguel está atrasada desde .+! \/!\\$/);
});
it("ignora contas pagas e as que vencem depois de amanhã", () => {
  expect(avisosContas([
    { name: "Luz", due_date: "2026-12-10", status: "paga" },
    { name: "Água", due_date: "2026-12-21", status: "pendente" },
  ], hoje)).toEqual([]);
});
it("coloca as mais atrasadas primeiro", () => {
  const r = avisosContas([
    { name: "Amanhã", due_date: "2026-12-20", status: "pendente" },
    { name: "Recente", due_date: "2026-12-17", status: "pendente" },
    { name: "Antiga", due_date: "2026-11-20", status: "pendente" },
  ], hoje);
  expect(r.map((m) => m.split(" ")[2])).toEqual(["Antiga", "Recente", "Amanhã"]);
});
