import { int, mysqlTable, varchar, date, datetime, tinyint, unique } from 'drizzle-orm/mysql-core';
import { baseTable, filePathType, idType } from './base.js';

export const FileTable = mysqlTable('file', {
    ...baseTable,
    type: tinyint().notNull(),
    path: filePathType(),
});
