# models/

This project keeps domain shapes as plain TypeScript interfaces in
`src/types/index.ts` rather than as classes in this folder. With the
Repository Pattern used throughout the backend, repositories already own
the mapping between database rows and typed objects — a separate
class-based "model" layer would just duplicate that mapping without
adding behavior (there's no ORM-style active record here; all SQL lives
in `repositories/`).

This folder is kept as a placeholder matching the originally requested
project structure, and is the natural place to add class-based models
later if the project moves to an ORM (e.g. Prisma/TypeORM) instead of
raw `pg` queries.
