# Lexicon - Sound Progression Fix

**Date:** 2026-02-15  
**Issue:** Sound pitch jumping down during progression  
**Fix:** Base pitch on words found, not combo

---

## Problem

**User Report (Stefan):**
> "The sounds that indicate progress by increasing in pitch seem to jump around to lower pitches that give a strange signal to the user."

### Root Cause

The `found` sound was based on combo value:
```javascript
found: (combo) => { 
  const b = 440 + Math.min(combo, 8) * 40; 
  chord([b, b * 1.25, b * 1.5], 0.25, 0.1, "sine", 35) 
}
```

**Combo logic resets** when player is slow:
```javascript
const nc = (now - lfRef.current < 5000) ? combo + 1 : 1;
```

**Result:**
- Find 3 words quickly: combo 1→2→3, pitch 440→480→520 Hz ✓
- Wait 6 seconds (break combo)
- Find 4th word: combo resets to 1, pitch drops to 440 Hz ✗

**Confusing signal:** Pitch went DOWN even though player made PROGRESS

---

## Solution

Base sound pitch on **total words found** instead of combo:
- Words found counter never resets
- Pitch always increases with actual progression
- Clear audio feedback matches game progress

### Changes

**1. Sound Function (line 34)**
```javascript
// Before
found: (combo) => { const b = 440 + Math.min(combo, 8) * 40; ... }

// After
found: (progression) => { const b = 440 + Math.min(progression, 10) * 40; ... }
```

**2. Sound Call (line 706)**
```javascript
// Before
if (soundOn) SFX.found(nc);  // nc = combo value

// After
if (soundOn) SFX.found(found.size + 1);  // found.size = words already found
```

---

## Result

**Progression Example:**

| Word # | Combo | Old Pitch | New Pitch | Signal |
|--------|-------|-----------|-----------|--------|
| 1      | 1     | 440 Hz    | 440 Hz    | ✓ Same |
| 2 (fast) | 2   | 480 Hz    | 480 Hz    | ✓ Same |
| 3 (fast) | 3   | 520 Hz    | 520 Hz    | ✓ Same |
| 4 (slow) | 1   | 440 Hz ✗  | 560 Hz ✓  | **Fixed!** |
| 5      | 2     | 480 Hz    | 600 Hz    | ✓ Better |
| 10     | varies | varies   | 840 Hz    | ✓ Consistent |

**Key Improvement:**
- Old: Pitch could jump DOWN (440→520→440)
- New: Pitch ALWAYS goes UP (440→480→520→560→600...)

---

## Pitch Range

**Formula:** `440 + min(wordsFound, 10) * 40`

| Words Found | Base Frequency |
|-------------|----------------|
| 1           | 440 Hz (A4)    |
| 2           | 480 Hz         |
| 3           | 520 Hz         |
| 4           | 560 Hz         |
| 5           | 600 Hz         |
| 10+         | 840 Hz (max)   |

With chord multipliers (×1.25, ×1.5):
- First word: 440 Hz, 550 Hz, 660 Hz
- Tenth word: 840 Hz, 1050 Hz, 1260 Hz

**Range:** Pleasant upward progression without becoming shrill

---

## Audio Design Rationale

### Why Words Found?

1. **Never Resets:** Always increases, never decreases
2. **Matches Progress:** Reflects actual game advancement
3. **Clear Feedback:** Higher pitch = more words found
4. **Motivational:** Constant positive reinforcement

### Why Not Combo?

1. **Resets on Delay:** Drops to 1 after 5 seconds
2. **Confusing Signal:** Pitch down = sounds like failure
3. **Inconsistent:** Same word count, different pitch
4. **Not Primary Goal:** Combo is bonus, finding words is main objective

### Why Cap at 10?

1. **Reasonable Range:** 440-840 Hz is pleasant
2. **Most Games:** 5-11 words per round
3. **Prevents Shrillness:** Higher frequencies become harsh
4. **Clear Distinction:** 40 Hz steps are audible differences

---

## Bonus Words

**Note:** Bonus words use `SFX.bonus()` (different sound)
- Not affected by this change
- Always plays the same chord: 660, 830, 990 Hz
- Distinct from target word sound

---

## Testing

**Manual Test Sequence:**
1. Start Easy game
2. Find first word - should hear lowest pitch
3. Find second word quickly - pitch increases
4. Wait 10 seconds (break combo)
5. Find third word - **pitch should still increase** (not drop)
6. Continue finding words - pitch should steadily rise

**Success Criteria:**
- ✅ Pitch never decreases during a round
- ✅ Pitch consistently correlates with words found
- ✅ Audio feedback feels rewarding and progressive

---

## Build Status

**Commit:** 6f66af0  
**Build:** ✅ Passes  
**Deploy:** In progress  
**Version:** 1.0.9

---

## Future Enhancements

Possible improvements:
1. **Different Instruments:** Vary timbre with progression
2. **Harmonic Changes:** Change chord voicing at milestones
3. **Rhythm Variation:** Faster or more complex patterns
4. **Volume Dynamics:** Slightly louder as progression increases

---

## Related Systems

- **Combo:** Still tracked for scoring and visual effects
- **XP System:** Separate progression (levels up independently)
- **Achievements:** Combo-based achievements still work
- **Visual Feedback:** Combo glow still uses combo value

**Only audio changed:** Sound now reflects words found, not combo
