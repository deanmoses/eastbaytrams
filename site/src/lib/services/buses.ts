// The sentence a service's page says of the buses on its streets today. It is worked out from the buses the page
// names, so a new timetable changes it with no one writing it.
import type { BusNow, StreetRidden } from './types.ts';

const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

/**
 * Which buses follow the service, each on the street it shares the most of: "Today AC Transit’s 72, 72L, and 72M run
 * along San Pablo Avenue, and the 1T along International Boulevard." The streets come in the order the service ran
 * them. An operator is named the first time one of its buses is, and nothing is said where no bus follows.
 */
export function busesInWords(buses: BusNow[], streets: Pick<StreetRidden, 'name'>[]): string | undefined {
    const order = streets.map((street) => street.name);
    const place = (street: string): number => (order.includes(street) ? order.indexOf(street) : order.length);
    const mains = [...new Set(buses.map((bus) => bus.main))].toSorted((a, b) => place(a) - place(b));
    const named = new Set<string>();
    const clauses = mains.map((street, at) => {
        const on = buses
            .filter((bus) => bus.main === street)
            .toSorted((a, b) => a.route.localeCompare(b.route, 'en', { numeric: true }));
        const operators = [...new Set(on.map((bus) => bus.operator))];
        const routes = operators.map((operator) => {
            const own = list.format(on.filter((bus) => bus.operator === operator).map((bus) => bus.route));
            const first = !named.has(operator);
            named.add(operator);
            return first ? `${operator}\u{2019}s ${own}` : `the ${own}`;
        });
        const verb = on.length > 1 ? 'run' : 'runs';
        return `${list.format(routes)}${at === 0 ? ` ${verb}` : ''} along ${street}`;
    });
    if (clauses.length === 0) return undefined;
    return `Today ${clauses.length === 2 ? clauses.join(', and ') : list.format(clauses)}.`;
}
