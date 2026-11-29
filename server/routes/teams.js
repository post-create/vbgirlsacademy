const express = require("express");
const crypto = require("crypto");
const pool = require("../db");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const name = (req.body.name || "Nyt hold").trim() || "Nyt hold";
    const id = crypto.randomUUID();
    await pool.query("insert into teams (id, name) values ($1, $2)", [id, name]);
    res.status(201).json({ id, name, runLineTypes: { dash: true, zig: true } });
  } catch (err) {
    next(err);
  }
});

// Renames the team and/or changes which run-pattern line styles (dashed,
// zigzag) its Kampplaner can draw — either field may be left out.
router.patch("/:id", async (req, res, next) => {
  try {
    const { name, runLineTypes } = req.body || {};
    const lineTypes =
      runLineTypes && typeof runLineTypes === "object"
        ? JSON.stringify({ dash: runLineTypes.dash !== false, zig: runLineTypes.zig !== false })
        : null;
    const { rows } = await pool.query(
      `update teams set name = coalesce($2, name), run_line_types = coalesce($3::jsonb, run_line_types)
       where id = $1 returning id, name, run_line_types`,
      [req.params.id, name ?? null, lineTypes]
    );
    if (!rows[0]) return res.status(404).json({ error: "Team not found" });
    res.json({
      id: rows[0].id,
      name: rows[0].name,
      runLineTypes: { dash: true, zig: true, ...(rows[0].run_line_types || {}) },
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await pool.query("delete from teams where id = $1", [req.params.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
