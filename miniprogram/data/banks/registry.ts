/* 内置题库注册表。由 tools/bank.mjs install 自动生成，请勿手改。 */
import type { Bank } from '../../core/schema';
import hcia01 from './hcia-01';
import hcia02 from './hcia-02';
import hcia03 from './hcia-03';
import hcia04 from './hcia-04';

export const BUILTIN_BANKS: Bank[] = [hcia01, hcia02, hcia03, hcia04];
