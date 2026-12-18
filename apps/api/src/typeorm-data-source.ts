import * as Dotenv from 'dotenv';
Dotenv.config({ path: '.env' });
import { DataSource } from 'typeorm';
import config from './config/database';

const ds = new DataSource(config as any);
export default ds;
