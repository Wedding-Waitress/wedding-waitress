import { scheduleIdleWork } from '@/lib/authenticatedRoutePreload';
import { Printer as ExportControlsPrinter } from 'lucide-react';
import { openPdfPrintFrame, type PdfPrintJob } from '@/lib/pdfPrint';
/**
 * PRODUCTION-READY -- LOCKED FOR PRODUCTION
 *
 * This Running Sheet feature is COMPLETE and APPROVED for production use.
 *
 * CRITICAL RULES:
 * - DO NOT modify without explicit owner approval
 * - Changes could break running sheet data, sharing, PDF export, or caching
 *
 * Last locked: 2026-04-02
 */
import React, { lazy, Suspense, useEffect, useState, useCallback } from 'react';
import {
  ClipboardList,
  LoaderCircle,
  FileDown,
  Share2,
  Printer,
  CalendarDays,
  HeartHandshake,
  PartyPopper,
  Clock3,
  MapPin,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StandardEventSelector } from '../StandardEventSelector';
import { RunningSheetSection } from './RunningSheetSection';
import { useRunningSheet } from '@/hooks/useRunningSheet';
import type { Event } from '@/hooks/useEvents';
import { useDJMCQuestionnaire } from '@/hooks/useDJMCQuestionnaire';
import { formatDJMCInsert } from '@/lib/djMCInsertFormatter';
import styles from './RunningSheetTheme.module.css';
const loadSharePanel = () => import('./RunningSheetShareModal').then(module => ({ default: module.RunningSheetShareModal }));
const warmSharePanel = () => { void loadSharePanel().catch(() => {}); };
const RunningSheetShareModal = lazy(loadSharePanel);

interface RunningSheetPageProps {
  selectedEventId: string | null;
  onEventSelect: (eventId: string) => void;
  events: Event[];
}

// Format date as "Saturday, 5th December 2026"
const formatFullDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'TBD';
  const d = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'long' });
  const day = d.getDate();
  const month = d.toLocaleDateString('en-US', { month: 'long' });
  const year = d.getFullYear();
  const getOrdinalSuffix = (day: number) => {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) { case 1: return 'st'; case 2: return 'nd'; case 3: return 'rd'; default: return 'th'; }
  };
  return `${dayOfWeek}, ${day}${getOrdinalSuffix(day)} ${month} ${year}`;
};

const formatTimeDisplay = (time: string | null | undefined): string => {
  if (!time) return 'TBD';
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${minutes} ${ampm}`;
};

export function RunningSheetPage({ selectedEventId, onEventSelect, events }: RunningSheetPageProps) {
  // Fetch code during idle/intent only; no sharing token or request is created.
  useEffect(() => selectedEventId ? scheduleIdleWork(warmSharePanel) : undefined, [selectedEventId]);
  const { toast } = useToast();
  const [rowTextSize, setRowTextSize] = useState<"standard" | "larger">("standard");
  const [showShareModal, setShowShareModal] = useState(false);
  const [exportAction, setExportAction] = useState<'print' | 'download' | null>(null);
  const downloadingPDF = exportAction !== null;

  const {
    sheet,
    loading,
    saving,
    sectionLabel,
    setSectionLabel,
    sectionNotes,
    setSectionNotes,
    shareTokens,
    updateItem,
    addItem,
    deleteItem,
    restoreItems,
    duplicateItem,
    reorderItems,
    resetToDefault,
    generateShareToken,
    deleteShareToken,
    refreshShareTokens,
  } = useRunningSheet(selectedEventId);

  const { questionnaire } = useDJMCQuestionnaire(selectedEventId);
  const hasDJMCData = !!(questionnaire && questionnaire.sections.length > 0);

  const handleInsertFromDJMC = useCallback((itemId: string, type: 'ceremony' | 'introductions' | 'speeches', includeSongs: boolean) => {
    if (!sheet || sheet.event_id !== selectedEventId) return false;
    if (!questionnaire) {
      toast({ title: 'No DJ-MC data found', description: 'Please fill in the DJ-MC Questionnaire first.', variant: 'destructive' });
      return false;
    }

    const formatted = formatDJMCInsert(questionnaire.sections, type, includeSongs);
    if (!formatted) {
      toast({ title: 'No data found', description: `No ${type} data found in the DJ-MC Questionnaire.`, variant: 'destructive' });
      return false;
    }

    const currentItem = sheet?.items.find(i => i.id === itemId);
    if (!currentItem) return false;

    const existingText = typeof currentItem.description_rich === 'string'
      ? currentItem.description_rich
      : currentItem.description_rich?.text || '';

    const newText = existingText.trim()
      ? `${existingText.trim()}\n${formatted}`
      : formatted;

    updateItem(itemId, { description_rich: { ...(typeof currentItem.description_rich === 'object' ? currentItem.description_rich : {}), text: newText } });
    toast({ title: 'Inserted', description: `${type.charAt(0).toUpperCase() + type.slice(1)} data inserted from DJ-MC Questionnaire.` });
    return true;
  }, [questionnaire, sheet, updateItem, toast, selectedEventId]);

  const selectedEvent = events.find(e => e.id === selectedEventId);

  const exportLock = React.useRef(false);
  const exportContext = JSON.stringify([selectedEventId, selectedEvent, sheet, sectionLabel, sectionNotes, rowTextSize]);
  const exportContextRef = React.useRef(exportContext); exportContextRef.current = exportContext;
  const mounted = React.useRef(true);
  React.useEffect(() => {mounted.current=true;return()=>{mounted.current=false;};}, []);
  const exportBlocked = loading || saving || downloadingPDF || sheet?.event_id !== selectedEventId;
  const handleDownloadEntirePDF = async (print = false) => {
    if (!sheet || !selectedEvent || exportBlocked || exportLock.current) return;
    exportLock.current=true;setExportAction(print ? 'print' : 'download');
    const snapshot=exportContextRef.current;
    const isCurrent=()=>mounted.current && exportContextRef.current===snapshot;
    let printJob: PdfPrintJob | undefined;
    try {
      if (print) printJob=openPdfPrintFrame();
      const {exportRunningSheetPDF}=await import('@/lib/runningSheetPdfExporter');
      await exportRunningSheetPDF(sheet.items,selectedEvent,sectionLabel,sectionNotes,rowTextSize,isCurrent,
        printJob ? pdf=>printJob!.print(pdf.output('blob'),isCurrent) : undefined);
      if(isCurrent())toast({title:print?'Print Preview Ready':'PDF Downloaded',description:print?'Your Run Sheet is ready to print.':'Your Run Sheet has been downloaded.'});
    } catch(error) {
      printJob?.close();
      if(isCurrent()){console.error('Failed to prepare document:',error);toast({title:print?'Print Failed':'Download Failed',description:error instanceof Error?error.message:'There was an error generating the PDF.',variant:'destructive'});}
    } finally {exportLock.current=false;if(mounted.current)setExportAction(null);}
  };

  return (
    <div className={`space-y-6 ${styles.page}`} data-running-sheet-page>
      {/* Event Selector */}
      <Card className={`${styles.glassCard} ${styles.topCard}`}>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap max-sm:flex-col max-sm:items-stretch">
            <div className="flex flex-col gap-5 min-w-0 max-sm:w-full">
      {/* Header */}
      <div className={`flex items-center justify-between ${styles.pageHeader}`}>
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${styles.headingIcon}`}>
            <ClipboardList size={25} strokeWidth={1.8} className="text-primary" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Run Sheet Timeline</h1>
            <p className={`text-muted-foreground ${styles.supportingText}`}>
              Organise the perfect schedule for your wedding or event
            </p>
          </div>
        </div>
        {saving && (
          <div className={`flex items-center gap-2 text-muted-foreground ${styles.supportingText}`}>
            <LoaderCircle size={16} strokeWidth={1.8} className="animate-spin" aria-hidden="true" />
            Saving...
          </div>
        )}
      </div>

            <div className="flex-shrink-0 max-sm:w-full flex items-center gap-2">
              <StandardEventSelector referenceStyle events={events} selectedEventId={selectedEventId} onEventSelect={onEventSelect} menuClassName="ww-running-sheet-menu" />
            </div>

            </div>

            {selectedEventId && sheet && (
              <div data-export-controls-panel className={`border border-primary rounded-xl p-3 flex flex-col gap-3 max-sm:w-full ${styles.exportPanel}`}>
                <div className="text-sm">
                  <span data-export-controls-heading><ExportControlsPrinter size={16} strokeWidth={2} aria-hidden="true" />Export Controls</span>

                </div>
                <div data-run-export-actions className="flex items-center gap-3 flex-wrap max-sm:flex-col max-sm:items-stretch">
                  <button
                    onPointerEnter={warmSharePanel}
                    onFocus={warmSharePanel}
                    onClick={() => setShowShareModal(true)}
                    disabled={exportBlocked}
                    aria-label="Share run sheet"
                    className={`inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-semibold rounded-full transition-all disabled:opacity-50 max-sm:w-full ${styles.greenAction}`}
                  >
                    <Share2 size={16} strokeWidth={1.8} aria-hidden="true" />
                    Share Run Sheet
                  </button>
                  <button
                    onClick={() => void handleDownloadEntirePDF(true)}
                    disabled={exportBlocked}
                    aria-label="Print run sheet"
                    className={`inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-semibold rounded-full disabled:opacity-50 max-sm:w-full ${styles.greenAction}`}
                  >
                    {exportAction === 'print'
                      ? <LoaderCircle size={16} strokeWidth={1.8} className="animate-spin" aria-hidden="true" />
                      : <Printer size={16} strokeWidth={1.8} aria-hidden="true" />}Print Run Sheet
                  </button>
                  <button
                    onClick={() => void handleDownloadEntirePDF()}
                    disabled={exportBlocked}
                    aria-label="Download run sheet PDF"
                    className={`inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-semibold rounded-full transition-all disabled:opacity-50 max-sm:w-full ${styles.greenAction}`}
                  >
                    {exportAction === 'download'
                      ? <LoaderCircle size={16} strokeWidth={1.8} className="animate-spin" aria-hidden="true" />
                      : <FileDown size={16} strokeWidth={1.8} aria-hidden="true" />}
                    Download PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>


      {/* Content */}
      {!selectedEventId ? (
        <Card className={styles.glassCard}>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className={styles.supportingText}>Select an event to start planning your run sheet</p>
          </CardContent>
        </Card>
      ) : loading ? (
        <Card className={styles.glassCard}>
          <CardContent className="py-12 text-center">
            <LoaderCircle size={32} strokeWidth={1.8} className="mx-auto animate-spin text-primary" aria-hidden="true" />
            <p className={`mt-4 text-muted-foreground ${styles.supportingText}`}>Loading run sheet...</p>
          </CardContent>
        </Card>
      ) : sheet ? (
        <div className="space-y-4">
          {/* Event header */}
          {selectedEvent && (
            <div className={`text-center py-4 px-4 space-y-3 ${styles.eventBanner}`}>
              <h2 className="text-xl font-semibold text-primary">{selectedEvent.name}</h2>
              <div className={`flex justify-center gap-8 flex-wrap ${
                selectedEvent.ceremony_enabled && selectedEvent.reception_enabled !== false ? '' : 'max-w-md mx-auto'
              }`}>
                {selectedEvent.ceremony_enabled && (
                  <div className="text-left min-w-[280px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <HeartHandshake size={16} strokeWidth={1.8} className="text-primary shrink-0" aria-hidden="true" />
                      <span className={`font-semibold text-primary ${styles.eventDetailLabel}`}>Ceremony:</span>
                      <CalendarDays size={15} strokeWidth={1.8} className="text-muted-foreground shrink-0" aria-hidden="true" />
                      <span className={`text-muted-foreground ${styles.eventDetailText}`}>{formatFullDate(selectedEvent.ceremony_date)}</span>
                    </div>
                    <div className={`text-muted-foreground mt-1 flex items-center gap-1.5 ${styles.eventDetailText}`}>
                      <Clock3 size={15} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                      <span>Start: {formatTimeDisplay(selectedEvent.ceremony_start_time)} — Finish: {formatTimeDisplay(selectedEvent.ceremony_finish_time)}</span>
                    </div>
                    {selectedEvent.ceremony_venue && (
                      <div className={`text-muted-foreground flex items-center gap-1.5 ${styles.eventDetailText}`}>
                        <MapPin size={15} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                        <span>{selectedEvent.ceremony_venue}</span>
                      </div>
                    )}
                  </div>
                )}
                {selectedEvent.reception_enabled !== false && (
                  <div className="text-left min-w-[280px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <PartyPopper size={16} strokeWidth={1.8} className="text-primary shrink-0" aria-hidden="true" />
                      <span className={`font-semibold text-primary ${styles.eventDetailLabel}`}>Reception:</span>
                      <CalendarDays size={15} strokeWidth={1.8} className="text-muted-foreground shrink-0" aria-hidden="true" />
                      <span className={`text-muted-foreground ${styles.eventDetailText}`}>{formatFullDate(selectedEvent.date)}</span>
                    </div>
                    <div className={`text-muted-foreground mt-1 flex items-center gap-1.5 ${styles.eventDetailText}`}>
                      <Clock3 size={15} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                      <span>Start: {formatTimeDisplay(selectedEvent.start_time)} — Finish: {formatTimeDisplay(selectedEvent.finish_time)}</span>
                    </div>
                    {selectedEvent.venue && (
                      <div className={`text-muted-foreground flex items-center gap-1.5 ${styles.eventDetailText}`}>
                        <MapPin size={15} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                        <span>{selectedEvent.venue}</span>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

          {/* Section */}
          <RunningSheetSection
            disabled={downloadingPDF || sheet?.event_id !== selectedEventId}
            readOnly={false}
            rowTextSize={rowTextSize}
            onRowTextSizeChange={setRowTextSize}
            key={sheet.id}
            onRestoreItems={restoreItems}
            label={sectionLabel}
            onLabelChange={setSectionLabel}
            notes={sectionNotes}
            onNotesChange={setSectionNotes}
            items={sheet.items}
            onUpdateItem={updateItem}
            onAddItem={addItem}
            onDeleteItem={deleteItem}
            onDuplicateItem={duplicateItem}
            onReorderItems={reorderItems}
            onResetToDefault={resetToDefault}
            onDownloadSectionPDF={() => void handleDownloadEntirePDF()}
            onInsertFromDJMC={handleInsertFromDJMC}
            hasDJMCData={hasDJMCData}
          />
        </div>
      ) : null}

      {/* Share Modal */}
      {showShareModal && <Suspense fallback={null}><RunningSheetShareModal
        open={showShareModal}
        onOpenChange={setShowShareModal}
        shareTokens={shareTokens}
        onGenerateToken={generateShareToken}
        onDeleteToken={deleteShareToken}
        onTokensUpdated={refreshShareTokens}
        eventSlug={selectedEvent?.slug ?? undefined}
      /></Suspense>}
    </div>
  );
}
