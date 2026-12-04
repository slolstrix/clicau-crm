import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const crmWorkspaces=sqliteTable('crm_workspaces',{
 userId:text('user_id').primaryKey(),
 dataJson:text('data_json').notNull(),
 revision:integer('revision').notNull().default(1),
 updatedAt:text('updated_at').notNull()
});
