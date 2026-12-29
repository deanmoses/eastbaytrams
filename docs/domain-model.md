# Domain model

This domain model is the terminology we use to discuss the concepts involved in the historic rail network and how they relate. It helps us speak precisely about the subject, and guides the project's data model.

## Track

A stretch of rail, in a street or on its own land, such as a private right-of-way or a pier.

- It has the date a service first ran on it, and the date the last one stopped.
- It has a mode, which could change: horse, cable, steam or electric.
- More than one [service](#service) could use it, and a tram and a train could share it. For example, trams ran on the Key Route's train track on 40th Street, and the Southern Pacific ran both a train and a tram over its track on Webster Street in Oakland.
- It has an owner, a [Company](#company), which could change.

## Service

What a passenger rode: cars running regularly between two ends. A service has a life. It opens, is extended, is rerouted, gets a number, changes operator, is cut back and closes. For example, the numbered Route 4 of 1932 and the Shattuck Avenue car of 1905 are the same service at two points in time, not two different things.

- It has names and numbers, each for a span of dates.
- It has an operator, a [Company](#company), which could change.
- It is a tram or a train.
- It has a mode, horse cable steam etc, which could change.
- Its path is a sequence of [Routings](#routing), which can branch.

### When a service is the same service

- A service goes on through a new number, a new name, a new operator or a new path.
- Where one service became two, or two became one, they are separate services, linked as the one before and the one after.

## Routing

The path one [service](#service) took over [track](#track), for a span of dates. It is what joins a [service](#service) to [track](#track). A service that was extended, cut back or moved to another street has a new routing from that date.

## Company

A company owns [track](#track) and/or operates a [service](#service). One company could own [track](#track) that another ran its [service](#service) over.

- Companies merge, are acquired, are sold to public bodies (the last private company's services passed to AC Transit in 1960). We probably don't need to model most of that, except when a company ends, its track and services pass to another company, on a date.
- A company is the enterprise as the public knew it. A change of legal entity that the public didn't experience as a change (a reorganization, a renaming) is not a new company. For example, "The Key System" is how people refer to a succession of companies that owned those services.
- A change the public _did_ see (Oakland Traction's trams becoming part of the Key System) is one company ending and its track and services passing to another.

## Terminology not used in the domain model

We don't use the following terms in the domain model or the data model. We are careful using them in user-facing labels/content, and only when it's the most appropriate word.

"Line" and "route" are ambiguous; each mean more than one thing in ordinary use, so neither is the name of a kind of thing in the model or the data.

- **Line.** "The Telegraph Avenue line" usually means the [service](#service), named for its main street, and only loosely the rails.
- **Route.** "Route 4" is a number a [service](#service) carried from some date. The path a [service](#service) took is its [routing](#routing).

Both stay in what a reader sees. "The Shattuck line" and "Route 4" are names of a [service](#service), and belong in a heading, a sentence or a page's address.
