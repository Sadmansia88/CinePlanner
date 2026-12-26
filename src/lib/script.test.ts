import { describe, expect, it } from 'vitest';
import { splitScenes } from './script';

describe('splitScenes', () => {
  it('splits English and Bangla headings', () => {
    const s = splitScenes('Title page\nINT. ROOM - NIGHT\nHe waits.\n2. EXT. ROAD - DAY\nShe runs.\nদৃশ্য ৩: নদীর ঘাট\nনৌকা আসে।');
    expect(s.map((x) => x.heading)).toEqual(['INT. ROOM - NIGHT', '2. EXT. ROAD - DAY', 'দৃশ্য ৩: নদীর ঘাট']);
    expect(s[2].script).toBe('নৌকা আসে।');
  });
  it('returns nothing without headings', () => expect(splitScenes('Just an interesting story.')).toEqual([]));
});
