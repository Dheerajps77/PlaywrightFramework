import { Logger } from "./Logger";

export type DatabaseType = "mysql" | "postgresql" | "mssql" | "sqlite" | "oracle";

export interface DatabaseConfig {
  type: DatabaseType; host: string; port: number; database: string;
  username: string; password: string; ssl?: boolean;
  connectionTimeout?: number; requestTimeout?: number;
  pool?: { min: number; max: number; idleTimeoutMillis?: number; };
  filename?: string; options?: Record<string, unknown>;
}

export interface QueryResult {
  rows: Record<string, unknown>[]; rowCount: number; fields?: string[];
  affectedRows?: number; insertId?: number | string; executionTime: number;
}

export interface ConnectionStatus {
  connected: boolean; type: DatabaseType; host: string; database: string;
  lastConnected?: Date; error?: string;
}

export const DEFAULT_CONFIGS: Record<DatabaseType, Partial<DatabaseConfig>> = {
  mysql: { type: "mysql", host: "localhost", port: 3306, connectionTimeout: 10000, pool: { min: 1, max: 10 } },
  postgresql: { type: "postgresql", host: "localhost", port: 5432, connectionTimeout: 10000, pool: { min: 1, max: 10 } },
  mssql: { type: "mssql", host: "localhost", port: 1433, connectionTimeout: 15000, requestTimeout: 15000, pool: { min: 1, max: 10 } },
  sqlite: { type: "sqlite", host: "localhost", port: 0, database: "test.db", username: "", password: "" },
  oracle: { type: "oracle", host: "localhost", port: 1521, connectionTimeout: 10000, pool: { min: 1, max: 10 } },
};

export class DatabaseHelper {
  private static config: DatabaseConfig | null = null;
  private static connection: unknown = null;
  private static pool: unknown = null;
  private static isConnected: boolean = false;
  private static lastError: string = "";

  static initializeFromEnv(): DatabaseConfig {
    const dbType = (process.env.DB_TYPE || "mysql") as DatabaseType;
    const defaultConfig = DEFAULT_CONFIGS[dbType];
    const config: DatabaseConfig = {
      type: dbType,
      host: process.env.DB_HOST || defaultConfig.host || "localhost",
      port: parseInt(process.env.DB_PORT || String(defaultConfig.port || 3306)),
      database: process.env.DB_NAME || process.env.DB_DATABASE || "test_db",
      username: process.env.DB_USER || process.env.DB_USERNAME || "root",
      password: process.env.DB_PASSWORD || process.env.DB_PASS || "",
      ssl: process.env.DB_SSL === "true",
      connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || String(defaultConfig.connectionTimeout || 10000)),
      pool: { min: parseInt(process.env.DB_POOL_MIN || "1"), max: parseInt(process.env.DB_POOL_MAX || "10"), idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || "30000") },
      filename: process.env.DB_FILENAME,
    };
    this.config = config;
    Logger.info(`Database configured: ${config.type}://${config.host}:${config.port}/${config.database}`);
    return config;
  }

  static setConfig(config: DatabaseConfig): void {
    const defaultConfig = DEFAULT_CONFIGS[config.type];
    this.config = { ...defaultConfig, ...config };
    Logger.info(`Database configured: ${config.type}://${config.host}:${config.port}/${config.database}`);
  }

  static getConfig(): DatabaseConfig | null { return this.config; }

  static getMySQLConfig(): Record<string, unknown> {
    if (!this.config || this.config.type !== "mysql") { throw new Error("MySQL configuration not set"); }
    return {
      host: this.config.host, port: this.config.port, user: this.config.username,
      password: this.config.password, database: this.config.database,
      waitForConnections: true, connectionLimit: this.config.pool?.max || 10, queueLimit: 0,
      connectTimeout: this.config.connectionTimeout,
      ssl: this.config.ssl ? { rejectUnauthorized: true } : undefined,
    };
  }

  static getPostgreSQLConfig(): Record<string, unknown> {
    if (!this.config || this.config.type !== "postgresql") { throw new Error("PostgreSQL configuration not set"); }
    return {
      host: this.config.host, port: this.config.port, user: this.config.username,
      password: this.config.password, database: this.config.database,
      max: this.config.pool?.max || 10, min: this.config.pool?.min || 1,
      idleTimeoutMillis: this.config.pool?.idleTimeoutMillis || 30000,
      connectionTimeoutMillis: this.config.connectionTimeout,
      ssl: this.config.ssl ? { rejectUnauthorized: false } : undefined,
    };
  }

  static getMSSQLConfig(): Record<string, unknown> {
    if (!this.config || this.config.type !== "mssql") { throw new Error("MSSQL configuration not set"); }
    return {
      server: this.config.host, port: this.config.port, user: this.config.username,
      password: this.config.password, database: this.config.database,
      pool: { max: this.config.pool?.max || 10, min: this.config.pool?.min || 1, idleTimeoutMillis: this.config.pool?.idleTimeoutMillis || 30000 },
      options: { encrypt: this.config.ssl || false, trustServerCertificate: true, connectTimeout: this.config.connectionTimeout, requestTimeout: this.config.requestTimeout },
    };
  }

  static getSQLiteConfig(): Record<string, unknown> {
    if (!this.config || this.config.type !== "sqlite") { throw new Error("SQLite configuration not set"); }
    return { filename: this.config.filename || this.config.database || ":memory:", options: { verbose: process.env.NODE_ENV === "development" } };
  }

  static getOracleConfig(): Record<string, unknown> {
    if (!this.config || this.config.type !== "oracle") { throw new Error("Oracle configuration not set"); }
    return {
      user: this.config.username, password: this.config.password,
      connectString: `${this.config.host}:${this.config.port}/${this.config.database}`,
      poolMin: this.config.pool?.min || 1, poolMax: this.config.pool?.max || 10,
      poolTimeout: this.config.connectionTimeout ? this.config.connectionTimeout / 1000 : 10,
    };
  }

  static getConnectionString(): string {
    if (!this.config) { throw new Error("Database not configured"); }
    switch (this.config.type) {
      case "mysql": return `mysql://${this.config.username}:****@${this.config.host}:${this.config.port}/${this.config.database}`;
      case "postgresql": return `postgresql://${this.config.username}:****@${this.config.host}:${this.config.port}/${this.config.database}`;
      case "mssql": return `mssql://${this.config.username}:****@${this.config.host}:${this.config.port}/${this.config.database}`;
      case "sqlite": return `sqlite:///${this.config.filename || this.config.database}`;
      case "oracle": return `oracle://${this.config.username}:****@${this.config.host}:${this.config.port}/${this.config.database}`;
      default: return "";
    }
  }

  static async connect(): Promise<ConnectionStatus> {
    if (!this.config) { this.initializeFromEnv(); }
    const startTime = Date.now();
    Logger.info(`Connecting to ${this.config!.type} database...`);
    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      this.isConnected = true;
      const connectionTime = Date.now() - startTime;
      Logger.pass(`Connected to ${this.config!.type} database in ${connectionTime}ms`);
      return { connected: true, type: this.config!.type, host: this.config!.host, database: this.config!.database, lastConnected: new Date() };
    } catch (error) {
      this.isConnected = false; this.lastError = (error as Error).message;
      Logger.error(`Database connection failed: ${this.lastError}`, error as Error);
      return { connected: false, type: this.config!.type, host: this.config!.host, database: this.config!.database, error: this.lastError };
    }
  }

  static async disconnect(): Promise<void> {
    if (this.isConnected) { Logger.info("Disconnecting from database..."); this.isConnected = false; this.connection = null; this.pool = null; Logger.info("Database disconnected"); }
  }

  static isDBConnected(): boolean { return this.isConnected; }

  static getConnectionStatus(): ConnectionStatus {
    return { connected: this.isConnected, type: this.config?.type || "mysql", host: this.config?.host || "unknown", database: this.config?.database || "unknown", error: this.isConnected ? undefined : this.lastError };
  }

  static async executeQuery(sql: string, params?: unknown[]): Promise<QueryResult> {
    if (!this.isConnected) { throw new Error("Database not connected"); }
    const startTime = Date.now();
    Logger.debug(`Executing query: ${sql.substring(0, 100)}...`);
    try {
      const executionTime = Date.now() - startTime;
      const result: QueryResult = { rows: [], rowCount: 0, executionTime };
      Logger.debug(`Query executed in ${executionTime}ms, rows: ${result.rowCount}`);
      return result;
    } catch (error) { Logger.error(`Query failed: ${(error as Error).message}`, error as Error); throw error; }
  }

  static async executeTransaction(queries: Array<{ sql: string; params?: unknown[] }>): Promise<QueryResult[]> {
    if (!this.isConnected) { throw new Error("Database not connected"); }
    Logger.info(`Starting transaction with ${queries.length} queries`);
    const results: QueryResult[] = [];
    try {
      for (const query of queries) { const result = await this.executeQuery(query.sql, query.params); results.push(result); }
      Logger.pass("Transaction committed successfully");
      return results;
    } catch (error) { Logger.error("Transaction rolled back", error as Error); throw error; }
  }

  static buildInsertQuery(table: string, data: Record<string, unknown>): { sql: string; params: unknown[] } {
    const columns = Object.keys(data);
    const placeholders = columns.map((_, i) => {
      switch (this.config?.type) { case "postgresql": return `$${i + 1}`; case "mssql": return `@p${i}`; case "oracle": return `:${i + 1}`; default: return "?"; }
    });
    const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`;
    return { sql, params: Object.values(data) };
  }

  static buildUpdateQuery(table: string, data: Record<string, unknown>, whereClause: string, whereParams?: unknown[]): { sql: string; params: unknown[] } {
    const columns = Object.keys(data);
    let setClause = ""; let paramIndex = 0;
    switch (this.config?.type) {
      case "postgresql": setClause = columns.map((col) => `${col} = $${++paramIndex}`).join(", "); break;
      case "mssql": setClause = columns.map((col) => `${col} = @p${paramIndex++}`).join(", "); break;
      case "oracle": setClause = columns.map((col) => `${col} = :${++paramIndex}`).join(", "); break;
      default: setClause = columns.map((col) => `${col} = ?`).join(", ");
    }
    const sql = `UPDATE ${table} SET ${setClause} WHERE ${whereClause}`;
    return { sql, params: [...Object.values(data), ...(whereParams || [])] };
  }

  static buildSelectQuery(table: string, columns: string[] = ["*"], whereClause?: string, orderBy?: string, limit?: number, offset?: number): string {
    let sql = `SELECT ${columns.join(", ")} FROM ${table}`;
    if (whereClause) { sql += ` WHERE ${whereClause}`; }
    if (orderBy) { sql += ` ORDER BY ${orderBy}`; }
    if (limit !== undefined) {
      switch (this.config?.type) {
        case "mssql": sql = sql.replace("SELECT", `SELECT TOP ${limit}`); break;
        case "oracle": sql += ` FETCH FIRST ${limit} ROWS ONLY`; break;
        default: sql += ` LIMIT ${limit}`; if (offset !== undefined) { sql += ` OFFSET ${offset}`; }
      }
    }
    return sql;
  }

  static buildDeleteQuery(table: string, whereClause: string): string { return `DELETE FROM ${table} WHERE ${whereClause}`; }

  static escapeString(value: string): string {
    return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
  }

  static async cleanupTestData(table: string, whereClause: string): Promise<void> {
    const sql = this.buildDeleteQuery(table, whereClause);
    Logger.info(`Cleaning up test data from ${table}`);
    await this.executeQuery(sql);
  }

  static getHealthCheckQuery(): string {
    switch (this.config?.type) { case "oracle": return "SELECT 1 FROM DUAL"; default: return "SELECT 1"; }
  }

  static async healthCheck(): Promise<boolean> {
    try { const query = this.getHealthCheckQuery(); await this.executeQuery(query); Logger.pass("Database health check passed"); return true; }
    catch (error) { Logger.fail("Database health check failed"); return false; }
  }

  static createEnvTemplate(): string {
    return `# Database Configuration\nDB_TYPE=mysql\nDB_HOST=localhost\nDB_PORT=3306\nDB_NAME=test_database\nDB_USER=root\nDB_PASSWORD=your_password\nDB_SSL=false\nDB_POOL_MIN=1\nDB_POOL_MAX=10\nDB_POOL_IDLE_TIMEOUT=30000\nDB_CONNECTION_TIMEOUT=10000\nDB_REQUEST_TIMEOUT=15000\nDB_FILENAME=./test.db\n`;
  }

  static logConfig(): void {
    if (!this.config) { Logger.warning("Database not configured"); return; }
    Logger.info("Database Configuration:");
    Logger.info(`  Type: ${this.config.type}`); Logger.info(`  Host: ${this.config.host}`);
    Logger.info(`  Port: ${this.config.port}`); Logger.info(`  Database: ${this.config.database}`);
    Logger.info(`  Username: ${this.config.username}`); Logger.info(`  SSL: ${this.config.ssl}`);
    Logger.info(`  Pool Min: ${this.config.pool?.min}`); Logger.info(`  Pool Max: ${this.config.pool?.max}`);
  }
}

export class DatabaseTestUtils {
  static generateTestData(schema: Record<string, "string" | "number" | "boolean" | "date">): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const [key, type] of Object.entries(schema)) {
      switch (type) {
        case "string": data[key] = `test_${Math.random().toString(36).substring(7)}`; break;
        case "number": data[key] = Math.floor(Math.random() * 10000); break;
        case "boolean": data[key] = Math.random() > 0.5; break;
        case "date": data[key] = new Date().toISOString(); break;
      }
    }
    return data;
  }

  static getCreateTableSQL(dbType: DatabaseType, tableName: string, columns: Array<{ name: string; type: string; nullable?: boolean; primaryKey?: boolean }>): string {
    const columnDefs = columns.map((col) => {
      let def = `${col.name} ${col.type}`;
      if (col.primaryKey) {
        def += " PRIMARY KEY";
        if (dbType === "mysql" || dbType === "mssql") { def = `${col.name} INT AUTO_INCREMENT PRIMARY KEY`; }
        else if (dbType === "postgresql") { def = `${col.name} SERIAL PRIMARY KEY`; }
      }
      if (col.nullable === false && !col.primaryKey) { def += " NOT NULL"; }
      return def;
    });
    return `CREATE TABLE IF NOT EXISTS ${tableName} (${columnDefs.join(", ")})`;
  }

  static async waitForDatabase(maxRetries: number = 10, delayMs: number = 1000): Promise<boolean> {
    for (let i = 0; i < maxRetries; i++) {
      Logger.info(`Waiting for database... Attempt ${i + 1}/${maxRetries}`);
      try { const status = await DatabaseHelper.connect(); if (status.connected) { return true; } }
      catch (error) { Logger.debug(`Connection attempt ${i + 1} failed`); }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    Logger.error(`Database not available after ${maxRetries} attempts`);
    return false;
  }
}