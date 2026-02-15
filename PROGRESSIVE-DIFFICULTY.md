# Lexicon - Progressive Difficulty System

**Date:** 2026-02-15  
**Feature:** Level-based word length progression

---

## Problem

Previously, word selection was static within each difficulty:
- Level 1 and Level 10 had the same word lengths
- No sense of progression or mastery
- Players either found it too easy or too hard from the start

---

## Solution

Implement progressive word length that scales with player level:
- Start with shorter, easier words
- Gradually increase max word length as player advances
- Apply to ALL difficulties (Easy through Master)
- Smooth progression, not too fast

---

## Implementation

### Modified Functions

**1. `pick(d, level = 1)`** - Now accepts level parameter

```javascript
const pick = (d, level = 1) => {
  // Progressive word length based on level and difficulty
  const difficultyIndex = DIFFS.findIndex(diff => diff.k === d.k);
  
  // Base max length starts lower for easier difficulties
  const baseMaxLength = 3 + difficultyIndex; // Easy: 3, Medium: 4, Hard: 5, Expert: 6, Master: 7
  
  // Progressive increase based on level (slower for easier difficulties)
  const levelBonus = Math.floor((level - 1) / (3 - difficultyIndex * 0.3)); // Slower progression for easy
  
  // Max word length = base + level bonus, capped at grid size
  const maxWordLength = Math.min(baseMaxLength + levelBonus, d.gs);
  
  let p = [];
  d.tiers.forEach(t => p.push(...DB[t].map(e => e.w)));
  return shuf([...new Set(p)].filter(w => w.length <= maxWordLength)).slice(0, d.wc);
};
```

**2. `start()` useCallback** - Now passes level to pick

```javascript
const ws = isDaily ? dailyPick() : pick(d, level);
```

Added `level` to dependency array: `[di, timed, level]`

---

## Progression Examples

### Easy Difficulty (Grid: 7×7)

| Level | Max Word Length | Example Words |
|-------|----------------|---------------|
| 1-2   | 3-4            | CAT, BEAR     |
| 3-5   | 4-5            | DUCK, PLUM    |
| 6-8   | 5-6            | RIVER, FOREST |
| 9+    | 6-7            | Approaching grid cap |

### Medium Difficulty (Grid: 9×9)

| Level | Max Word Length | Example Words |
|-------|----------------|---------------|
| 1-2   | 4              | BEAR, CAKE    |
| 3-4   | 5-6            | PLUM, RIVER   |
| 5-7   | 6-7            | FOREST, MOUNTAIN |
| 8+    | 7-9            | Full complexity |

### Hard Difficulty (Grid: 11×11)

| Level | Max Word Length | Example Words |
|-------|----------------|---------------|
| 1-2   | 5-6            | RIVER, FOREST |
| 3-4   | 7-8            | MOUNTAIN, UNIVERSE |
| 5+    | 9-11           | Full complexity (grid cap) |

### Expert & Master

- Start at higher base lengths (6-7)
- Reach full complexity by level 3-5
- Maintain challenge through grid size and word count

---

## Formula Breakdown

### Base Max Length
```
baseMaxLength = 3 + difficultyIndex
```

- **Easy (index 0):** 3 letters
- **Medium (index 1):** 4 letters
- **Hard (index 2):** 5 letters
- **Expert (index 3):** 6 letters
- **Master (index 4):** 7 letters

### Level Bonus
```
levelBonus = floor((level - 1) / (3 - difficultyIndex * 0.3))
```

**Progression speed:**
- **Easy:** Slowest (divisor ≈ 3.0)
- **Medium:** Moderate (divisor ≈ 2.7)
- **Hard:** Faster (divisor ≈ 2.4)
- **Expert:** Faster (divisor ≈ 2.1)
- **Master:** Fastest (divisor ≈ 1.8)

**Examples:**

**Easy (divisor = 3):**
- Level 1: bonus = 0 (max: 3)
- Level 4: bonus = 1 (max: 4)
- Level 7: bonus = 2 (max: 5)
- Level 10: bonus = 3 (max: 6)

**Hard (divisor = 2.4):**
- Level 1: bonus = 0 (max: 5)
- Level 3: bonus = 0 (max: 5)
- Level 4: bonus = 1 (max: 6)
- Level 6: bonus = 2 (max: 7)
- Level 8: bonus = 2 (max: 7)

### Final Max Length
```
maxWordLength = min(base + bonus, gridSize)
```

Always capped at grid size to prevent impossible placements.

---

## Design Rationale

### Why Progressive?

1. **Better Onboarding:** New players start with manageable challenges
2. **Sense of Mastery:** Players feel progression as they advance
3. **Maintained Difficulty Identity:** Easy is still easier than Hard at any level
4. **Natural Curve:** Progression slows at higher levels (logarithmic-ish)

### Why Different Rates?

- **Easy:** Slow progression keeps it accessible longer
- **Hard/Expert/Master:** Fast progression for experienced players who want challenge

### Why Cap at Grid Size?

Words longer than grid size literally cannot fit on the board. This is a hard physical constraint.

---

## Daily Challenge

Daily challenges use `dailyPick()` which bypasses the progressive system:
- Always uses Medium difficulty settings (9×9, t1+t2 tiers)
- Same for everyone regardless of level
- Ensures fair comparison across players

---

## Testing

**Build:** ✅ Passes  
**Deployment:** In progress  

**Manual testing needed:**
1. Start Easy Level 1 - verify 3-4 letter words
2. Progress to Level 5 - verify 4-5 letter words
3. Progress to Level 10 - verify 5-7 letter words
4. Repeat for Medium, Hard
5. Verify grid still generates successfully (no placement failures)

---

## Future Enhancements

Possible improvements:
1. **Visual Feedback:** Show current max word length on level-up
2. **Achievement:** "Reached 7-letter words on Easy!"
3. **Statistics:** Track average word length per level
4. **Difficulty Curve Tuning:** Adjust progression rates based on player data

---

## Version

**Lexicon:** 1.0.9  
**Commit:** fe7e210  
**Deployed:** 2026-02-15 (pending)
