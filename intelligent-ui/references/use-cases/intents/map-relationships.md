# Map relationships

**Use when** The user needs to see which items connect and the meaning of those connections.

**Needs** Named entities and verified edges. Know the direction, relationship type and any shared endpoints.

**Build** Use Basic `hub` for one center linked to exactly two peripheral nodes. For a hub with one to eight peripheral nodes, the underlying `Network layout="hub"` links only the first node to each of the remaining nodes. Use `Flow` for a simple directed split or join and `Graph` for explicit directed edges, including links between peripheral nodes. Use a labeled `Diagram` for other geometry or undirected connections.

**Check** When location and connectivity differ, keep both visible. A crossing alone cannot establish a connection. Use an explicit junction marker or enlarge the ambiguous region.

**Missing data or simpler answer** Show verified edges only and name the missing links in prose. A simple relationship may need only a sentence.

**Related** [Find dependencies](find-dependencies.md), [Trace a failure](trace-a-failure.md)

## Synthetic example

```jsx
<UI title="Which sensors are paired to the hub">
  <Use id="hub" center="Hub" left="North sensor" right="South sensor" caption="Each dashed line is a confirmed pairing with the hub. Pairing has no direction."/>
</UI>
```
