import React, { useEffect, useRef, useState } from 'react';
import { BoardCell, BoardState, CellCoord } from '../core/types';

interface AccessibleBoardGridProps {
  board: BoardState;
  selectedCell: CellCoord | null;
  disabled: boolean;
  liveAnnouncement: string;
  onCursorChange: (coord: CellCoord | null) => void;
  onActivateCell: (coord: CellCoord) => void;
  onEscape: () => void;
}

const PIECE_FR: Record<string, string> = {
  leaf: 'Feuille verte',
  berry: 'Baie rouge',
  drop: 'Goutte bleue',
  flower: 'Fleur violette',
  seed: 'Graine dorée',
};

const BONUS_FR: Record<string, string> = {
  eclat: 'Bonus Éclat (zone 3 par 3)',
  bourrasque: 'Bonus Bourrasque (zone 5 par 5)',
  tourbillon: 'Bonus Tourbillon (zone 7 par 7)',
  tempete: 'Bonus Tempête (zone 9 par 9)',
  sphere: 'Sphère Floraison multicolore',
};

function describeCell(cell: BoardCell, isSelected: boolean): string {
  const parts = [`Ligne ${cell.row + 1}, colonne ${cell.col + 1}`];
  if (!cell.active) {
    parts.push('Case inactive');
  } else if (cell.crateLayers === 2) {
    parts.push('Cagette renforcée, 2 couches');
  } else if (cell.crateLayers === 1) {
    parts.push('Cagette en bois, 1 couche');
  } else if (cell.piece) {
    if (cell.piece.kind === 'normal') {
      parts.push(PIECE_FR[cell.piece.color] ?? cell.piece.color);
    } else if (cell.piece.kind === 'capsule') {
      parts.push('Capsule de graines à descendre');
    } else {
      parts.push(BONUS_FR[cell.piece.bonus] ?? cell.piece.bonus);
    }
    if (cell.rope) parts.push('attachée par une corde');
  } else {
    parts.push('Case vide');
  }

  if (cell.isExit) parts.push('case de sortie');
  if (isSelected) parts.push('sélectionnée');
  return parts.join(', ');
}

function findFirstActiveCell(board: BoardState): CellCoord {
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      if (board.cells[r][c].active) return { row: r, col: c };
    }
  }
  return { row: 0, col: 0 };
}

/**
 * Semantic keyboard-navigable representation of the Phaser match-3 grid.
 * Uses a single Tab stop (roving tabIndex): Arrow keys move cursor ONLY,
 * Enter/Space selects or swaps, Escape cancels tool/selection or opens Pause.
 */
export function AccessibleBoardGrid({
  board,
  selectedCell,
  disabled,
  liveAnnouncement,
  onCursorChange,
  onActivateCell,
  onEscape,
}: AccessibleBoardGridProps) {
  const [cursor, setCursor] = useState<CellCoord>(() => findFirstActiveCell(board));
  const [gridFocused, setGridFocused] = useState(false);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    // Ensure cursor remains on an active cell if board dimensions/mask change
    if (
      cursor.row >= board.rows ||
      cursor.col >= board.cols ||
      !board.cells[cursor.row]?.[cursor.col]?.active
    ) {
      setCursor(findFirstActiveCell(board));
    }
  }, [board, cursor.row, cursor.col]);

  useEffect(() => {
    if (disabled && gridFocused) {
      setGridFocused(false);
      onCursorChange(null);
    }
  }, [disabled, gridFocused, onCursorChange]);

  const moveCursor = (dr: number, dc: number) => {
    let r = cursor.row;
    let c = cursor.col;
    for (let step = 0; step < Math.max(board.rows, board.cols); step++) {
      r += dr;
      c += dc;
      if (r < 0 || r >= board.rows || c < 0 || c >= board.cols) return;
      if (board.cells[r][c].active) {
        const next = { row: r, col: c };
        setCursor(next);
        onCursorChange(next);
        const btn = cellRefs.current.get(`${r},${c}`);
        btn?.focus();
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, coord: CellCoord) => {
    if (disabled) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveCursor(-1, 0);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveCursor(1, 0);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveCursor(0, -1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveCursor(0, 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivateCell(coord);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onEscape();
    }
  };

  return (
    <>
      <div
        role="grid"
        aria-label={`Grille du niveau ${board.levelId}, ${board.rows} lignes sur ${board.cols} colonnes. Utilise les flèches pour te déplacer et Entrée pour sélectionner ou échanger.`}
        data-testid="accessible-board-grid"
        className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:left-2 focus-within:top-2 focus-within:z-50 focus-within:bg-[#FFF7E4] focus-within:border-2 focus-within:border-[#1E3A5F] focus-within:rounded-xl focus-within:px-2.5 focus-within:py-1 focus-within:text-xs focus-within:font-bold focus-within:text-[#1E3A5F] focus-within:shadow-md pointer-events-auto"
        onFocus={() => {
          if (disabled) return;
          setGridFocused(true);
          onCursorChange(cursor);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setGridFocused(false);
            onCursorChange(null);
          }
        }}
      >
        <span className="block pointer-events-none">
          Clavier actif · L{cursor.row + 1} C{cursor.col + 1} (Flèches : curseur · Entrée : agir · Échap : annuler)
        </span>
        {board.cells.map((row, r) => (
          <div key={r} role="row" className="sr-only">
            {row.map((cell, c) => {
              if (!cell.active) return null;
              const isCurrent = cursor.row === r && cursor.col === c;
              const isSelected = Boolean(selectedCell && selectedCell.row === r && selectedCell.col === c);
              return (
                <button
                  key={`${r},${c}`}
                  ref={(el) => {
                    if (el) cellRefs.current.set(`${r},${c}`, el);
                    else cellRefs.current.delete(`${r},${c}`);
                  }}
                  type="button"
                  role="gridcell"
                  tabIndex={!disabled && isCurrent ? 0 : -1}
                  data-row={r}
                  data-col={c}
                  aria-selected={isSelected}
                  aria-label={describeCell(cell, isSelected)}
                  onKeyDown={(e) => handleKeyDown(e, { row: r, col: c })}
                  onClick={() => {
                    if (!disabled) onActivateCell({ row: r, col: c });
                  }}
                >
                  {describeCell(cell, isSelected)}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Concise summarized live region for move outcomes */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="board-live-region">
        {liveAnnouncement}
      </div>
    </>
  );
}
