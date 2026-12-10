/**
 * PRODUCTION-READY -- LOCKED FOR PRODUCTION
 *
 * The Tables page feature is COMPLETE and APPROVED for production use.
 *
 * CRITICAL RULES:
 * - DO NOT modify without explicit owner approval
 * - Changes could break drag-and-drop guest assignment
 * - Changes could break table capacity validation
 * - Changes could break real-time synchronisation
 *
 * Last locked: 2026-02-19
 */
import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableGuestItem } from './SortableGuestItem';
import { TopDropZone } from './TopDropZone';
import { useDragState } from './SortableTablesGrid';
import { Guest } from '@/hooks/useGuests';

interface TableGuestListProps {
  tableId: string;
  guests: Guest[];
  isOver?: boolean;
  selectedGuestIds?: Set<string>;
  onSelectGuest?: (guestId: string) => void;
  showCheckboxes?: boolean;
}

export const TableGuestList: React.FC<TableGuestListProps> = ({
  tableId,
  guests,
  isOver = false,
  selectedGuestIds = new Set(),
  onSelectGuest,
  showCheckboxes = false
}) => {
  const { setNodeRef, isOver: isDroppableOver } = useDroppable({
    id: `table-${tableId}`,
    data: {
      type: 'table',
      tableId,
    }
  });

  // Get drag state from context
  const { activeGuestId, overGuestId, overGuestPosition, preserveTableLayout } = useDragState();

  const showDropIndicator = isOver || isDroppableOver;
  const topDropId = `top-drop-${tableId}`;
  const guestIds = guests.map(g => g.id);
  // Include the top drop zone as the first sortable item
  const sortableIds = guests.length > 0 && activeGuestId ? [topDropId, ...guestIds] : guestIds;

  return (
    <div 
      ref={setNodeRef} 
      className="relative min-h-[40px]"
      role="list"
      aria-label={`Guests at this table`}
    >
      <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
        <>
          {/* Top drop zone - only rendered when guests exist and drag is active */}
          {guests.length > 0 && activeGuestId && (
            <TopDropZone tableId={tableId} compact={preserveTableLayout} />
          )}
          <div className="space-y-1">
          {guests.length > 0 ? (
            guests.map((guest) => (
              <SortableGuestItem 
                key={guest.id} 
                guest={guest} 
                isBeingDraggedOver={overGuestId === guest.id && activeGuestId !== guest.id}
                indicatorPosition={overGuestId === guest.id && activeGuestId !== guest.id ? overGuestPosition : null}
                isSelected={selectedGuestIds.has(guest.id)}
                onSelect={onSelectGuest}
                showCheckbox={showCheckboxes}
              />
            ))
          ) : (
            <div 
              className={`text-muted-foreground italic text-xs p-3 border-2 border-dashed rounded-md text-center transition-colors duration-150 animate-in fade-in-50 scale-in-95 ${
                showDropIndicator 
                  ? 'border-[#967A59] bg-[#967A59]/10 text-[#967A59] shadow-[0_0_8px_rgba(124,58,237,0.4)]' 
                  : 'border-muted'
              }`}
            >
              {showDropIndicator ? 'Drop guest here' : 'No guests assigned'}
            </div>
          )}
          </div>
        </>
      </SortableContext>
      
      {/* Drop indicator at the bottom when guests exist and hovering over table (not a specific guest) - solid dark purple with glow */}
      {guests.length > 0 && showDropIndicator && !overGuestId && (
        <div className={`h-2.5 bg-[#967A59] rounded-full shadow-[0_0_10px_rgba(124,58,237,0.7)] border-2 border-[#7A6347] ${preserveTableLayout ? 'absolute -bottom-1 inset-x-0' : 'mt-2'}`} />
      )}
    </div>
  );
};
