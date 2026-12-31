import { readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { Db, Statement } from '../../hosting/saves'

/** 메모리 안의 SQLite를 D1처럼 쓴다. D1도 SQLite라서 같은 문장이 돈다. */
export function memoryDb(): Db & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:')
  raw.exec(readFileSync('hosting/schema.sql', 'utf8'))
  const statement = (sql: string, values: SQLInputValue[]): Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T>() => (raw.prepare(sql).get(...values) as T | undefined) ?? null,
    run: async () => raw.prepare(sql).run(...values),
  })
  return { raw, prepare: (sql) => statement(sql, []) }
}
