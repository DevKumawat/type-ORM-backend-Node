/* eslint-disable @typescript-eslint/naming-convention */
import { contains, enumToArray } from './enum';

// We recommend installing an extension to run jest tests.

describe('enumToArray', () => {
  it('should convert an enum object to an array of objects', () => {
    const mockEnum = {
      Colors: {
        Red: 1,
        Blue: 2,
        Green: 3,
        1: 'Red',
        2: 'Blue',
        3: 'Green',
      },
    };

    const result = enumToArray(mockEnum);

    expect(result).toEqual({
      Colors: [
        { id: 1, name: 'Red' },
        { id: 2, name: 'Blue' },
        { id: 3, name: 'Green' },
      ],
    });
  });

  it('should return an empty object for an empty input', () => {
    const result = enumToArray({});
    expect(result).toEqual({});
  });

  it('should handle enums with no numeric keys', () => {
    const mockEnum = {
      Status: {
        Active: 'A',
        Inactive: 'I',
      },
    };

    const result = enumToArray(mockEnum);

    expect(result).toEqual({
      Status: [
        { id: 'A', name: 'Active' },
        { id: 'I', name: 'Inactive' },
      ],
    });
  });
});

describe('contains', () => {
  it('should return matching enum values based on a query string', () => {
    const mockEnum = {
      0: 'Red',
      1: 'Blue',
      2: 'Green',
      Red: 0,
      Blue: 1,
      Green: 2,
    };

    const result = contains(mockEnum, 're');

    expect(result).toEqual(['Red', 'Green']);
  });

  it('should return an empty array if no matches are found', () => {
    const mockEnum = {
      0: 'Red',
      1: 'Blue',
      2: 'Green',
      Red: 0,
      Blue: 1,
      Green: 2,
    };

    const result = contains(mockEnum, 'yellow');

    expect(result).toEqual([]);
  });

  it('should handle case-insensitive queries', () => {
    const mockEnum = {
      0: 'Red',
      1: 'Blue',
      2: 'Green',
      Red: 0,
      Blue: 1,
      Green: 2,
    };

    const result = contains(mockEnum, 'BL');

    expect(result).toEqual(['Blue']);
  });

  it('should return an empty array for an empty query string', () => {
    const mockEnum = {
      0: 'Red',
      1: 'Blue',
      2: 'Green',
      Red: 0,
      Blue: 1,
      Green: 2,
    };

    const result = contains(mockEnum, '');

    expect(result).toEqual(['Red', 'Blue', 'Green']);
  });
});
