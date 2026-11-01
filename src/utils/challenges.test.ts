import { describe, expect, it } from "vitest";
import { leaderOf, opponentProjectCandidates, projectsLedBy, toDateInput } from "./challenges";

const projects = [
  { id: "a", members: { u1: "leader", u2: "partner" } },
  { id: "b", members: { u2: "leader" } },
  { id: "c", members: { u3: "contributor" } },
];

describe("challenges utils", () => {
  it("acha o líder pelo mapa de membros", () => {
    expect(leaderOf(projects[0].members)).toBe("u1");
    expect(leaderOf(projects[2].members)).toBeNull();
    expect(leaderOf(undefined)).toBeNull();
  });

  it("lista só os projetos liderados pelo usuário", () => {
    expect(projectsLedBy(projects, "u1").map((p) => p.id)).toEqual(["a"]);
    expect(projectsLedBy(projects, "u9")).toEqual([]);
  });

  it("candidatos a adversário têm líder e não são do próprio usuário", () => {
    expect(opponentProjectCandidates(projects, "u1").map((p) => p.id)).toEqual(["b"]);
  });

  it("formata a data para o input", () => {
    expect(toDateInput(new Date(2026, 10, 1))).toBe("2026-11-01");
  });
});
