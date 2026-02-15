#!/usr/bin/env node
/**
 * Phase 3 Color Refactor Script
 * Converts legacy color references to CSS variables when USE_CSS_COLORS=true
 * 
 * This script creates a mapping of all color transformations needed.
 */

const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'components', 'Game.jsx');
const content = fs.readFileSync(filePath, 'utf8');

// Define transformation rules
const transformations = [
  // Only transform sections where C. or T. are used (not the theme definition blocks)
  // These are the main UI rendering sections
  
  // Surfaces
  { pattern: /C\.bg2 \+ "dd"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2 \+ "cc"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2 \+ "ee"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2 \+ "f0"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2 \+ "99"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2 \+ "aa"/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg2\b(?!:)/g, replacement: 'cssVar(\'surface-primary\')', context: 'UI elements' },
  { pattern: /C\.bg\b(?!:)/g, replacement: 'cssVar(\'surface-app\')', context: 'App background' },
  
  // Borders
  { pattern: /C\.bd\b/g, replacement: 'cssVar(\'border-default\')', context: 'Borders' },
  
  // Text colors
  { pattern: /C\.textSoft\b/g, replacement: 'cssVar(\'text-secondary\')', context: 'Text' },
  { pattern: /C\.textMuted\b/g, replacement: 'cssVar(\'text-tertiary\')', context: 'Text' },
  { pattern: /C\.textDim\b/g, replacement: 'cssVar(\'text-decorative\')', context: 'Text' },
  
  // Accent colors (with alpha)
  { pattern: /C\.a1 \+ "40"/g, replacement: '`rgba(from ${cssVar(\'color-primary\')} r g b / 0.25)`', context: 'Primary with alpha' },
  { pattern: /C\.a1 \+ "22"/g, replacement: '`rgba(from ${cssVar(\'color-primary\')} r g b / 0.13)`', context: 'Primary with alpha' },
  { pattern: /C\.a1 \+ "25"/g, replacement: '`rgba(from ${cssVar(\'color-primary\')} r g b / 0.15)`', context: 'Primary with alpha' },
  { pattern: /C\.a1 \+ "1c"/g, replacement: '`rgba(from ${cssVar(\'color-primary\')} r g b / 0.11)`', context: 'Primary with alpha' },
  { pattern: /C\.a1\b(?!:)/g, replacement: 'cssVar(\'color-primary\')', context: 'Primary accent' },
  
  { pattern: /C\.a2\b/g, replacement: 'cssVar(\'color-secondary\')', context: 'Secondary accent' },
  { pattern: /C\.a3\b/g, replacement: 'cssVar(\'color-tertiary\')', context: 'Tertiary accent' },
  
  { pattern: /C\.a4 \+ "40"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.25)`', context: 'Warning with alpha' },
  { pattern: /C\.a4 \+ "30"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.19)`', context: 'Warning with alpha' },
  { pattern: /C\.a4 \+ "20"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.13)`', context: 'Warning with alpha' },
  { pattern: /C\.a4 \+ "10"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.06)`', context: 'Warning with alpha' },
  { pattern: /C\.a4 \+ "08"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.03)`', context: 'Warning with alpha' },
  { pattern: /C\.a4 \+ "25"/g, replacement: '`rgba(from ${cssVar(\'color-warning\')} r g b / 0.15)`', context: 'Warning with alpha' },
  { pattern: /C\.a4\b/g, replacement: 'cssVar(\'color-warning\')', context: 'Warning accent' },
  
  { pattern: /C\.a5 \+ "60"/g, replacement: '`rgba(from ${cssVar(\'color-success\')} r g b / 0.38)`', context: 'Success with alpha' },
  { pattern: /C\.a5 \+ "18"/g, replacement: '`rgba(from ${cssVar(\'color-success\')} r g b / 0.09)`', context: 'Success with alpha' },
  { pattern: /C\.a5\b/g, replacement: 'cssVar(\'color-success\')', context: 'Success accent' },
  
  // Gradients
  { pattern: /"linear-gradient\(135deg," \+ wa\(C\.a1\) \+ "," \+ wa\(C\.a2\) \+ "\)"/g, 
    replacement: 'cssVar(\'gradient-primary\')', context: 'Primary gradient' },
  { pattern: /"linear-gradient\(135deg," \+ wa\(C\.a4\) \+ "18," \+ wa\(C\.a3\) \+ "12"\)"/g, 
    replacement: '`linear-gradient(135deg, rgba(from ${cssVar(\'color-warning\')} r g b / 0.09), rgba(from ${cssVar(\'color-tertiary\')} r g b / 0.07))`', context: 'Accent gradient' },
  { pattern: /"linear-gradient\(90deg," \+ wa\(C\.a1\) \+ "," \+ wa\(C\.a2\) \+ "\)"/g, 
    replacement: 'cssVar(\'gradient-primary\')', context: 'Progress gradient' },
  { pattern: /"linear-gradient\(90deg," \+ wa\(C\.a4\) \+ "," \+ wa\(C\.a3\) \+ "\)"/g, 
    replacement: '`linear-gradient(90deg, ${cssVar(\'color-warning\')}, ${cssVar(\'color-tertiary\')})`', context: 'XP gradient' },
];

console.log('Phase 3 Color Refactor Analysis');
console.log('================================\n');

let transformCount = 0;
transformations.forEach(({ pattern, replacement, context }) => {
  const matches = content.match(pattern);
  if (matches) {
    console.log(`✓ Found ${matches.length} instance(s) of: ${context}`);
    console.log(`  Pattern: ${pattern}`);
    console.log(`  Replacement: ${replacement}`);
    console.log(`  Matches: ${matches.slice(0, 3).join(', ')}${matches.length > 3 ? '...' : ''}\n`);
    transformCount += matches.length;
  }
});

console.log(`\nTotal transformations needed: ${transformCount}`);
console.log('\nTo apply transformations, this script needs enhancement.');
console.log('Recommend manual review of each transformation for accuracy.\n');
