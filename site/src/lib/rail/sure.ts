// How sure a fact of the records is, worked out from its `basis` as data/CLAUDE.md says: read where a claim names the
// thing outright, inferred where its claims only show it, and a guess where it has none.
import type { Claim } from '../../built/schemas/claim.d.ts';

/** How sure a fact is, where it is not read outright from a source that names the thing. */
export type Unsure = 'inferred' | 'guessed';

/** Why a record holds a fact: the `basis` of data/schemas/common.schema.json, as far as this needs it. */
export interface Basis {
    claims?: string[];
    inferred?: true;
}

/** How sure a fact with this basis is: nothing where a claim names the thing outright. */
export function unsureOf(basis: Basis, claims: Map<string, Claim>): Unsure | undefined {
    const cited = basis.claims ?? [];
    if (cited.length === 0) return 'guessed';
    const named = basis.inferred !== true && cited.some((id) => claims.get(id)?.unnamed !== true);
    return named ? undefined : 'inferred';
}

/** The less sure of several facts' standings: a guess before an inference, and nothing where all are read. */
export function leastSure(all: (Unsure | undefined)[]): Unsure | undefined {
    if (all.includes('guessed')) return 'guessed';
    return all.includes('inferred') ? 'inferred' : undefined;
}
