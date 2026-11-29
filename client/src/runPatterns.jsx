import React from "react";

// Løbemønstre (run patterns) on the Kampplan pitch — arrows drawn from a
// formation slot, optionally chained (run, then pass). Same behaviour as the
// "Kampplan løbemønstre" prototype: drag from a player to draw, drag from an
// arrow's end to continue the pattern, select an arrow to bend it (white
// handle) or move its end (red handle).
//
// Coordinates are pitch units in a 100 x 125 viewBox (the pitch's own
// drawing box, see PitchLines in lineup.jsx). A slot at x/y percent sits at
// (x, y * 1.25). Each arrow stores d (end) and c (bend control) *relative to
// its start*, so an arrow follows its slot if the formation layout moves.
// An arrow whose slot no longer exists (formation changed to one with fewer
// slots) is simply not drawn; it comes back if the slot does.

export const VB_W = 100;
export const VB_H = 125;

export const RUN_COLORS = [
  ["#FFFFFF", "Hvid"],
  ["#F5C518", "Gul"],
  ["#E2231A", "Rød"],
  ["#111111", "Sort"],
];

// Team setting with older teams/plans (no setting stored) treated as "all on".
export function lineTypesOf(team) {
  return { dash: true, zig: true, ...((team && team.runLineTypes) || {}) };
}

export function arrowStyleName(a) {
  if (a.dash && a.zig) return "Stiplet zigzag";
  if (a.zig) return "Zigzag";
  if (a.dash) return "Stiplet";
  return "Fuld streg";
}

const fx = (n) => n.toFixed(2);
const nrm = (v) => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};
export const bz = (g, t) => {
  const u = 1 - t;
  return {
    x: u * u * g.S.x + 2 * u * t * g.C.x + t * t * g.E.x,
    y: u * u * g.S.y + 2 * u * t * g.C.y + t * t * g.E.y,
  };
};
const bd = (g, t) => ({
  x: 2 * (1 - t) * (g.C.x - g.S.x) + 2 * t * (g.E.x - g.C.x),
  y: 2 * (1 - t) * (g.C.y - g.S.y) + 2 * t * (g.E.y - g.C.y),
});

export function slotPoint(slot) {
  return { x: slot.x, y: (slot.y * VB_H) / 100 };
}

// Start/end/control of an arrow in absolute pitch units, or null when its
// slot (or the arrow it continues) is gone.
export function arrowGeo(arrows, slots, a, depth = 0) {
  let S;
  if (a.from && a.from.slot != null) {
    const s = slots[a.from.slot];
    if (!s) return null;
    S = slotPoint(s);
  } else if (a.from && a.from.a) {
    const par = arrows.find((x) => x.id === a.from.a);
    if (!par || depth > 30) return null;
    const pg = arrowGeo(arrows, slots, par, depth + 1);
    if (!pg) return null;
    S = pg.E;
  } else return null;
  const E = { x: S.x + a.d.x, y: S.y + a.d.y };
  const C = a.c ? { x: S.x + a.c.x, y: S.y + a.c.y } : { x: (S.x + E.x) / 2, y: (S.y + E.y) / 2 };
  return { S, E, C };
}

const STROKE = 0.8;
const HEAD = 2.7;

export function arrowPath(g, zig) {
  const dir = nrm(bd(g, 1));
  const h = { S: g.S, C: g.C, E: { x: g.E.x - dir.x * 1.6, y: g.E.y - dir.y * 1.6 } };
  if (!zig) return `M${fx(h.S.x)} ${fx(h.S.y)}Q${fx(h.C.x)} ${fx(h.C.y)} ${fx(h.E.x)} ${fx(h.E.y)}`;
  let len = 0;
  let prev = h.S;
  for (let i = 1; i <= 20; i++) {
    const q = bz(h, i / 20);
    len += Math.hypot(q.x - prev.x, q.y - prev.y);
    prev = q;
  }
  const N = Math.max(4, Math.round(len / 1.5));
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const q = bz(h, t);
    const n = nrm(bd(h, t));
    const o = i === 0 || i === N ? 0 : i % 2 ? 1 : -1;
    d += (i ? "L" : "M") + fx(q.x - n.y * o) + " " + fx(q.y + n.x * o);
  }
  return d;
}

export function arrowHead(g) {
  const d = nrm(bd(g, 1));
  const b = { x: g.E.x - d.x * HEAD, y: g.E.y - d.y * HEAD };
  const n = { x: -d.y * HEAD * 0.5, y: d.x * HEAD * 0.5 };
  return `${fx(g.E.x)},${fx(g.E.y)} ${fx(b.x + n.x)},${fx(b.y + n.y)} ${fx(b.x - n.x)},${fx(b.y - n.y)}`;
}

// Deleting an arrow also deletes everything chained off it.
export function deleteArrow(arrows, id) {
  const kids = arrows.filter((a) => a.from && a.from.a === id).map((a) => a.id);
  let next = arrows.filter((a) => a.id !== id);
  kids.forEach((k) => {
    next = deleteArrow(next, k);
  });
  return next;
}

export function newArrowId() {
  return "a" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

const svgBox = { position: "absolute", inset: 0, width: "100%", height: "100%" };

function StepBadge({ g, color, step }) {
  const m = bz(g, 0.5);
  return (
    <g transform={`translate(${fx(m.x)} ${fx(m.y)})`} pointerEvents="none">
      <circle r="1.9" fill="#111111" stroke={color} strokeWidth="0.35" />
      <text y="0.8" textAnchor="middle" fontSize="2.3" fontWeight="700" fill="#FFFFFF" fontFamily="Inter, system-ui, sans-serif">
        {step}
      </text>
    </g>
  );
}

// The arrows themselves — drawn under the player markers so a marker covers
// the start of its own arrows. Never interactive.
export function RunPatternArt({ arrows, slots, selectedId, showSteps = true, preview }) {
  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} style={{ ...svgBox, pointerEvents: "none" }} aria-hidden="true">
      {(arrows || []).map((a) => {
        const g = arrowGeo(arrows, slots, a);
        if (!g) return null;
        const path = arrowPath(g, a.zig);
        return (
          <g key={a.id}>
            {selectedId === a.id && (
              <path d={path} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2.4" strokeLinecap="round" />
            )}
            <path
              d={path}
              fill="none"
              stroke={a.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={a.dash ? "1.8 1.2" : undefined}
            />
            <polygon points={arrowHead(g)} fill={a.color} />
            {showSteps && <StepBadge g={g} color={a.color} step={a.step} />}
          </g>
        );
      })}
      {preview && Math.hypot(preview.E.x - preview.S.x, preview.E.y - preview.S.y) > 2 && (
        <g opacity="0.75">
          <path
            d={arrowPath(preview, preview.zig)}
            fill="none"
            stroke={preview.color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={preview.dash ? "1.8 1.2" : undefined}
          />
          <polygon points={arrowHead(preview)} fill={preview.color} />
        </g>
      )}
    </svg>
  );
}

// The hit targets and handles — laid on top of the markers while the coach
// is in "Løbemønstre" mode. Everything visible is in RunPatternArt; this
// layer is transparent apart from the handles.
export function RunPatternControls({ arrows, slots, selectedId, innerRef, onPointerDown }) {
  return (
    <svg
      ref={innerRef}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      style={{ ...svgBox, touchAction: "none", cursor: "crosshair" }}
      onPointerDown={(e) => onPointerDown(e, null)}
    >
      {slots.map((s, i) => {
        const p = slotPoint(s);
        return (
          <circle
            key={`s${i}`}
            cx={p.x}
            cy={p.y}
            r="5"
            fill="transparent"
            style={{ cursor: "crosshair" }}
            onPointerDown={(e) => onPointerDown(e, { kind: "slot", index: i })}
          />
        );
      })}
      {(arrows || []).map((a) => {
        const g = arrowGeo(arrows, slots, a);
        if (!g) return null;
        return (
          <path
            key={`h${a.id}`}
            d={arrowPath(g, false)}
            fill="none"
            stroke="transparent"
            strokeWidth="4"
            style={{ cursor: "pointer" }}
            onPointerDown={(e) => onPointerDown(e, { kind: "arrow", id: a.id })}
          />
        );
      })}
      {(arrows || []).map((a) => {
        const g = arrowGeo(arrows, slots, a);
        if (!g) return null;
        const isSel = selectedId === a.id;
        if (!isSel) {
          return (
            <circle
              key={`e${a.id}`}
              cx={g.E.x}
              cy={g.E.y}
              r="1.6"
              fill="rgba(255,255,255,0.01)"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="0.3"
              strokeDasharray="0.7 0.5"
              style={{ cursor: "crosshair" }}
              onPointerDown={(e) => onPointerDown(e, { kind: "end", id: a.id })}
            />
          );
        }
        const m = bz(g, 0.5);
        return (
          <g key={`e${a.id}`}>
            <circle
              cx={g.E.x}
              cy={g.E.y}
              r="3.2"
              fill="transparent"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="0.3"
              strokeDasharray="0.7 0.5"
              style={{ cursor: "crosshair" }}
              onPointerDown={(e) => onPointerDown(e, { kind: "end", id: a.id })}
            />
            <circle
              cx={m.x}
              cy={m.y}
              r="1.7"
              fill="#FFFFFF"
              stroke="#111111"
              strokeWidth="0.4"
              style={{ cursor: "move" }}
              onPointerDown={(e) => onPointerDown(e, { kind: "bend", id: a.id })}
            />
            <circle
              cx={g.E.x}
              cy={g.E.y}
              r="1.7"
              fill="#E2231A"
              stroke="#FFFFFF"
              strokeWidth="0.4"
              style={{ cursor: "move" }}
              onPointerDown={(e) => onPointerDown(e, { kind: "move-end", id: a.id })}
            />
          </g>
        );
      })}
    </svg>
  );
}
