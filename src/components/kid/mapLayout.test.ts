import { describe, expect, it } from "vitest";
import { layoutNodes, layoutProgress, layoutRoads, MAP, pointAt } from "./mapLayout";

describe("mapLayout", () => {
  it.each([3, 4, 5, 6])("거점이 %i개여도 화면 안에서 아래에서 위로 놓인다", (count) => {
    const nodes = layoutNodes(count);
    expect(nodes[0][1]).toBe(MAP.bottom);
    expect(nodes.at(-1)![1]).toBe(MAP.top);
    nodes.slice(1).forEach(([, y], i) => expect(y).toBeLessThan(nodes[i][1]));
    nodes.forEach(([x]) => expect(x > 60 && x < 330).toBe(true));
  });

  it("길은 앞 거점에서 시작해 다음 거점에서 끝난다", () => {
    const nodes = layoutNodes(5);
    layoutRoads(nodes).forEach((road, i) => {
      expect(pointAt(road, 0)).toEqual(nodes[i]);
      expect(pointAt(road, 1)).toEqual(nodes[i + 1]);
    });
  });

  it("출발 전, 걷는 중, 도착에 따라 걸어온 길이 늘어난다", () => {
    const nodes = layoutNodes(5);
    const roads = layoutRoads(nodes);
    expect(layoutProgress(nodes, roads, -1).walked).toHaveLength(0);
    expect(layoutProgress(nodes, roads, 1).walked).toHaveLength(2);
    expect(layoutProgress(nodes, roads, 4).walked).toHaveLength(4);
  });
});
