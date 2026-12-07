import { describe, expect, it } from 'vitest';
import { tableDisplayName } from './tableDisplayName';

describe('tableDisplayName', () => {
  it('prefixes a numeric storage name with Table', () => {
    expect(tableDisplayName({ name: '4', table_no: 4 })).toBe('Table 4');
  });

  it('preserves a custom table name', () => {
    expect(tableDisplayName({ name: 'Head Table', table_no: 1 })).toBe('Head Table');
  });

  it('falls back safely when a name is absent', () => {
    expect(tableDisplayName({ name: null, table_no: 7 })).toBe('Table 7');
    expect(tableDisplayName(null)).toBe('—');
  });
});

import { tableLabelValue } from './tableDisplayName';
describe('two-line TABLE display value', () => {
  it.each([['Table 1','1'],['TABLE table 2','2'],['table Bridal','Bridal'],['Head','Head'],['Stable friends','Stable friends'],['Tabletop friends','Tabletop friends'],['The Table','The Table'],['Head Table','Head Table'],['Table-talk','Table-talk']])('normalises only redundant standalone prefixes: %s', (name, expected) => {
    const table = { name, table_no: 9 };
    expect(tableLabelValue(table)).toBe(expected);
    expect(table.name).toBe(name);
  });
  it('falls back to the assigned number without inventing a second TABLE', () => {
    expect(tableLabelValue({ name:' TABLE ', table_no:4 })).toBe('4');
    expect(tableLabelValue({ name:null, table_no:0 })).toBe('0');
    expect(tableLabelValue(null)).toBe('—');
  });
});
