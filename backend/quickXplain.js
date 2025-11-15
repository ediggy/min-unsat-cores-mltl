// quickxplain.js
// TODO: Look up Explainability Certificate in model checking (Kind2)
// and make this tool a first stab at an explainability certificate :)
// Case study in "what is useful" - make this a section in related work


const { checkSat } = require("./z3.js");

// ---------------------------------------------------------
// QX procedure: entry point
// ---------------------------------------------------------
async function QX(A) {
    if (A.length === 0) return { conflictSet: [], vars: [] };

    const { sat, coreFormulas, vars } = await checkSat(A);

    if (sat) {
        return { conflictSet: "No conflict set", vars: [] };
    } else {
        const conflictSet = await QXprime([], A, []);
        return { conflictSet, vars };
    }
}

// ---------------------------------------------------------
// QX' procedure: recursive conflict finding
// ---------------------------------------------------------
async function QXprime(d, A, B) {
    const { sat } = await checkSat(B);

    if (d.length > 0 && !sat) {
        return [];
    }

    if (A.length === 1) {
        return A;
    }

    // Split A into two parts
    const k = Math.floor(A.length / 2);
    const A1 = A.slice(0, k);
    const A2 = A.slice(k);

    // Recursive calls
    const X2 = await QXprime(A1, A2, [...B, ...A1]);
    const X1 = await QXprime(X2, A1, [...B, ...X2]);

    return [...X1, ...X2];
}

// ---------------------------------------------------------
// Main runner
// ---------------------------------------------------------
async function main(formulas) {

    // Run QuickXplain
    const core = await QX(formulas);

    // Return structured JSON for use in frontend
    return { core };
}

module.exports = main;