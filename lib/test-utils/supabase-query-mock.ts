// Reusable chainable mock for the Supabase query builder. Every filter/modifier
// method (.select/.eq/.gte/.not/.in/.order/.limit/.ilike/...) returns the same
// builder so call chains of arbitrary shape work, and the builder itself is
// thenable so both `await query` and `await query.maybeSingle()/.single()`
// resolve to the configured `{ data, error }` result.
export type QueryResult<T = unknown> = { data: T; error: unknown };

export function createQueryBuilderMock<T = unknown>(result: QueryResult<T>) {
  const builder: any = {
    select: jest.fn(() => builder),
    insert: jest.fn(() => builder),
    update: jest.fn(() => builder),
    upsert: jest.fn(() => builder),
    delete: jest.fn(() => builder),
    eq: jest.fn(() => builder),
    neq: jest.fn(() => builder),
    gte: jest.fn(() => builder),
    lte: jest.fn(() => builder),
    gt: jest.fn(() => builder),
    lt: jest.fn(() => builder),
    not: jest.fn(() => builder),
    in: jest.fn(() => builder),
    ilike: jest.fn(() => builder),
    order: jest.fn(() => builder),
    limit: jest.fn(() => builder),
    maybeSingle: jest.fn(() => Promise.resolve(result)),
    single: jest.fn(() => Promise.resolve(result)),
    then: (onFulfilled: (r: QueryResult<T>) => unknown, onRejected?: (e: unknown) => unknown) =>
      Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return builder;
}
