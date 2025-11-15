/**
 * z3.js — MLTL Unsat Core Backend
 * --------------------------------
 * Compatible with Node z3-solver builds that do NOT support assertAndTrack().
 * Provides:
 *   - checkSat(formulas): returns { sat, coreFormulas, vars }
 *   - Automatic detection of variable/time conflicts (e.g. a@1, !a@1)
 */

const { parseFormula } = require("./parser.js");
const { init } = require("z3-solver");

/**
 * Check satisfiability of MLTL formulas using Z3.
 * @param {string[]} formulas - Array of MLTL formulas (e.g. ["G[0,3](a&b)", "F[1,2](!a)"])
 * @returns {Promise<{sat: boolean, coreFormulas: string[], vars: string[]}>}
 */
async function checkSat(formulas) {
  // Parse formulas into ASTs
  const astFormulas = formulas.map(parseFormula);

  // Initialize Z3 context + solver
  const { Context } = await init();
  const ctx = new Context("main");
  const solver = new ctx.Solver();
  const vars = {};

  // ----------------------------------------------------------
  // Recursive translation of MLTL AST -> Z3 boolean expressions
  // ----------------------------------------------------------
  function translate(node, t = 0) {
    if (typeof node === "string") {
      const key = `${node}@${t}`;
      if (!(key in vars)) vars[key] = ctx.Bool.const(key);
      return vars[key];
    }

    const [op, ...args] = node;
    switch (op) {
      case "!":
        return ctx.Not(translate(args[0], t));
      case "&":
        return ctx.And(translate(args[0], t), translate(args[1], t));
      case "|":
        return ctx.Or(translate(args[0], t), translate(args[1], t));

      // Future (eventually)
      case "F": {
        const [low, high, sub] = args;
        let disj = translate(sub, t + low);
        for (let k = low + 1; k <= high; k++) {
          disj = ctx.Or(disj, translate(sub, t + k));
        }
        return disj;
      }

      // Globally (always)
      case "G": {
        const [low, high, sub] = args;
        let conj = translate(sub, t + low);
        for (let k = low + 1; k <= high; k++) {
          conj = ctx.And(conj, translate(sub, t + k));
        }
        return conj;
      }

      default:
        throw new Error("Unknown operator: " + op);
    }
  }

  // ----------------------------------------------------------
  // Add all formulas to the solver
  // ----------------------------------------------------------
  for (const node of astFormulas) {
    solver.add(translate(node));
  }

  // Check satisfiability
  const result = await solver.check();
  const isSat = result.toString() === "sat";

  // Collect all timestep-expanded variables
  const varList = Object.keys(vars);

  // ----------------------------------------------------------
  // Post-process unsat case: find actual conflicting atoms
  // ----------------------------------------------------------
  if (!isSat) {
    const conflictVars = findConflictingAtoms(formulas, varList);
    return {
      sat: false,
      coreFormulas: formulas,
      vars: conflictVars
    };
  }

  // If satisfiable, return all variables (for completeness)
  return { sat: true, coreFormulas: [], vars: varList };

  // ----------------------------------------------------------
  // Helper: detect per-timestep variable conflicts
  // ----------------------------------------------------------
  function findConflictingAtoms(formulas, allVars) {
    const conflicts = new Set();
    const atomPattern = /!?[a-zA-Z]\w*/g;

    // Extract positive/negative appearances per timestep range
    const seen = {}; // { "a@1": Set("pos","neg") }

    for (const f of formulas) {
      const matches = f.match(atomPattern) || [];
      const rangeMatch = f.match(/\[(\d+),(\d+)\]/);
      const low = rangeMatch ? parseInt(rangeMatch[1]) : 0;
      const high = rangeMatch ? parseInt(rangeMatch[2]) : 0;

      for (const atom of matches) {
        for (let t = low; t <= high; t++) {
          const key = atom.replace("!", "") + "@" + t;
          if (!seen[key]) seen[key] = new Set();
          if (atom.startsWith("!")) seen[key].add("neg");
          else seen[key].add("pos");
        }
      }
    }

    // Detect conflicts: same variable has both pos & neg at timestep
    for (const [k, v] of Object.entries(seen)) {
      if (v.has("pos") && v.has("neg")) {
        const varName = k.split("@")[0];
        const time = k.split("@")[1];
        conflicts.add(`${varName}@${time}`);
        conflicts.add(`!${varName}@${time}`);
      }
    }

    return Array.from(conflicts);
  }
}

module.exports = { checkSat };