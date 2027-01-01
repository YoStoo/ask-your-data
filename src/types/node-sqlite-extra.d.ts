import "node:sqlite";

declare module "node:sqlite" {
  interface DatabaseSync {
    enableDefensive(enabled: boolean): void;
    setAuthorizer(
      callback:
        | ((
            actionCode: number,
            arg1: string | null,
            arg2: string | null,
            dbName: string | null,
            triggerOrView: string | null,
          ) => number)
        | null,
    ): void;
  }

  namespace constants {
    const SQLITE_OK: number;
    const SQLITE_DENY: number;
    const SQLITE_SELECT: number;
    const SQLITE_READ: number;
    const SQLITE_FUNCTION: number;
    const SQLITE_RECURSIVE: number;
  }
}
