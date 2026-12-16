import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { publicGuestLoadingRows } from '@/i18n/publicGuestLoadingCopy';
import { Badge } from '@/components/ui/badge';
import { MapPin, Utensils } from 'lucide-react';
import {useGuestExperienceClient} from '@/contexts/GuestExperiencePreviewContext';
import { normalizeRsvp } from '@/lib/rsvp';
import { getHeadParticipantName, parseHeadSeatingOrder, type HeadSeatEntry, type TablePurpose } from '@/lib/headTable';

interface TableGuest {
  id: string;
  first_name: string;
  last_name: string;
  seat_no: number | null;
  dietary: string;
  rsvp: string;
}

interface TableData {
  id: string;
  table_no: number | null;
  name: string;
  limit_seats: number;
  notes: string | null;
  guests: TableGuest[];
  table_purpose: TablePurpose;
  head_seating_order: HeadSeatEntry[];
  participant1_name: string | null;
  participant2_name: string | null;
}

export interface TableAssignmentSummary { tableNumber: number | null; tableName: string; seats: Record<string, number | null> }

interface TableVisualizationProps {
  selectedGuestId?: string | null;
  onTableReady?: (summary: TableAssignmentSummary | null) => void;
  navigation?: React.ReactNode;
  loadCopy?: readonly string[];
  tableId: string;
  tableNumber: number;
  eventId: string;
}

export const TableVisualization: React.FC<TableVisualizationProps> = ({
  selectedGuestId,
  tableId,
  tableNumber,
  navigation,
  loadCopy = publicGuestLoadingRows.en,
  onTableReady,
  eventId
}) => {
  const supabase=useGuestExperienceClient();
  const [tableData, setTableData] = useState<TableData | null>(null);
  const [loading, setLoading] = useState(true);
  const [diagramUnavailable, setDiagramUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const headViewport = useRef<HTMLDivElement>(null);
  const headDiagram = useRef<HTMLDivElement>(null);
  const [headFit, setHeadFit] = useState({ width: 560, height: 200 });
  useEffect(() => {
    const viewport = headViewport.current, diagram = headDiagram.current;
    if (!viewport || !diagram) return;
    const measure = () => setHeadFit(previous => {
      const width = viewport.clientWidth || 560, height = diagram.offsetHeight || 200;
      return previous.width === width && previous.height === height ? previous : { width, height };
    });
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(viewport);observer?.observe(diagram);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect();window.removeEventListener('resize', measure); };
  }, [tableData]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDiagramUnavailable(false);
    setTableData(null);
    onTableReady?.(null);
    const fetchTableData = async () => {
      try {
        // Use public RPC function to fetch table data (bypasses RLS)
        const [{ data, error }, semanticResult] = await Promise.all([
          supabase.rpc('get_public_table_data', { p_table_id: tableId, p_event_id: eventId }),
          Promise.resolve().then(() => (supabase.rpc as any)('get_public_table_semantics', { p_table_id: tableId, p_event_id: eventId }))
            .then(result => ({ data: result.data, error: !!result.error }), () => ({ data: null, error: true })),
        ]);

        if (cancelled) return;
        if (error) throw error;

        if (!data || data.length === 0) {
          setTableData(null);
          return;
        }

        // Transform RPC response into TableData format
        const firstRow = data[0];
        const semantics = (semanticResult.data ?? {}) as Record<string, unknown>;
        const tableInfo: TableData = {
          id: firstRow.table_id,
          table_no: firstRow.table_no,
          name: firstRow.table_name,
          limit_seats: firstRow.limit_seats,
          notes: firstRow.table_notes,
          table_purpose: semantics.table_purpose === 'head' ? 'head' : 'standard',
          head_seating_order: parseHeadSeatingOrder(semantics.head_seating_order),
          participant1_name: typeof semantics.participant1_name === 'string' ? semantics.participant1_name : null,
          participant2_name: typeof semantics.participant2_name === 'string' ? semantics.participant2_name : null,
          guests: data
            .filter((row: any) => row.guest_id) // Only include rows with guest data
            .map((row: any) => ({
              id: row.guest_id,
              first_name: row.guest_first_name,
              last_name: row.guest_last_name,
              seat_no: row.guest_seat_no,
              dietary: row.guest_dietary || '',
              rsvp: row.guest_rsvp || 'Pending'
            }))
        };

        onTableReady?.({ tableNumber: tableInfo.table_no, tableName: tableInfo.name, seats: Object.fromEntries(tableInfo.guests.map(guest => [guest.id, guest.seat_no])) });
        // An independently validated assignment is still useful, but without
        // the geometry we must not silently draw a possible head table as round.
        if (semanticResult.error) {
          setDiagramUnavailable(true);
          return;
        }
        setTableData(tableInfo);
      } catch (error) {
        if (cancelled) return;
        console.error('Error fetching table data:', error);
        setDiagramUnavailable(true);
        setTableData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (tableId && eventId) {
      void fetchTableData();
    } else {
      setLoading(false);
    }
    return () => { cancelled = true; };
  }, [tableId, eventId, onTableReady, attempt]);

  if (loading) {
    return (
      <Card className="w-full">
        {navigation}
        <CardContent className={tableData?.table_purpose === 'head' || !tableData ? 'p-6' : 'p-0 md:p-6'}>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!tableData) {
    return (
      <Card className="w-full">
        {navigation}
        <CardContent className="p-6 text-center text-muted-foreground">
          <MapPin className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p role="status">{diagramUnavailable ? loadCopy[1] : 'Table information not available'}</p>
          {diagramUnavailable && <Button type="button" variant="outline" className="mt-3" onClick={() => setAttempt(previous => previous + 1)}>{loadCopy[2]}</Button>}
        </CardContent>
      </Card>
    );
  }

  const arrangeSeats = (guests: TableGuest[], capacity: number) => {
    const seats = Array.from({ length: capacity }, (_, i) => ({
      position: i + 1,
      guest: guests.find(g => g.seat_no === i + 1) || null
    }));
    return seats;
  };

  const seats = arrangeSeats(tableData.guests, tableData.limit_seats);
  const radius = 80; // Base radius for the table
  const guestById = new Map(tableData.guests.map((guest) => [guest.id, guest]));
  const headOccupants = tableData.head_seating_order.map((entry) => entry.kind === 'participant'
    ? getHeadParticipantName(entry, tableData.participant1_name, tableData.participant2_name)
    : `${guestById.get(entry.guest_id)?.first_name ?? 'Guest'} ${guestById.get(entry.guest_id)?.last_name ?? ''}`.trim());
  const headOccupantOffset = Math.floor((tableData.limit_seats - headOccupants.length) / 2);
  
  return (
    <Card className="w-full card-elevated">
      {navigation}
      <CardContent className={tableData?.table_purpose === 'head' || !tableData ? 'p-6' : 'p-0 md:p-6'}>
        {tableData.table_purpose === 'head' ? (
          <div data-head-table-order="left-to-right-as-viewed-by-guests" className="mx-auto mt-4 w-full max-w-3xl pb-2">
            <p className="mb-3 text-center text-xs text-muted-foreground">Left to right, as viewed by the guests.</p>
            <div ref={headViewport} data-head-table-viewport className="relative w-full overflow-hidden" style={{ height: headFit.height * Math.min(1, headFit.width / 560) }}>
            <div ref={headDiagram} data-head-table-diagram style={{ width: Math.max(560, headFit.width), transform: `scale(${Math.min(1, headFit.width / 560)})`, transformOrigin: 'top left' }}>
            <div className="grid items-end gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, tableData.limit_seats)}, minmax(0, 1fr))` }}>
              {Array.from({ length: tableData.limit_seats }, (_, index) => (
                <div key={index} className="text-center">
                  <div data-live-body className="mb-2 min-h-9 break-words text-xs font-semibold">{headOccupants[index - headOccupantOffset] ?? ''}</div>
                  <div className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs ${headOccupants[index - headOccupantOffset] ? 'border-green-500 bg-green-500/10 text-green-700' : 'border-[#C4A882] bg-[#C4A882]/10 text-[#967A59]'}`}>{index + 1}</div>
                </div>
              ))}
            </div>
            <div data-live-section-heading className="mt-2 flex h-24 items-center justify-center rounded-xl border-2 border-primary/30 bg-gradient-card text-xl font-bold text-white">{tableData.name}</div>
            </div>
            </div>
          </div>
        ) : <div data-round-guest-table className="relative mx-auto mt-4">
          {/* Table Surface */}
          <div 
            data-round-table-surface className="absolute bg-gradient-card border-2 border-primary/30 rounded-full flex items-center justify-center"
            style={{ 
              boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.1), 0 4px 12px rgba(126, 110, 255, 0.15)' 
            }}
          >
            <div data-live-table-centre className="text-center px-2">
              {/* Line 1: "Table" - permanent label */}
              <div data-live-section-heading className="text-base md:text-xl font-bold text-white">
                Table
              </div>
              {/* Line 2: Table number or name */}
              <div data-live-section-heading className="text-base md:text-xl font-bold text-white leading-tight">
                {tableData.name || tableData.table_no}
              </div>
              {/* Line 3: Seated count in brackets */}
              <div data-live-body className="text-xs md:text-sm font-normal text-muted-foreground mt-1">
                ({tableData.guests.length} of {tableData.limit_seats})
              </div>
            </div>
          </div>

          {/* Seats around the table */}
          {seats.map((seat, index) => {
            const angle = (index * 360) / seats.length;
            const radian = (angle - 90) * (Math.PI / 180);
            // Seat centres follow the outer ring, leaving four pixels clear of the table.
            const seatDistancePercent = 50;
            const x = 50 + seatDistancePercent * Math.cos(radian);
            const y = 50 + seatDistancePercent * Math.sin(radian);
            
            return (
              <div
                data-round-guest-seat key={seat.position}
                className={`absolute rounded-full border-2 flex items-center justify-center text-xs font-medium transition-all ${
                  seat.guest 
                    ? normalizeRsvp(seat.guest.rsvp) === 'Attending'
                      ? 'bg-green-500/10 border-green-500 text-green-700'
                      : normalizeRsvp(seat.guest.rsvp) === 'Not Attending'
                      ? 'bg-red-500/10 border-red-500 text-red-700'
                      : 'bg-warning/10 border-warning text-warning-foreground'
                    : 'bg-[#2a1711] border-[#967A59] text-white'
                }`}
                style={{
                  left: `calc(${x}% - var(--guest-seat-size) * ${Math.cos(radian) / 2})`,
                  top: `calc(${y}% - var(--guest-seat-size) * ${Math.sin(radian) / 2})`,
                  transform: 'translate(-50%, -50%)'
                }}
                title={seat.guest ? `${seat.guest.first_name} ${seat.guest.last_name}` : `Seat ${seat.position}`}
              >
                {seat.guest ? (
                  <div className="text-center leading-tight">
                    <div className="text-[9px] md:text-xs font-semibold text-white break-words px-0.5">
                      {seat.guest.first_name}<br />{seat.guest.last_name}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs opacity-60">{seat.position}</div>
                )}
              </div>
            );
          })}
        </div>}

        {/* Guest List */}
        <div className={tableData.table_purpose === 'head' ? 'mt-6 space-y-2' : 'mt-6 space-y-2'}>
          <h4 className="text-center font-medium text-sm text-muted-foreground mb-3">Seated Guests</h4>
          {tableData.guests.length > 0 ? (
            <div className="space-y-2">
              {tableData.guests.map((guest) => (
                <div 
                  key={guest.id} data-qr-seated-guest-row
                  className="flex items-center justify-between p-2 bg-background-subtle rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      normalizeRsvp(guest.rsvp) === 'Attending' ? 'bg-green-500' :
                      normalizeRsvp(guest.rsvp) === 'Not Attending' ? 'bg-red-500' : 'bg-warning'
                    }`} />
                    <div>
                      <div data-live-body data-qr-seated-guest-name className="text-sm font-medium">
                        {guest.id === selectedGuestId ? (
                          <mark data-qr-selected-guest-name={guest.id}>{guest.first_name} {guest.last_name}</mark>
                        ) : <>{guest.first_name} {guest.last_name}</>}
                      </div>
                      {guest.dietary && guest.dietary !== 'NA' && (
                        <div data-live-body className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Utensils className="w-3 h-3" />
                          <span>{guest.dietary}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    {guest.seat_no && (
                      <Badge data-qr-seated-guest-seat variant="outline" className="text-xs">
                        Seat {guest.seat_no}
                      </Badge>
                    )}
                    <div data-qr-seated-guest-status className={`text-xs mt-1 ${
                      normalizeRsvp(guest.rsvp) === 'Attending' ? 'text-green-500' :
                      normalizeRsvp(guest.rsvp) === 'Not Attending' ? 'text-red-500' : 'text-warning'
                    }`}>
                      {normalizeRsvp(guest.rsvp)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No guests seated at this table yet
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
