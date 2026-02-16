/**
 * Accessibility utilities for Lexicon game
 * Provides screen reader announcements, focus management, and keyboard navigation
 */

/**
 * Announces a message to screen readers using ARIA live regions
 */
export function announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
  if (typeof document === 'undefined') return;
  
  // Find or create the live region
  let liveRegion = document.getElementById('lexicon-announcer');
  
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.id = 'lexicon-announcer';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', priority);
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    liveRegion.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;
    document.body.appendChild(liveRegion);
  }
  
  // Update priority if needed
  liveRegion.setAttribute('aria-live', priority);
  
  // Clear and set the message (triggers announcement)
  liveRegion.textContent = '';
  // Use setTimeout to ensure the DOM update is processed
  setTimeout(() => {
    liveRegion!.textContent = message;
  }, 100);
}

/**
 * Game event announcements for screen readers
 */
export const GameAnnouncements = {
  wordFound: (word: string, points: number, combo: number) => {
    const comboText = combo > 1 ? ` ${combo}x combo!` : '';
    announce(`Found ${word}! ${points} points.${comboText}`, 'assertive');
  },
  
  bonusWord: (word: string, points: number) => {
    announce(`Bonus word ${word}! ${points} extra points!`, 'assertive');
  },
  
  invalidWord: () => {
    announce('Not a valid word', 'polite');
  },
  
  gameComplete: (score: number, wordsFound: number) => {
    announce(`Congratulations! Game complete! Final score: ${score} points. ${wordsFound} words found.`, 'assertive');
  },
  
  hintUsed: (hint: string) => {
    announce(`Hint: ${hint}`, 'assertive');
  },
  
  levelUp: (level: number) => {
    announce(`Level up! Now level ${level}`, 'assertive');
  },
  
  timerWarning: (seconds: number) => {
    if (seconds <= 10) {
      announce(`${seconds} seconds remaining!`, 'assertive');
    }
  },
  
  selectionUpdate: (letters: string) => {
    if (letters.length > 0) {
      announce(`Selected: ${letters.split('').join(' ')}`, 'polite');
    }
  },
  
  cellFocused: (letter: string, row: number, col: number) => {
    announce(`${letter}, row ${row + 1}, column ${col + 1}`, 'polite');
  }
};

/**
 * Keyboard navigation constants
 */
export const KeyboardNav = {
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  ENTER: 'Enter',
  SPACE: ' ',
  ESCAPE: 'Escape',
  TAB: 'Tab',
  HOME: 'Home',
  END: 'End',
};

/**
 * Get next cell position based on arrow key
 */
export function getNextCell(
  currentRow: number,
  currentCol: number,
  key: string,
  gridSize: number
): { row: number; col: number } | null {
  let newRow = currentRow;
  let newCol = currentCol;
  
  switch (key) {
    case KeyboardNav.ARROW_UP:
      newRow = Math.max(0, currentRow - 1);
      break;
    case KeyboardNav.ARROW_DOWN:
      newRow = Math.min(gridSize - 1, currentRow + 1);
      break;
    case KeyboardNav.ARROW_LEFT:
      newCol = Math.max(0, currentCol - 1);
      break;
    case KeyboardNav.ARROW_RIGHT:
      newCol = Math.min(gridSize - 1, currentCol + 1);
      break;
    case KeyboardNav.HOME:
      newCol = 0;
      break;
    case KeyboardNav.END:
      newCol = gridSize - 1;
      break;
    default:
      return null;
  }
  
  if (newRow !== currentRow || newCol !== currentCol) {
    return { row: newRow, col: newCol };
  }
  
  return null;
}

/**
 * Focus management utilities
 */
export function focusCell(row: number, col: number): void {
  const cell = document.querySelector(`[data-r="${row}"][data-c="${col}"]`) as HTMLElement;
  if (cell) {
    cell.focus();
  }
}

/**
 * Skip link component styles (inline for SSR compatibility)
 */
export const skipLinkStyles = {
  link: {
    position: 'absolute' as const,
    top: '-40px',
    left: 0,
    background: '#000',
    color: '#fff',
    padding: '8px 16px',
    zIndex: 1000,
    transition: 'top 0.3s',
    textDecoration: 'none',
    borderRadius: '0 0 4px 0',
  },
  linkFocus: {
    top: 0,
  }
};

/**
 * Focus trap for modals
 */
export function trapFocus(element: HTMLElement): () => void {
  const focusableElements = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  
  const firstFocusable = focusableElements[0] as HTMLElement;
  const lastFocusable = focusableElements[focusableElements.length - 1] as HTMLElement;
  
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    
    if (e.shiftKey) {
      if (document.activeElement === firstFocusable) {
        e.preventDefault();
        lastFocusable.focus();
      }
    } else {
      if (document.activeElement === lastFocusable) {
        e.preventDefault();
        firstFocusable.focus();
      }
    }
  };
  
  element.addEventListener('keydown', handleKeyDown);
  firstFocusable?.focus();
  
  return () => element.removeEventListener('keydown', handleKeyDown);
}
