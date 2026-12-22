import { Account, Client, Storage, TablesDB } from 'appwrite';

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? '')
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? '');

export const tablesDB = new TablesDB(client);
export const account = new Account(client);
export const storage = new Storage(client);

export const DATABASE_ID = 'portfolio';
export const PROJECTS_TABLE_ID = 'projects';
export const ACTIVE_PROJECTS_TABLE_ID = 'active_projects';
export const SITE_SETTINGS_TABLE_ID = 'site_settings';
export const MUTUAL_LINKS_TABLE_ID = 'mutual_links';
export const CONTACT_MESSAGES_TABLE_ID = 'contact_messages';
export const COUNTERS_TABLE_ID = 'counters';
export const ASSETS_BUCKET_ID = 'portfolio-assets';
