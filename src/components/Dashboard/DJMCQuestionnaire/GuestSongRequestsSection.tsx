import { publicSongRequestViewRows } from '@/i18n/publicSongRequestViewCopy';
import React, { useMemo, useState } from 'react';
import { ListMusic, Trash2, ExternalLink, FileDown, LoaderCircle, Clock3, CircleCheck, CircleX } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useGuestSongRequests, type SongRequestStatus, type GuestSongRequestRow } from '@/hooks/useGuestSongRequests';
import { useGuestSongRequestSettings, type GuestSongRequestSettings } from '@/hooks/useGuestSongRequestSettings';
import theme from './DJMCQuestionnaireTheme.module.css';

interface Props {
  eventId: string | null;
  language?: string;
  disabled?: boolean;
  onRunUndoable?: (action:()=>unknown|Promise<unknown>,rows:GuestSongRequestRow[])=>Promise<unknown>;
  eventName?: string | null;
  eventDate?: string | null;
}

const statusStyles: Record<SongRequestStatus, string> = {
  pending: theme.statusPending,
  approved: theme.statusApproved,
  rejected: theme.statusRejected,
};

const statusLabel: Record<SongRequestStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const GuestSongRequestsSection: React.FC<Props> = ({ eventId, eventName, eventDate, disabled=false, onRunUndoable }) => {
  const { settings } = useGuestSongRequestSettings(eventId);
  const { rows, loading, updateStatus, deleteRequest } = useGuestSongRequests(eventId);
  return <GuestSongRequestsView eventName={eventName} eventDate={eventDate} disabled={disabled} onRunUndoable={onRunUndoable}
    settings={settings} rows={rows} loading={loading} updateStatus={updateStatus} deleteRequest={deleteRequest}/>;
};

export const GuestSongRequestsView: React.FC<Omit<Props,'eventId'> & {
  settings: GuestSongRequestSettings|null|undefined;
  rows: GuestSongRequestRow[];
  loading: boolean;
  updateStatus: (id:string,status:SongRequestStatus)=>Promise<void>;
  deleteRequest: (id:string)=>Promise<void>;
}> = ({eventName,eventDate,disabled=false,onRunUndoable,settings,rows,loading,updateStatus,deleteRequest,language='en'}) => {
  const [exporting, setExporting] = useState(false);
  const [viewBy, setViewBy] = useState<'all' | 'guest' | SongRequestStatus>('all');
  const copy = publicSongRequestViewRows[language.split('-')[0]] || publicSongRequestViewRows.en;
  const visibleRows = useMemo(() => ['pending', 'approved', 'rejected'].includes(viewBy)
    ? rows.filter(row => row.status === viewBy) : rows, [rows, viewBy]);
  const guestGroups = useMemo(() => {
    const grouped = new Map<string, { id: string; name: string; rows: GuestSongRequestRow[] }>();
    for (const row of rows) {
      const id = row.guest_id || row.id;
      const group = grouped.get(id) || { id, name: row.guest_name || 'Guest', rows: [] };
      group.rows.push(row); grouped.set(id, group);
    }
    return [...grouped.values()].sort((a,b) => a.name.localeCompare(b.name, language, { sensitivity: 'base', numeric: true }) || a.id.localeCompare(b.id));
  }, [rows, language]);
  const requestCard = (row: GuestSongRequestRow) => <RequestRow key={row.id} row={row} disabled={disabled} requestStatusLabel={copy[9]}
    onStatusChange={status => onRunUndoable ? void onRunUndoable(() => updateStatus(row.id, status), [row]) : void updateStatus(row.id, status)}
    onDelete={() => onRunUndoable ? void onRunUndoable(() => deleteRequest(row.id), [row]) : void deleteRequest(row.id)} />;

  const counts = useMemo(() => {
    const c = { total: rows.length, pending: 0, approved: 0, rejected: 0 };
    rows.forEach((r) => { c[r.status]++; });
    return c;
  }, [rows]);

  const handleExport = async () => {
    if (rows.length === 0) return;
    setExporting(true);
    try {
      const { exportGuestSongRequestsToPDF } = await import('@/lib/guestSongRequestsPdfExporter');
      await exportGuestSongRequestsToPDF({
        rows,
        eventName: eventName || 'Event',
        eventDate: eventDate || null,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className={theme.sectionCard}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className={`${theme.sectionHeading} text-foreground flex items-center gap-2`}>
            <ListMusic size={19} strokeWidth={1.8} className="text-[#856A4C]" aria-hidden="true" />
            Guest Song Requests
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={theme.countBadge}>Total {counts.total}</Badge>
            <Badge data-song-request-status="pending" className={`${theme.statusPending} inline-flex items-center gap-1.5`}><Clock3 size={15} strokeWidth={1.8} aria-hidden="true" />Pending {counts.pending}</Badge>
            <Badge data-song-request-status="approved" className={`${theme.statusApproved} inline-flex items-center gap-1.5`}><CircleCheck size={15} strokeWidth={1.8} aria-hidden="true" />Approved {counts.approved}</Badge>
            <Badge data-song-request-status="rejected" className={`${theme.statusRejected} inline-flex items-center gap-1.5`}><CircleX size={15} strokeWidth={1.8} aria-hidden="true" />Rejected {counts.rejected}</Badge>
            <Select value={viewBy} onValueChange={value => setViewBy(value as typeof viewBy)}>
              <SelectTrigger aria-label={copy[0]} className="h-10 w-[195px] max-w-full shrink-0 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1"><span>{copy[0]}:</span><SelectValue /></span>
              </SelectTrigger>
              <SelectContent className="ww-djmc-portal">
                <SelectItem value="guest">{copy[2]}</SelectItem>
                <SelectItem value="pending">{copy[3]}</SelectItem>
                <SelectItem value="approved">{copy[4]}</SelectItem>
                <SelectItem value="rejected">{copy[5]}</SelectItem>
                <SelectItem value="all">{copy[1]}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExport}
              disabled={exporting || rows.length === 0}
              className={`${theme.primaryAction} lv-premium-shade`}
            >
              {exporting ? (
                <LoaderCircle size={16} strokeWidth={1.8} className="mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileDown size={16} strokeWidth={1.8} className="mr-1.5" aria-hidden="true" />
              )}
              {exporting ? 'Generating…' : 'Download PDF'}
            </Button>
          </div>
        </div>
        {!settings?.enabled && (
          <p className={`${theme.bodyText} text-muted-foreground pt-1`}>
            Guest song requests are currently turned off. Enable them under QR Code Seating Chart → Guest Live View Configuration.
          </p>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className={`${theme.bodyText} text-muted-foreground`}>Loading…</p>
        ) : rows.length === 0 ? (
          <div className={`${theme.emptyPanel} ${theme.bodyText} text-muted-foreground rounded-md p-6 text-center`}>
            No guest song requests yet. Once guests submit requests from the Live View app they will appear here in real time.
          </div>
        ) : (
          <div className="space-y-2">
            {viewBy === 'guest' ? guestGroups.map(group => (
              <details key={group.id} className="rounded-lg border border-primary/25 p-3">
                <summary className={theme.bodyText + ' cursor-pointer font-semibold'}>
                  {copy[7]} {group.name} <Badge variant="outline" className={'ml-2 ' + theme.countBadge}>{copy[6]}: {group.rows.length}</Badge>
                </summary>
                <div className="mt-3 space-y-2">{group.rows.map(requestCard)}</div>
              </details>
            )) : visibleRows.length ? visibleRows.map(requestCard) : (
              <p role="status" className={theme.bodyText + ' py-4 text-muted-foreground'}>{copy[8]}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const RequestRow: React.FC<{
  row: GuestSongRequestRow;
  requestStatusLabel?: string;
  disabled?:boolean;
  onStatusChange: (s: SongRequestStatus) => void;
  onDelete: () => void;
}> = ({ row, onStatusChange, onDelete, disabled, requestStatusLabel='Request status' }) => {
  return (
    <div className={`${theme.managedLink} flex flex-wrap items-start gap-3 rounded-lg p-3`}>
      <div className="flex-1 min-w-[240px] space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`${theme.bodyText} text-foreground`}>
            {row.song_title || <span className="italic text-muted-foreground">Untitled song</span>}
          </p>
          {row.artist_name && (
            <span className={`${theme.bodyText} text-muted-foreground`}>— {row.artist_name}</span>
          )}
          <Badge data-song-request-status={row.status} variant="outline" className={`text-[10px] uppercase tracking-wide ${statusStyles[row.status]}`}>
            {statusLabel[row.status]}
          </Badge>
        </div>
        <p className={`${theme.bodyText} text-muted-foreground`}>
          Requested by <span className="font-medium text-foreground">{row.guest_name || 'Guest'}</span> · {new Date(row.created_at).toLocaleString()}
        </p>
        {row.music_link && (
          <a
            href={row.music_link}
            target="_blank"
            rel="noopener noreferrer"
            className={`${theme.bodyText} text-primary inline-flex items-center gap-1 hover:underline break-all`}
          >
            <ExternalLink size={14} strokeWidth={1.8} /> {row.music_link}
          </a>
        )}
        {row.note && (
          <p className={`${theme.bodyText} text-foreground/80 italic`}>“{row.note}”</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Select disabled={disabled} value={row.status} onValueChange={(v) => onStatusChange(v as SongRequestStatus)}>
          <SelectTrigger aria-label={requestStatusLabel + ': ' + (row.song_title || 'Untitled song')} className="h-9 w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="ww-djmc-portal">
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive hover:text-destructive" title="Delete request" aria-label="Delete song request" disabled={disabled}>
              <Trash2 size={16} strokeWidth={1.8} />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className={theme.dialogSurface}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this song request?</AlertDialogTitle>
              <AlertDialogDescription>
                This will remove the request from {row.guest_name || 'this guest'}. Use the questionnaire's top Undo button to restore it while this page is open.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};
