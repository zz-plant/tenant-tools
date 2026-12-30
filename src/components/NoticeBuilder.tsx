import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Checkbox,
  Input,
  Radio,
  RadioGroup as BaseRadioGroup,
  Switch,
} from "./ui";
import {
  allIssues,
  fieldDefinitions,
  issueFieldMap,
  issueOptions,
  meaningMap,
  stages,
  zoneOptions,
} from "../data/noticeData";
import { city } from "../cities";
import { getPreferredBuilding, type BuildingOption } from "../data/buildings";
import { portfolioOptions } from "../data/portfolioOptions";
import { getNoticeMilestone, heatMinimumLines, heatSeasonLabel, isInHeatSeason } from "../data/rules";
import { buildExportSummary, type ExportAudience } from "../lib/exportSummary";
import useTimedCallbacks from "../hooks/useTimedCallbacks";
import { formatDate, formatTimelineDate, getCurrentTime } from "../lib/dateUtils";
import { formatIssueLabel, getVisibleUnlockableSteps } from "../lib/noticeUtils";
import { detectSensitiveContent } from "../lib/validation";
import {
  rentCreditIssues,
  evidenceSafetySummary,
  exportAudienceOptions,
  exportStatusOptions,
  problemTileLabels,
  stageOptions,
} from "./noticeBuilder/constants";
import { issueIcons } from "./noticeBuilder/issueIcons";
import DepositGuideCard, { DepositDates } from "./noticeBuilder/DepositGuideCard";
import DetailField from "./noticeBuilder/DetailField";
import LockoutHelpCard from "./noticeBuilder/LockoutHelpCard";
import NoticeQuestions from "./noticeBuilder/NoticeQuestions";
import RecordPanel from "./noticeBuilder/RecordPanel";
import SelectField from "./noticeBuilder/SelectField";
import {
  apartmentLimit,
  buildGuidanceScript,
  buildNextSteps,
  buildNoticeText,
  canAddApartment,
  leaseQuoteLimit,
  chooseNoticeTemplate,
  collectIssueDetails,
  collectRuleCards,
  computeDaysOpen,
  findListedBuilding,
  getAvailableLanguages,
  getFirstUnanswered,
  createInitialFormState,
  getCaseStartDate,
  getIssueGuidance,
  getNoticeBlanks,
  getNoticeQuestions,
  getWithheldNoticeNote,
  type FormState,
  type IssueFieldKey,
} from "./noticeBuilder/logic";
import { getFirstWrittenNoticeDate, getSubmissionTimelineEntries } from "../lib/submissionTimeline";
import {
  SHARED_DEVICE_MEMORY_NOTE,
  canSubmitWithoutPendingAttachment,
  describeAttachmentState,
  detectSaveDataHint,
  formatAttachmentSize,
  hasPendingAttachment,
  shouldAutoLoadPreviews,
  type PendingAttachment,
} from "../lib/lowConnectivity";
import type { BuilderView, Stage } from "./noticeBuilder/types";
import type { BuilderNoticeContacts } from "../lib/noticeContacts";


const detailFieldKeys = Object.keys(fieldDefinitions) as IssueFieldKey[];
/** Timeline labels for the notice being written. Before it is saved, they are a preview. */
const sentLabels = new Set(["Notice sent", "Follow-up sent", "Final reminder sent"]);

const languageOptions = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "hi", label: "हिंदी" },
  { id: "pl", label: "Polski" },
] as const;

const ResidentSessionNote = () => (
  <p className="helper">
    Your resident key is saved on this device. <a href="/?forget=1">Forget key on this device</a>
  </p>
);

/** Shown when the chosen language has no reviewed translation of this notice (AGENTS.md §14). */
const WithheldNoticeNote = ({ note }: { note: { text: string; lang: string } | null }) =>
  note ? (
    <p className="helper helper-warning" role="status" lang={note.lang}>
      {note.text}
    </p>
  ) : null;

/** Marks each blank, such as [LOCATION], so the resident sees what the notice still needs. */
const markBlanks = (text: string) =>
  text.split(/(\[[A-Z][A-Z /-]*\])/).map((part, index) => (index % 2 === 1 ? <mark key={index}>{part}</mark> : part));

/** The menu choice for a building that has no record here. */
const otherBuildingId = "__other__";

const RadioGroup = {
  Root: BaseRadioGroup,
  Item: Radio.Root,
};


type NoticeBuilderProps = {
  buildingOptions?: BuildingOption[];
  /** Buildings from the DEFAULT_BUILDINGS setting. The first one in the menu is picked first. */
  defaultBuildings?: string[];
  /** Building ids the resident key cookie on this device unlocks. `"*"` means every building. */
  residentBuildings?: string[];
  /** Saved notice contacts, only for buildings this device's key unlocks. */
  noticeContacts?: Record<string, BuilderNoticeContacts>;
};

const NoticeBuilder = ({
  buildingOptions = [],
  defaultBuildings = [],
  residentBuildings = [],
  noticeContacts = {},
}: NoticeBuilderProps) => {
  const defaultBuilding = useMemo(
    () => getPreferredBuilding(buildingOptions, defaultBuildings),
    [buildingOptions, defaultBuildings]
  );

  const [formState, setFormState] = useState<FormState>(() =>
    createInitialFormState(new Date(), defaultBuilding)
  );
  const buildingSelectOptions = useMemo(
    () => [
      ...buildingOptions.map((building) => ({ id: building.id, label: building.id })),
      { id: otherBuildingId, label: `Another address in ${city.name}` },
    ],
    [buildingOptions]
  );
  const [buildingKey, setBuildingKey] = useState("");
  // One thing on the screen at a time: the problem list, the notice, or one of the optional parts.
  const [view, setView] = useState<BuilderView>("pick");
  // The view the page opened with. The phone's Back button ends there.
  const firstView = useRef<BuilderView>("pick");
  // A building that is not in the menu. Its address goes in the notice, and nothing can be saved.
  const [otherBuilding, setOtherBuilding] = useState(buildingOptions.length === 0);
  // Goes into the notice text and nowhere else. It is not in formState, because records, summaries, and
  // reminders are made from formState (AGENTS.md §3.1).
  const [apartment, setApartment] = useState("");
  const [showStartDate, setShowStartDate] = useState(false);
  const [wasSent, setWasSent] = useState(false);
  const noticeTextRef = useRef<HTMLPreElement>(null);
  const [impactCount] = useState(1);
  const [copyLabel, setCopyLabel] = useState("Copy");
  const [summaryCopyLabel, setSummaryCopyLabel] = useState("Copy inspector summary");
  const [saveLabel, setSaveLabel] = useState("Save record");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [saveWarnings, setSaveWarnings] = useState<string[]>([]);
  const [savedSubmissionId, setSavedSubmissionId] = useState("");
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [lightweightMode, setLightweightMode] = useState(false);
  const [previewsRequested, setPreviewsRequested] = useState(false);
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [pendingPhotoMeta, setPendingPhotoMeta] = useState<PendingAttachment | null>(null);
  const [photoSafetyChecked, setPhotoSafetyChecked] = useState(false);
  const [confirmSubmitWithoutPhoto, setConfirmSubmitWithoutPhoto] = useState(false);
  const [linkCopyLabel, setLinkCopyLabel] = useState("Copy record link");
  const [repeatLabel, setRepeatLabel] = useState("Copy again with today's date");
  const [exportAudience, setExportAudience] = useState<ExportAudience>("inspector");
  const [noticeStatusMessage, setNoticeStatusMessage] = useState("");
  const [exportStatusMessage, setExportStatusMessage] = useState("");
  const [linkStatusMessage, setLinkStatusMessage] = useState("");
  const [shareChecks, setShareChecks] = useState({ names: false, units: false, contact: false });
  // Copy, Email, and Text also save the notice, so residents do not need a separate save step.
  const [addToLedger, setAddToLedger] = useState(true);
  // Set when the builder was opened from a saved record ("Send a follow-up"). Saving then adds a
  // dated fact to that record instead of creating a second record for the same problem.
  const [recordContext, setRecordContext] = useState<{
    id: string;
    url: string;
    startDate: string;
    /** Highest notice step unlocked for this record, from the server. */
    allowedStage: Stage;
    unlockDate: string;
  } | null>(null);
  const [recordNote, setRecordNote] = useState("");
  // What a new record saved. There is no edit path for records, so later changes are not saved:
  // the builder says so instead of showing "Saved" for details the ledger does not have.
  const [savedFingerprint, setSavedFingerprint] = useState("");
  /** Changes the view and adds a Back entry, so Back returns to the last view and keeps every answer. */
  const showView = (next: BuilderView) => {
    window.history.pushState({ builderView: next }, "", window.location.href);
    setView(next);
  };
  const openFirst = (first: BuilderView) => {
    firstView.current = first;
    setView(first);
  };
  const backToNotice = () => {
    if ((window.history.state as { builderView?: string } | null)?.builderView === view) {
      window.history.back();
    } else {
      setView("notice");
    }
  };
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      setView((event.state as { builderView?: BuilderView } | null)?.builderView ?? firstView.current);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  // A new view starts at its top, and its heading takes focus so a screen reader says where it is.
  const shownView = useRef<BuilderView | null>(null);
  useEffect(() => {
    if (shownView.current !== null && shownView.current !== view) {
      document.querySelector("#builder")?.scrollIntoView({ block: "start" });
      document.querySelector<HTMLElement>("#builder-title")?.focus({ preventScroll: true });
    }
    shownView.current = view;
  }, [view]);
  useEffect(() => {
    if (typeof navigator !== "undefined" && detectSaveDataHint(navigator)) {
      setLightweightMode(true);
    }
    if (typeof document === "undefined") {
      return;
    }
    // Keep form text and pending photo in memory across tab switches without writing to storage.
    const onVisibilityChange = () => {};
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);
  const { scheduleTimeout } = useTimedCallbacks();
  const hasBasics = Boolean(formState.building.trim() && formState.issue);
  const sendTo = noticeContacts[formState.building] ?? null;
  const selectedIssue = allIssues.find((option) => option.id === formState.issue);
  // A lockout or a deposit is one household's problem. It gets a notice, and no record is saved.
  const personal = selectedIssue?.personal;
  const caseStartDate = getCaseStartDate(formState, selectedIssue);
  const noticeQuestions = useMemo(() => getNoticeQuestions(formState, selectedIssue), [formState, selectedIssue]);
  // A notice with a blank left in it, such as "on [DATE]", is not ready to copy or send.
  const hasNoticeBlanks = useMemo(
    () => getNoticeBlanks(formState, selectedIssue).length > 0,
    [formState, selectedIssue]
  );
  const isNoticeReady = hasBasics && !hasNoticeBlanks;
  const nextQuestion = getFirstUnanswered(formState, noticeQuestions);
  const normalizedBuildingKey = buildingKey.trim();
  // The middleware stores the key from a resident link in an httpOnly cookie, and same-origin
  // fetches send it. Residents who opened a key link do not need to paste the key again.
  const hasResidentSession = Boolean(
    formState.building && (residentBuildings.includes("*") || residentBuildings.includes(formState.building))
  );
  const hasSaveAccess = !otherBuilding && (Boolean(normalizedBuildingKey) || hasResidentSession);
  // In record mode a follow-up or final reminder is added to the saved record as a dated fact, but
  // only for a step that is unlocked for that record. A later step shows when it unlocks instead.
  const stageRank: Record<string, number> = { A: 0, B: 1, C: 2 };
  const stageIsUnlocked = Boolean(
    recordContext && stageRank[formState.stage] <= stageRank[recordContext.allowedStage]
  );
  const recordFactType =
    recordContext && stageIsUnlocked && (formState.stage === "B" || formState.stage === "C")
      ? formState.stage === "C"
        ? "final_notice_sent"
        : "follow_up_sent"
      : null;
  const recordLockNote =
    recordContext && !recordFactType && recordContext.unlockDate
      ? `You can send ${recordContext.allowedStage === "A" ? "a follow-up" : "the final reminder"} from ${formatTimelineDate(recordContext.unlockDate)}.`
      : "";
  const recordFactLabel = recordFactType === "final_notice_sent" ? "Final reminder sent" : "Follow-up notice sent";
  const canSaveLedger = Boolean(
    formState.building && formState.issue && !personal && hasSaveAccess && (!recordContext || recordFactType)
  );
  // The box over the send buttons. While it is checked, the first tap on any of them saves the record.
  const offersSaveOnSend = hasSaveAccess && !personal && !recordContext && saveStatus !== "saved";
  const savesOnSend = offersSaveOnSend && addToLedger && isNoticeReady;
  const saveDisabledMessage = !formState.building || !formState.issue
    ? "To save, choose a building and a problem first."
    : !hasSaveAccess
      ? "Add the building key to save."
      : "";
  const canCopyPermalink = shareChecks.names && shareChecks.units && shareChecks.contact;

  const renderDetailField = (fieldKey: IssueFieldKey) => (
    <DetailField
      key={fieldKey}
      fieldKey={fieldKey}
      value={String(formState[fieldKey as keyof FormState] ?? "")}
      onChange={(value) => setFormState((prev) => ({ ...prev, [fieldKey]: value }))}
      onTagClick={(tag) => handleTagClick(fieldKey as keyof FormState, tag)}
    />
  );

  const updateField =
    (key: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value, type } = event.currentTarget;
      const target = event.currentTarget;
      const checkedValue = target instanceof HTMLInputElement && type === "checkbox" ? target.checked : null;
      setFormState((prev) => ({
        ...prev,
        [key]: checkedValue ?? value,
      }));
    };

  const updateSelect =
    (key: keyof FormState) =>
    (value: string | null) => {
      setFormState((prev) => ({
        ...prev,
        [key]: value ?? "",
      }));
    };

  const updateChecked =
    (key: keyof FormState) =>
    (checked: boolean) => {
      setFormState((prev) => ({
        ...prev,
        [key]: checked,
      }));
    };

  const handleTagClick = (fieldKey: keyof FormState, tag: string) => {
    setFormState((prev) => {
      const current = String(prev[fieldKey] ?? "").trim();
      if (!current) {
        return { ...prev, [fieldKey]: tag };
      }
      if (current.toLowerCase().includes(tag.toLowerCase())) {
        return prev;
      }
      return { ...prev, [fieldKey]: `${current}, ${tag}` };
    });
  };

  const issueFields: readonly IssueFieldKey[] =
    issueFieldMap[formState.issue as keyof typeof issueFieldMap] || [];
  const ledgerFingerprint = JSON.stringify([
    formState.building,
    formState.issue,
    formState.stage,
    formState.startDate,
    formState.zone,
    formState.firstMessageDate,
    formState.ticketDate,
    formState.ticketNumber,
    collectIssueDetails(formState, issueFields),
  ]);
  const changedSinceSave =
    saveStatus === "saved" && !recordContext && Boolean(savedFingerprint) && savedFingerprint !== ledgerFingerprint;
  const stageLabel = stages[formState.stage as Stage] || stages.A;

  const selectedZone = zoneOptions.find((option) => option.id === formState.zone);
  const selectedAudience =
    exportAudienceOptions.find((option) => option.id === exportAudience) || exportAudienceOptions[0];
  const selectedExportStatus =
    exportStatusOptions.find((option) => option.id === formState.exportStatus) || exportStatusOptions[0];
  const selectedPortfolio = portfolioOptions.find((option) => option.id === formState.portfolio);


  useEffect(() => {
    if (!formState.autoDates) {
      return;
    }
    const today = new Date();
    const formatted = formatDate(today);
    setFormState((prev) => ({
      ...prev,
      today: prev.today || formatted,
      startDate: prev.startDate || formatted,
      time: prev.time || getCurrentTime(today),
    }));
  }, [formState.autoDates]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const recordId = params.get("record") ?? "";
    if (/^[A-Za-z0-9-]{8,80}$/.test(recordId)) {
      fetch(`/api/submissions/${encodeURIComponent(recordId)}`, { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
        .then((record) => {
          if (!record || typeof record !== "object" || typeof record.building !== "string") {
            throw new Error("invalid record");
          }
          // The server works out the next step from the record's dates and on-time notices.
          const next = record.nextNotice as { stage?: unknown; unlockDate?: unknown } | undefined;
          const stage: Stage = next?.stage === "B" || next?.stage === "C" ? next.stage : "A";
          const unlockDate = typeof next?.unlockDate === "string" ? next.unlockDate : "";
          const details: Record<string, string> = {};
          const formFields = createInitialFormState(new Date());
          Object.entries((record.issueDetails ?? {}) as Record<string, unknown>).forEach(([key, value]) => {
            if (typeof value === "string" && key in formFields) {
              details[key] = value;
            }
          });
          setFormState((prev) => ({
            ...prev,
            ...details,
            building: buildingOptions.some((b) => b.id === record.building) ? record.building : prev.building,
            issue: issueOptions.some((opt) => opt.id === record.issue) ? record.issue : prev.issue,
            startDate: typeof record.startDate === "string" && record.startDate ? record.startDate : prev.startDate,
            zone: typeof record.zone === "string" ? record.zone : prev.zone,
            ticketDate: typeof record.ticketDate === "string" ? record.ticketDate : prev.ticketDate,
            ticketNumber: typeof record.ticketNumber === "string" ? record.ticketNumber : prev.ticketNumber,
            firstMessageDate: getFirstWrittenNoticeDate(record) || prev.firstMessageDate,
            stage,
          }));
          setRecordContext({
            id: recordId,
            url: `/submissions/${encodeURIComponent(recordId)}`,
            startDate: typeof record.startDate === "string" ? record.startDate : "",
            allowedStage: stage,
            unlockDate,
          });
          setSaveLabel("Add to the record");
          openFirst("notice");
        })
        .catch(() => {
          setRecordNote("We couldn't open the saved record, so saving here makes a new one.");
        });
      return;
    }
    const urlBuilding = params.get("building");
    const urlIssue = params.get("issue");
    if (urlBuilding || urlIssue) {
      setFormState((prev) => ({
        ...prev,
        building: urlBuilding && buildingOptions.some((b) => b.id === urlBuilding) ? urlBuilding : prev.building,
        issue: urlIssue && allIssues.some((opt) => opt.id === urlIssue) ? urlIssue : prev.issue,
      }));
      if (urlIssue && allIssues.some((opt) => opt.id === urlIssue)) {
        openFirst("notice");
      }
    }
    // "Write a notice" on the City records page. The address is after "#", so it never reaches the server.
    const address = new URLSearchParams(window.location.hash.slice(1)).get("address")?.trim().slice(0, 80);
    if (address) {
      window.history.replaceState(null, "", window.location.pathname);
      const listed = findListedBuilding(address, buildingOptions);
      setOtherBuilding(!listed);
      setFormState((prev) => ({ ...prev, building: listed ?? address }));
      document.querySelector("#builder")?.scrollIntoView({ block: "start" });
    }
  }, [buildingOptions]);

  const noticeText = useMemo(
    () => buildNoticeText(formState, selectedIssue, undefined, apartment),
    [formState, selectedIssue, apartment]
  );
  const showApartment = canAddApartment(formState, selectedIssue);
  const noticeChoice = useMemo(
    () => (selectedIssue ? chooseNoticeTemplate(formState, selectedIssue) : null),
    [formState, selectedIssue]
  );
  const withheldNote = noticeChoice?.withheld ? getWithheldNoticeNote(formState.language) : null;

  const noticeSubject = useMemo(() => {
    const issueName = formatIssueLabel(selectedIssue?.label || "Maintenance Issue");
    const bldg = formState.building || "Apartment";
    return personal ? `${personal.emailSubject} - ${bldg}` : `Maintenance Notice: ${issueName} - ${bldg}`;
  }, [selectedIssue?.label, personal, formState.building]);

  const noticeEmailHref = useMemo(() => {
    if (!noticeText || !isNoticeReady) return "#";
    return `mailto:?subject=${encodeURIComponent(noticeSubject)}&body=${encodeURIComponent(noticeText)}`;
  }, [noticeSubject, noticeText, isNoticeReady]);

  const noticeSmsHref = useMemo(() => {
    if (!noticeText || !isNoticeReady) return "#";
    return `sms:?&body=${encodeURIComponent(noticeText)}`;
  }, [noticeText, isNoticeReady]);

  const meaningItems = meaningMap[formState.stage as Stage] || meaningMap.A;

  const daysOpen = useMemo(
    () => computeDaysOpen(caseStartDate, formState.today),
    [caseStartDate, formState.today]
  );

  const nextSteps = useMemo(
    () =>
      buildNextSteps({
        startDate: caseStartDate,
        today: formState.today,
        building: formState.building,
        issueLabel: selectedIssue?.label,
        steps: personal?.steps,
      }),
    [caseStartDate, formState.today, formState.building, selectedIssue?.label, personal]
  );

  const visibleNextSteps = useMemo(() => getVisibleUnlockableSteps(nextSteps), [nextSteps]);

  const exportSummary = useMemo(() => {
    const building = formState.building || "Not listed";
    const portfolioLabel = selectedPortfolio?.label || "Not listed";
    const issueLabel = selectedIssue?.label || "Not listed";
    const zoneLabel = selectedZone?.label || "Not listed";
    const statusLabel = selectedExportStatus.label;

    const issueDetails = collectIssueDetails(formState, issueFields);
    const firstNoticeDate = getFirstWrittenNoticeDate({
      stage: formState.stage as Stage,
      reportDate: formState.today,
      firstMessageDate: formState.firstMessageDate,
    });

    return buildExportSummary({
      exportAudience,
      building,
      portfolioLabel,
      issueLabel,
      zoneLabel,
      statusLabel,
      stageLabel,
      startDate: caseStartDate || "Not listed",
      reportDate: formState.today || formatDate(new Date()),
      daysOpen,
      impactCount,
      language: formState.language,
      issueDetails,
      evidence: formState.attachment ? formState.attachment : "None listed",
      ticketDate: formState.ticketDate || undefined,
      ticketNumber: formState.ticketNumber || undefined,
      firstNoticeDate: firstNoticeDate || undefined,
      noticeMilestone: getNoticeMilestone(formState.issue, firstNoticeDate),
    });
  }, [
    formState,
    impactCount,
    issueFields,
    caseStartDate,
    daysOpen,
    selectedIssue?.label,
    stageLabel,
    exportAudience,
    selectedZone?.label,
    selectedPortfolio?.label,
    selectedExportStatus.label,
  ]);

  const handleCopy = async () => {
    if (!noticeText || !isNoticeReady) {
      return;
    }
    try {
      await navigator.clipboard.writeText(noticeText);
    } catch {
      // Some apps open links in a browser that cannot copy. Select the text, so one more tap copies it.
      const selection = window.getSelection();
      if (selection && noticeTextRef.current) {
        selection.selectAllChildren(noticeTextRef.current);
      }
      setNoticeStatusMessage("Your browser didn't allow the copy. The notice is selected: press and hold it, then choose Copy.");
      return;
    }
    saveOnSend();
    setWasSent(true);
    setCopyLabel("Copied");
    setNoticeStatusMessage("Copied. Paste it into your message or the resident portal.");
    scheduleTimeout("copy-label", () => setCopyLabel("Copy"), 1500);
  };

  const handleSummaryCopy = async () => {
    await navigator.clipboard.writeText(exportSummary);
    setSummaryCopyLabel("Copied!");
    setExportStatusMessage("Summary copied.");
    scheduleTimeout("summary-copy-label", () => setSummaryCopyLabel("Copy inspector summary"), 1500);
    scheduleTimeout("export-status", () => setExportStatusMessage(""), 2000);
  };

  const handleSummaryDownload = () => {
    const blob = new Blob([exportSummary], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeBuilding = (formState.building || "building").toLowerCase().replace(/\s+/g, "-");
    anchor.href = url;
    anchor.download = `${safeBuilding}-summary-${formatDate(new Date())}.txt`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setExportStatusMessage("Download started.");
    scheduleTimeout("export-status", () => setExportStatusMessage(""), 2000);
  };

  const uploadPendingPhoto = async (submissionId: string, file: File) => {
    const attempts = (pendingPhotoMeta?.attempts ?? 0) + 1;
    setPendingPhotoMeta({
      name: file.name,
      sizeBytes: file.size,
      state: "uploading",
      attempts,
    });
    const headers: Record<string, string> = {
      "Content-Type": file.type === "image/png" ? "image/png" : "image/jpeg",
    };
    if (normalizedBuildingKey) {
      headers["x-building-key"] = normalizedBuildingKey;
    }
    const response = await fetch(`/api/submissions/${encodeURIComponent(submissionId)}/evidence`, {
      method: "POST",
      headers,
      body: file,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload?.error || "The photo upload stopped. Your report text is still here. Try again or remove the photo.";
      setPendingPhotoMeta({
        name: file.name,
        sizeBytes: file.size,
        state: "failed",
        attempts,
        errorMessage: message,
      });
      throw new Error(message);
    }
    setPendingPhotoMeta({
      name: file.name,
      sizeBytes: file.size,
      state: "uploaded",
      attempts,
    });
    setPendingPhotoFile(null);
    setConfirmSubmitWithoutPhoto(false);
  };

  const handleLedgerSave = async (options?: { skipPendingPhoto?: boolean }) => {
    if (!formState.building || !formState.issue) {
      setSaveStatus("error");
      setSaveError("Choose a building and a problem before you save.");
      return;
    }
    if (!hasSaveAccess) {
      setSaveStatus("error");
      setSaveLabel("Save record");
      setSaveError("Add your building key before you save.");
      return;
    }

    const hasPendingPhoto = hasPendingAttachment(pendingPhotoMeta) && Boolean(pendingPhotoFile);
    const skipPendingPhoto = options?.skipPendingPhoto === true;
    if (hasPendingPhoto && !skipPendingPhoto && !photoSafetyChecked) {
      setSaveStatus("error");
      setSaveError("Check the photo safety box before uploading, or choose to save without the photo.");
      return;
    }
    if (hasPendingPhoto && skipPendingPhoto && !canSubmitWithoutPendingAttachment(pendingPhotoMeta, confirmSubmitWithoutPhoto)) {
      setSaveStatus("error");
      setSaveError("Confirm that you want to save the report without the pending photo.");
      return;
    }

    if (recordContext) {
      if (!recordFactType) {
        setSaveStatus("error");
        setSaveError("Choose the follow-up or the final reminder to add it to the record.");
        return;
      }
      setSaveStatus("saving");
      setSaveError("");
      setSaveLabel("Saving...");
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (normalizedBuildingKey) {
          headers["x-building-key"] = normalizedBuildingKey;
        }
        const response = await fetch(`/api/submissions/${encodeURIComponent(recordContext.id)}/events`, {
          method: "POST",
          headers,
          // The Email and Text buttons switch to another app. keepalive lets the save finish.
          keepalive: true,
          body: JSON.stringify({ type: recordFactType, date: formState.today }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload?.error || "We couldn't add this to the record. Try again.");
        }
        setSubmissionUrl(recordContext.url);
        setSaveStatus("saved");
        setSaveLabel("Added to the record");
      } catch (error) {
        setSaveStatus("error");
        setSaveLabel("Add to the record");
        setSaveError(error instanceof Error ? error.message : "We couldn't add this to the record. Try again.");
      }
      return;
    }

    setSaveStatus("saving");
    setSaveError("");
    setSaveWarnings([]);
    setSaveLabel("Saving...");

    const issueDetails = Object.fromEntries(
      collectIssueDetails(formState, issueFields).map((detail) => [detail.key, detail.value])
    );

    try {
      let targetSubmissionId = savedSubmissionId;
      if (!targetSubmissionId) {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (normalizedBuildingKey) {
          headers["x-building-key"] = normalizedBuildingKey;
        }
        const response = await fetch("/api/submissions", {
          method: "POST",
          headers,
          // The Email and Text buttons switch to another app. keepalive lets the save finish.
          keepalive: true,
          body: JSON.stringify({
            building: formState.building,
            issue: formState.issue,
            stage: formState.stage,
            language: formState.language,
            portfolio: formState.portfolio,
            startDate: formState.startDate,
            reportDate: formState.today,
            reportCount: impactCount,
            simpleEnglish: formState.simpleEnglish,
            zone: formState.zone,
            firstMessageDate: formState.firstMessageDate,
            ticketDate: formState.ticketDate,
            ticketNumber: formState.ticketNumber,
            issueDetails,
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const details = Array.isArray(payload?.details)
            ? payload.details.filter((item: unknown): item is string => typeof item === "string")
            : [];
          const detailText = details.length > 0 ? ` ${details.join(" ")}` : "";
          throw new Error(`${payload?.error || "We couldn't save this record. Try again."}${detailText}`);
        }

        targetSubmissionId = typeof payload.id === "string" ? payload.id : "";
        setSavedSubmissionId(targetSubmissionId);
        setSubmissionUrl(payload.url || "");
        setSavedFingerprint(ledgerFingerprint);
        setShareChecks({ names: false, units: false, contact: false });
        setSaveWarnings(Array.isArray(payload?.warnings) ? payload.warnings.filter((item: unknown): item is string => typeof item === "string") : []);
      }

      if (hasPendingPhoto && !skipPendingPhoto && pendingPhotoFile && targetSubmissionId) {
        await uploadPendingPhoto(targetSubmissionId, pendingPhotoFile);
      }

      setSaveStatus("saved");
      setSaveLabel("Saved");
    } catch (error) {
      setSaveStatus("error");
      setSaveLabel(savedSubmissionId ? "Retry photo upload" : "Save record");
      setSaveError(error instanceof Error ? error.message : "We couldn't save this record. Try again.");
    }
  };

  // Copy, Email, and Text also save, unless the resident turned that off. One save per notice.
  const saveOnSend = () => {
    // A follow-up fact says the notice was sent. Copying it or opening the email or text app does
    // not send it, so in record mode the resident taps "I sent it" instead (see the quick banner).
    if (recordContext || !addToLedger || !canSaveLedger || saveStatus === "saving" || saveStatus === "saved") {
      return;
    }
    void handleLedgerSave();
  };

  const handleSendLink = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isNoticeReady) {
      event.preventDefault();
      return;
    }
    saveOnSend();
    setWasSent(true);
    setNoticeStatusMessage("It isn't sent until you press send in your app. If no app opened, tap Copy and paste the notice.");
  };

  const handleCopyLink = async () => {
    if (!submissionUrl) {
      return;
    }
    await navigator.clipboard.writeText(`${window.location.origin}${submissionUrl}`);
    setLinkCopyLabel("Copied record link");
    setLinkStatusMessage("Record link copied.");
    scheduleTimeout("link-copy-label", () => setLinkCopyLabel("Copy record link"), 1500);
    scheduleTimeout("link-status", () => setLinkStatusMessage(""), 2000);
  };

  const handleBuildingKeyInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    setBuildingKey(event.currentTarget.value);
  };

  const handleReset = () => {
    const confirmed = window.confirm("Clear this form and start over?");
    if (!confirmed) {
      return;
    }
    setFormState(createInitialFormState(new Date(), defaultBuilding));
    setOtherBuilding(buildingOptions.length === 0);
    setApartment("");
    setShowStartDate(false);
    setWasSent(false);
    setView("pick");
    setCopyLabel("Copy");
    setSummaryCopyLabel("Copy inspector summary");
    setSaveLabel("Save record");
    setSaveStatus("idle");
    setSaveError("");
    setSaveWarnings([]);
    setSavedSubmissionId("");
    setSubmissionUrl("");
    setPendingPhotoFile(null);
    setPendingPhotoMeta(null);
    setPhotoSafetyChecked(false);
    setConfirmSubmitWithoutPhoto(false);
    setLinkCopyLabel("Copy record link");
    setNoticeStatusMessage("");
    setExportStatusMessage("");
    setLinkStatusMessage("");
    setShareChecks({ names: false, units: false, contact: false });
    setRepeatLabel("Copy again with today's date");
    setExportAudience("inspector");
    setAddToLedger(true);
    setSavedFingerprint("");
    setRecordContext(null);
    setRecordNote("");
    if (window.location.search.includes("record=")) {
      window.history.replaceState(null, "", `${window.location.pathname}#builder`);
    }
  };

  const handleRepeatNotice = async () => {
    if (!noticeText || !isNoticeReady) {
      return;
    }
    const today = formatDate(new Date());
    const nextState = {
      ...formState,
      today,
    };
    const repeatedText = buildNoticeText(nextState, selectedIssue, undefined, apartment);
    await navigator.clipboard.writeText(repeatedText);
    setFormState(nextState);
    setRepeatLabel("Copied with today's date");
    setNoticeStatusMessage("Notice copied with today's date.");
    scheduleTimeout("repeat-label", () => setRepeatLabel("Copy again with today's date"), 1600);
    scheduleTimeout("notice-status", () => setNoticeStatusMessage(""), 2000);
  };

  const daysAgoDate = (daysAgo: number) => {
    const target = new Date();
    target.setDate(target.getDate() - daysAgo);
    return formatDate(target);
  };

  const quickStartDays = [
    { days: 0, label: "Today" },
    { days: 1, label: "Yesterday" },
    { days: 3, label: "3 days ago" },
    { days: 7, label: "1 week ago" },
  ];
  const isQuickStartDate = quickStartDays.some(({ days }) => formState.startDate === daysAgoDate(days));

  const handleQuickStartDate = (daysAgo: number) => {
    setFormState((prev) => ({
      ...prev,
      startDate: daysAgoDate(daysAgo),
    }));
  };

  // The same details that are saved, so the list never shows a field from another problem.
  const detailSummaryItems = collectIssueDetails(formState, issueFields);

  const privacyStatus = useMemo(() => {
    const fieldsToScan = [
      formState.building,
      formState.location,
      formState.issueDescription,
      ...detailFieldKeys.map((key) => formState[key]),
    ];
    const flags = fieldsToScan.flatMap((value) => detectSensitiveContent(String(value || "")));
    const hasUnitHint = flags.includes("unit");
    const hasContactHint = flags.includes("email") || flags.includes("phone");

    return {
      hasUnitHint,
      hasContactHint,
      hasEvidenceNote: Boolean(formState.attachment.trim()),
    };
  }, [formState]);

  const savedMetaItems = [
    selectedPortfolio?.label ? { label: "Management company", value: selectedPortfolio.label } : null,
    selectedZone?.label ? { label: "Zone", value: selectedZone.label } : null,
    formState.ticketDate ? { label: "311 ticket date", value: formState.ticketDate } : null,
    formState.ticketNumber ? { label: "311 ticket number", value: formState.ticketNumber } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const timelineEntries = useMemo(
    () =>
      getSubmissionTimelineEntries({
        startDate: caseStartDate,
        startLabel: personal?.dateLabel,
        reportDate: formState.today,
        firstMessageDate: formState.firstMessageDate,
        ticketDate: formState.ticketDate,
        stage: formState.stage as Stage,
        issue: formState.issue,
      }),
    [
      formState.firstMessageDate,
      formState.issue,
      caseStartDate,
      personal,
      formState.stage,
      formState.ticketDate,
      formState.today,
    ]
  );

  // Before saving, the builder's timeline is a preview. The notice has not gone out yet.
  const previewTimelineEntries = useMemo(
    () =>
      saveStatus === "saved"
        ? timelineEntries
        : timelineEntries.map((entry) =>
            entry.date === formState.today && sentLabels.has(entry.label)
              ? { ...entry, label: `${entry.label}, if you send it today` }
              : entry
          ),
    [formState.today, saveStatus, timelineEntries]
  );

  const issueGuidance = getIssueGuidance(formState.issue);
  const guidanceScript = issueGuidance ? buildGuidanceScript(issueGuidance.script, formState) : "";
  const ruleCards = useMemo(
    () => collectRuleCards(formState.issue, formState.today),
    [formState.issue, formState.today]
  );

  // When to write again if nothing changes. For a first notice it counts from today, when the notice goes out.
  const nextStep =
    formState.stage !== "A"
      ? undefined
      : personal?.dateField === "moveOutDate"
        ? nextSteps.find((step) => !step.unlocked && step.reminderDate)
        : buildNextSteps({
            startDate: formState.today,
            today: formState.today,
            building: formState.building,
            issueLabel: selectedIssue?.label,
            steps: personal?.steps,
          }).find((step) => !step.unlocked);
  const languages = getAvailableLanguages(formState, selectedIssue);

  const chooseProblem = (issueId: string) => {
    setFormState((prev) => ({ ...prev, issue: issueId }));
    if (issueId !== formState.issue) {
      setWasSent(false);
    }
    showView("notice");
  };

  const goToNextQuestion = () => {
    const target = formState.building.trim()
      ? nextQuestion ? `#notice-${nextQuestion.field}` : "#notice-ready-title"
      : "#other-building-notice";
    const field = document.querySelector<HTMLElement>(target);
    (field?.closest(".notice-question") ?? field)?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  };

  const moreActions = (
    <details className="more-actions">
      <summary>More actions</summary>
      <button className="link-button" type="button" onClick={handleRepeatNotice} disabled={!isNoticeReady}>
        {repeatLabel}
      </button>
      <button className="link-button danger-link" type="button" onClick={handleReset}>
        Clear form and start over
      </button>
    </details>
  );

  const otherBuildingField = (id: string) => (
    <div className="notice-question">
      <label htmlFor={id}>What is your building's address?</label>
      <Input
        id={id}
        className="input"
        type="text"
        value={formState.building}
        onChange={(event) => {
          const { value } = event.currentTarget;
          setFormState((prev) => ({ ...prev, building: value }));
        }}
        placeholder="1435 W Albion Ave"
        maxLength={80}
        autoComplete="off"
        aria-describedby={`${id}-note`}
      />
      <p className="helper" id={`${id}-note`}>
        This goes in your notice. We don't save it.
      </p>
    </div>
  );

  const backButton = (
    <button type="button" className="button button-secondary button-compact builder-back" onClick={backToNotice}>
      ← Back to your notice
    </button>
  );

  const moreRows: Array<{ view: BuilderView; name: string; note: string }> = [
    {
      view: "dates",
      name: "Already wrote to them?",
      note: "Make this a follow-up, or change the dates and the wording.",
    },
    { view: "facts", name: "Add facts", note: "Details, a photo note, or a line from your lease." },
    {
      view: "save",
      name: personal || otherBuilding ? "Make a summary" : "Save it or make a summary",
      note: personal || otherBuilding ? "For an inspector or legal aid." : "For your neighbors, an inspector, or legal aid.",
    },
    { view: "next", name: "What happens next", note: "When to follow up, what to tell 311, and who can help." },
  ];

  return (
    <div className="notice-builder-container">
      <section className="panel builder" id="builder" aria-labelledby="builder-title">
        {view === "pick" && (
          <>
            <h2 id="builder-title" tabIndex={-1}>What is the problem?</h2>
            <div className="builder-building">
              <span aria-hidden="true">Building</span>
              <SelectField
                value={otherBuilding ? otherBuildingId : formState.building || null}
                onValueChange={(value) => {
                  setOtherBuilding(value === otherBuildingId);
                  setFormState((prev) => ({
                    ...prev,
                    building: value === otherBuildingId ? "" : value ?? "",
                    portfolio: value ? "main" : prev.portfolio,
                  }));
                }}
                options={buildingSelectOptions}
                ariaLabel="Building"
                placeholder="Select building"
                required
              />
            </div>
            {otherBuilding && otherBuildingField("other-building")}
            <ul className="issue-grid">
              {allIssues.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    className="issue-option-card"
                    data-issue={option.id}
                    aria-current={formState.issue === option.id ? "true" : undefined}
                    onClick={() => chooseProblem(option.id)}
                  >
                    <span className="issue-icon" aria-hidden="true">{issueIcons[option.id]}</span>
                    <span className="issue-label">{problemTileLabels[option.id] ?? formatIssueLabel(option.label)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Enter in a field must not submit this form. A submit reloads the page and loses the draft. */}
        {view !== "pick" && (
        <form className="form-grid" onSubmit={(event) => event.preventDefault()}>
          {view === "notice" && (
            <>
              <div className="basics-summary" data-issue={formState.issue}>
                <span className="issue-icon" aria-hidden="true">{issueIcons[formState.issue]}</span>
                <div className="basics-summary-text">
                  <h2 id="builder-title" tabIndex={-1}>{formatIssueLabel(selectedIssue?.label || "")}</h2>
                  <span>{formState.building.trim() || "Add your building's address below"}</span>
                </div>
                {recordContext ? (
                  // A record's notice keeps the record's building and problem. A different
                  // problem is a new notice.
                  <a className="link-button" href="/#builder">New notice</a>
                ) : (
                  <button
                    type="button"
                    className="link-button"
                    aria-label="Change the building or the problem"
                    onClick={() => showView("pick")}
                  >
                    Change
                  </button>
                )}
              </div>

              {/* Someone who is locked out needs the phone numbers before anything else. */}
              {formState.issue === "lockout" && (
                <>
                  <button type="button" className="link-button skip-to-notice" onClick={goToNextQuestion}>
                    Already called? Go to the notice
                  </button>
                  <LockoutHelpCard />
                </>
              )}

              <div className="notice-questions">
                {otherBuilding && otherBuildingField("other-building-notice")}
                {showApartment && (
                  <div className="notice-question">
                    <div className="apartment-row">
                      <label htmlFor="notice-apartment">Apartment (optional)</label>
                      <Input
                        id="notice-apartment"
                        className="input"
                        type="text"
                        value={apartment}
                        onChange={(event) => setApartment(event.currentTarget.value)}
                        placeholder="3B"
                        maxLength={apartmentLimit}
                        autoComplete="off"
                        spellCheck={false}
                        aria-describedby="notice-apartment-note"
                      />
                    </div>
                    <p className="helper" id="notice-apartment-note">
                      This goes in your notice. We don't save it.
                    </p>
                  </div>
                )}
                {!personal && (
                  <div className="notice-question" role="group" aria-label="When did this problem start?">
                    <span className="question-label" aria-hidden="true">When did this problem start?</span>
                    <div className="fact-tag-row">
                      {quickStartDays.map(({ days, label }) => {
                        const isChosen = !showStartDate && formState.startDate === daysAgoDate(days);
                        return (
                          <button
                            key={days}
                            type="button"
                            className={`fact-tag ${isChosen ? "fact-tag-included" : ""}`}
                            aria-pressed={isChosen}
                            onClick={() => {
                              setShowStartDate(false);
                              handleQuickStartDate(days);
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        className={`fact-tag ${showStartDate || !isQuickStartDate ? "fact-tag-included" : ""}`}
                        aria-pressed={showStartDate || !isQuickStartDate}
                        onClick={() => setShowStartDate(true)}
                      >
                        Another day
                      </button>
                    </div>
                    {(showStartDate || !isQuickStartDate) && (
                      <Input
                        className="input"
                        type="date"
                        aria-label="Day the problem started"
                        value={formState.startDate}
                        max={formatDate(new Date())}
                        onChange={updateField("startDate")}
                      />
                    )}
                  </div>
                )}
                <NoticeQuestions
                  idPrefix="notice"
                  questions={noticeQuestions}
                  state={formState}
                  onChange={setFormState}
                  onTagClick={handleTagClick}
                />
              </div>

              {formState.issue === "deposit" && (
                <DepositDates moveOutDate={formState.moveOutDate} />
              )}

              {/* A language button shows only when this notice has a reviewed translation (AGENTS.md §14). */}
              {languages.length > 0 && (
                <div className="notice-question" role="group" aria-label="Notice language">
                  <span className="question-label" aria-hidden="true">Notice language</span>
                  <div className="fact-tag-row">
                    {[{ id: "en", label: "English" }, ...languageOptions.filter(({ id }) => languages.includes(id))].map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        lang={id}
                        className={`fact-tag ${formState.language === id ? "fact-tag-included" : ""}`}
                        aria-pressed={formState.language === id}
                        onClick={() => setFormState((prev) => ({ ...prev, language: id }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <section className="notice-ready" aria-labelledby="notice-ready-title">
                <h3 id="notice-ready-title" role="status" aria-live="polite">
                  {!isNoticeReady
                    ? "Your notice so far"
                    : recordContext && formState.stage === "C"
                      ? "Final reminder ready to send"
                      : recordContext && formState.stage === "B"
                        ? "Follow-up ready to send"
                        : "Your notice is ready"}
                </h3>
                <WithheldNoticeNote note={withheldNote} />
                {shouldAutoLoadPreviews(lightweightMode, previewsRequested) ? (
                  <pre className="output-notice" ref={noticeTextRef}>{markBlanks(noticeText.trim())}</pre>
                ) : (
                  <Button
                    className="button button-secondary button-compact"
                    type="button"
                    onClick={() => setPreviewsRequested(true)}
                  >
                    Show the notice
                  </Button>
                )}
                {/* Above the buttons, because Text, Email, and Copy save the record too when it is checked. */}
                {offersSaveOnSend && (
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={addToLedger}
                      onChange={(event) => setAddToLedger(event.currentTarget.checked)}
                    />
                    Also save it for neighbors with the key
                  </label>
                )}
                {isNoticeReady ? (
                  <div className="send-actions" role="group" aria-label="Send your notice">
                    <a className="button" href={noticeSmsHref} onClick={handleSendLink}>Open as text</a>
                    <a className="button" href={noticeEmailHref} onClick={handleSendLink}>Open as email</a>
                    <Button className="button button-secondary" type="button" onClick={handleCopy}>{copyLabel}</Button>
                  </div>
                ) : (
                  <Button className="button" type="button" onClick={goToNextQuestion}>
                    {!formState.building.trim() ? "Add your building's address" : nextQuestion ? `Answer: ${nextQuestion.question}` : "Answer the questions above"}
                  </Button>
                )}
                <p className="helper" role="status" aria-live="polite">
                  {noticeStatusMessage || (isNoticeReady ? "Your own text or email app opens with the notice filled in. Nothing is sent until you press send." : "")}
                </p>
                {sendTo && (
                  <div className="send-to" role="note" aria-label="Where to send it">
                    <p className="helper"><strong>Send it to</strong> (saved by a steward on {formatTimelineDate(sendTo.updatedAt)}. Check it against your lease.)</p>
                    <ul className="send-to-list">
                      {sendTo.lines.map((line) => (
                        <li key={line.label}>
                          <span>{line.label}:</span> {line.value}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {personal && (
                  <p className="helper">
                    This notice isn't saved to your building's record, so neighbors won't see it. Keep your own copy.
                  </p>
                )}
                {savesOnSend && (
                  <p className="helper">
                    All three buttons save the problem, the dates, and the facts you added to your building's record. Your name and apartment aren't saved.
                  </p>
                )}
                {recordLockNote && saveStatus !== "saved" && <p className="helper">{recordLockNote}</p>}
                {hasSaveAccess && recordContext && recordFactType && saveStatus !== "saved" && (
                  <div className="quick-save-option">
                    <p className="helper">After you send it, tap the button below.</p>
                    <Button
                      className="button button-compact"
                      type="button"
                      onClick={() => void handleLedgerSave()}
                      disabled={!isNoticeReady || saveStatus === "saving"}
                    >
                      I sent it. Add “{recordFactLabel}” to the record
                    </Button>
                  </div>
                )}
                {saveStatus === "saving" && <p className="helper" role="status">Saving…</p>}
                {saveStatus === "saved" && submissionUrl && (
                  <p className="helper" role="status">
                    {recordContext
                      ? `Added “${recordFactLabel}” to the record.`
                      : changedSinceSave
                        ? "You've changed the notice since you saved it. The saved record still has the first version."
                        : "Saved to your building's record."}{" "}
                    <a href={submissionUrl}>Open the record</a>
                    {!recordContext && ". If you didn't mean to save it, a steward can archive it."}
                  </p>
                )}
                {saveStatus === "error" && saveError && (
                  <p className="submission-error" role="alert">{saveError} You can still send your notice.</p>
                )}
                {recordNote && <p className="helper" role="status">{recordNote}</p>}
                {recordContext && (
                  <p className="helper">
                    For the <a href={recordContext.url}>saved record</a>
                    {recordContext.startDate ? ` that started ${formatTimelineDate(recordContext.startDate)}` : ""}, with the
                    dates already filled in.
                  </p>
                )}
              </section>

              {wasSent && (
                <section className="after-send" aria-labelledby="after-send-title">
                  <h3 id="after-send-title">After you send it</h3>
                  <p>
                    Take a screenshot, so you have the words and the date.
                    {nextStep && ` If nothing has changed by ${formatTimelineDate(nextStep.reminderDate)}, come back and send a follow-up.`}
                  </p>
                  {nextStep?.calendarLink && (
                    <a className="button button-secondary button-compact" href={nextStep.calendarLink} target="_blank" rel="noreferrer">
                      Remind me in Google Calendar
                    </a>
                  )}
                </section>
              )}

              {formState.issue === "heat" && (
                <p className="helper heat-rule" role="note">
                  <strong>Chicago heat rule ({heatSeasonLabel}):</strong>{" "}
                  {isInHeatSeason(formState.today || undefined) ? "It's heat season now." : "It's not heat season now."}{" "}
                  {heatMinimumLines.join(" ")}
                </p>
              )}
              {formState.issue === "deposit" && (
                <DepositGuideCard today={formState.today} tips={personal?.tips ?? []} />
              )}

              <section aria-labelledby="notice-more-title">
                <h3 id="notice-more-title">Change it or add to it</h3>
                <ul className="tool-list builder-more">
                  {moreRows.map((row) => (
                    <li key={row.view}>
                      <button type="button" onClick={() => showView(row.view)}>
                        <span className="tool-name">{row.name}</span>
                        <span className="tool-note">{row.note}</span>
                        <svg className="tool-arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                          <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="square" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <details className="helper-card">
                <summary>What does this notice say?</summary>
                <div className="helper-card-body">
                  <ul className="helper-list">
                    {meaningItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </details>
              <details className="helper-card">
                <summary>Slow connection or shared phone?</summary>
                <div className="helper-card-body">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={lightweightMode}
                      onChange={(event) => {
                        const next = event.currentTarget.checked;
                        setLightweightMode(next);
                        setPreviewsRequested(!next);
                      }}
                    />
                    Lightweight mode (skip optional previews until you ask)
                  </label>
                  <p>{SHARED_DEVICE_MEMORY_NOTE}</p>
                  <p>“Quick exit” opens Google and removes the building key from this phone.</p>
                </div>
              </details>
            </>
          )}

          {view === "dates" && (
            <>
              {backButton}
              <h2 id="builder-title" tabIndex={-1}>Follow-up, dates, and wording</h2>
              <fieldset className="stage-selector">
                <legend>Which notice is this?</legend>
                <RadioGroup.Root
                  className="stage-options"
                  aria-label="Which notice is this?"
                  value={formState.stage}
                  onValueChange={(value) => {
                    if (typeof value === "string") {
                      setFormState((prev) => ({ ...prev, stage: value as Stage }));
                    }
                  }}
                >
                  {stageOptions.map((option) => (
                    <RadioGroup.Item
                      key={option.id}
                      value={option.id}
                      render={<div />}
                      className={`preset-card ${formState.stage === option.id ? "active" : ""}`}
                    >
                      <span className="preset-radio" aria-hidden="true">
                        <span className="preset-radio-outer">
                          <span className="preset-radio-indicator" />
                        </span>
                      </span>
                      <div>
                        <p className="preset-title">{option.label}</p>
                        <p className="helper">{option.description}</p>
                      </div>
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
              </fieldset>
              <div className="form-section">
                <div className="form-section-header">
                  <h3>Wording</h3>
                </div>
                <label>
                  Language
                  <SelectField
                    value={formState.language}
                    onValueChange={updateSelect("language")}
                    options={languageOptions}
                    ariaLabel="Language"
                    placeholder="Select language"
                    required
                  />
                </label>
                <WithheldNoticeNote note={withheldNote} />

                <div className="checkbox-row">
                  <label className="checkbox-label">
                    <Checkbox.Root
                      checked={formState.simpleEnglish}
                      onCheckedChange={updateChecked("simpleEnglish")}
                      className="checkbox-root"
                    >
                      <Checkbox.Indicator className="checkbox-indicator">✓</Checkbox.Indicator>
                    </Checkbox.Root>
                    Very simple English
                  </label>
                  <label className="checkbox-label">
                    <Switch.Root
                      checked={formState.autoDates}
                      onCheckedChange={updateChecked("autoDates")}
                      className="switch-root"
                    >
                      <Switch.Thumb className="switch-thumb" />
                    </Switch.Root>
                    Include dates automatically
                  </label>
                </div>
              </div>


              <div className="form-section">
                <div className="form-section-header">
                  <h3>Dates</h3>
                  <p className="helper">Make sure these are right.</p>
                </div>
                {personal ? (
                  <label>
                    {personal.dateLabel}
                    <Input
                      className="input"
                      type="date"
                      value={formState[personal.dateField]}
                      onChange={updateField(personal.dateField)}
                    />
                  </label>
                ) : (
                <label>
                  Start date
                  <Input
                    className="input"
                    type="date"
                    value={formState.startDate}
                    onChange={updateField("startDate")}
                  />
                  <div className="fact-tags" aria-label="Quick start date choices">
                    <p className="helper">Or choose:</p>
                    <div className="fact-tag-row">
                      <button
                        type="button"
                        className={`fact-tag ${formState.startDate === formatDate(new Date()) ? "fact-tag-included" : ""}`}
                        onClick={() => handleQuickStartDate(0)}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        className="fact-tag"
                        onClick={() => handleQuickStartDate(1)}
                      >
                        Yesterday
                      </button>
                      <button
                        type="button"
                        className="fact-tag"
                        onClick={() => handleQuickStartDate(3)}
                      >
                        3 days ago
                      </button>
                      <button
                        type="button"
                        className="fact-tag"
                        onClick={() => handleQuickStartDate(7)}
                      >
                        1 week ago
                      </button>
                      <button
                        type="button"
                        className="fact-tag"
                        onClick={() => handleQuickStartDate(14)}
                      >
                        2 weeks ago
                      </button>
                    </div>
                  </div>
                </label>
                )}

                {(formState.stage === "B" || formState.stage === "C") && (
                  <label>
                    First message date (for follow-ups)
                    <Input
                      className="input"
                      type="date"
                      value={formState.firstMessageDate}
                      onChange={updateField("firstMessageDate")}
                    />
                  </label>
                )}

                <label>
                  Today
                  <Input
                    className="input"
                    type="date"
                    value={formState.today}
                    onChange={updateField("today")}
                    disabled={formState.autoDates}
                  />
                </label>
              </div>
              {backButton}
            </>
          )}

          {view === "facts" && (
            <>
              {backButton}
              <h2 id="builder-title" tabIndex={-1}>Add facts</h2>
              {!personal && (
              <label>
                Where in the building (optional)
                <SelectField
                  value={formState.zone || null}
                  onValueChange={updateSelect("zone")}
                  options={zoneOptions}
                  ariaLabel="Where in the building"
                  placeholder="Choose an area"
                />
                <p className="helper">Just the general area, not your unit number.</p>
              </label>
              )}
              <p className="helper">
                {isNoticeReady ? "This part is optional. " : ""}
                {evidenceSafetySummary}
              </p>
              {issueFields.length === 0 && (
                <p className="helper">Choose a problem first.</p>
              )}
              {issueFields.length > 0 && (
                <>
                  <div className="form-section">
                    <div className="form-section-header">
                      <h3>Issue facts</h3>
                      <p className="helper">Keep these short.</p>
                    </div>
                    {issueFields.filter((fieldKey) => fieldKey !== "attachment").length > 0 ? (
                      issueFields.filter((fieldKey) => fieldKey !== "attachment").map((fieldKey) =>
                        renderDetailField(fieldKey as keyof typeof fieldDefinitions)
                      )
                    ) : (
                      <p className="helper">Nothing else is needed for this problem.</p>
                    )}
                  </div>
                  <div className="form-section">
                    <div className="form-section-header">
                      <h3>Your lease</h3>
                      <p className="helper">
                        If your lease covers this problem, you can quote it. Copy the section number and the exact words, and make sure they're from the same part.
                      </p>
                    </div>
                    <label>
                      Section number
                      <input
                        className="input"
                        type="text"
                        inputMode="text"
                        maxLength={12}
                        value={formState.leaseSection}
                        onChange={(event) => setFormState((prev) => ({ ...prev, leaseSection: event.target.value }))}
                        placeholder="7"
                      />
                    </label>
                    <label>
                      The exact words
                      <textarea
                        className="input"
                        rows={3}
                        maxLength={leaseQuoteLimit}
                        value={formState.leaseQuote}
                        onChange={(event) => setFormState((prev) => ({ ...prev, leaseQuote: event.target.value }))}
                        placeholder="Copy one or two sentences from your lease."
                      />
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formState.leaseChecked}
                        onChange={(event) => setFormState((prev) => ({ ...prev, leaseChecked: event.target.checked }))}
                      />
                      The section number and the words come from the same part of my lease.
                    </label>
                    {formState.leaseSection.trim() && formState.leaseQuote.trim() && !formState.leaseChecked && (
                      <p className="helper" role="status">Check the box to add the quote to your notice.</p>
                    )}
                    {rentCreditIssues.has(formState.issue) && (
                      <p className="helper-card helper-note" role="note">
                        Paying less rent can lead to an eviction case. Talk to a tenant group or legal aid before you pay less.
                      </p>
                    )}
                  </div>
                  {issueFields.filter((fieldKey) => fieldKey === "attachment").length > 0 && (
                    <div className="form-section">
                      <div className="form-section-header">
                        <h3>Evidence note</h3>
                      </div>
                      {issueFields
                        .filter((fieldKey) => fieldKey === "attachment")
                        .map((fieldKey) => renderDetailField(fieldKey as keyof typeof fieldDefinitions))}
                    </div>
                  )}
                </>
              )}
              {backButton}
            </>
          )}

          {view === "save" && (
            <>
              {backButton}
              <h2 id="builder-title" tabIndex={-1}>{personal || otherBuilding ? "Make a summary" : "Save it or make a summary"}</h2>
              <div className="export-block">
                {personal || otherBuilding ? (
                  <div className="submission-block">
                    <div>
                      <h3>Keep your own copy</h3>
                      <p className="helper">
                        {personal
                          ? "This notice isn't saved on this site, because a record could show neighbors who it's about. Take a screenshot, or email it to yourself too."
                          : "This building has no shared record on Tenant Tools, so this notice isn't saved here. Take a screenshot, or email it to yourself too."}
                      </p>
                    </div>
                    {moreActions}
                  </div>
                ) : (
                <div className="submission-block">
                  <div>
                    <h3>Save to your building's record (optional)</h3>
                    <p className="helper">
                      Neighbors with the building key will see this problem and can tap “Me too”. Nothing goes to management, and your name and apartment are never saved.
                    </p>
                    {hasResidentSession ? (
                      <ResidentSessionNote />
                    ) : (
                      <>
                        <p className="helper">
                          Get the building key from a neighbor or steward, and keep it private. You don't need it to send the notice.
                        </p>
                        <label>
                          Building key
                          <Input
                            className="input"
                            type="password"
                            value={buildingKey}
                            onChange={handleBuildingKeyInput}
                            placeholder="Paste the building key"
                            autoComplete="off"
                            spellCheck={false}
                          />
                        </label>
                      </>
                    )}
                    {saveDisabledMessage && hasSaveAccess ? (
                      <p className="helper">{saveDisabledMessage}</p>
                    ) : null}
                  </div>
                  {submissionUrl && (
<div className="share-checklist-inline" aria-label="Privacy checks before sharing">
                    <p className="helper">Read the record once more before you share its link.</p>
                    <label className="checkbox-label">
                      <Checkbox.Root
                        checked={shareChecks.names}
                        onCheckedChange={(checked) => setShareChecks((prev) => ({ ...prev, names: checked === true }))}
                        className="checkbox-root"
                      >
                        <Checkbox.Indicator className="checkbox-indicator">✓</Checkbox.Indicator>
                      </Checkbox.Root>
                      I removed names.
                    </label>
                    <label className="checkbox-label">
                      <Checkbox.Root
                        checked={shareChecks.units}
                        onCheckedChange={(checked) => setShareChecks((prev) => ({ ...prev, units: checked === true }))}
                        className="checkbox-root"
                      >
                        <Checkbox.Indicator className="checkbox-indicator">✓</Checkbox.Indicator>
                      </Checkbox.Root>
                      I removed unit numbers.
                    </label>
                    <label className="checkbox-label">
                      <Checkbox.Root
                        checked={shareChecks.contact}
                        onCheckedChange={(checked) => setShareChecks((prev) => ({ ...prev, contact: checked === true }))}
                        className="checkbox-root"
                      >
                        <Checkbox.Indicator className="checkbox-indicator">✓</Checkbox.Indicator>
                      </Checkbox.Root>
                      I removed phone numbers and email addresses.
                    </label>
                    <p className="helper" role="status" aria-live="polite">
                      {canCopyPermalink ? "All checked. You can copy the record link." : "Check all three boxes to copy the record link."}
                    </p>
                  </div>
)}
                      {hasSaveAccess && (
                      <>
                  <div className="helper-card" aria-label="Optional photo attachment">
                    <label>
                      Add a photo for residents with the key to see (optional, JPEG or PNG up to 5 MB)
                      <input
                        className="input"
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0] ?? null;
                          setPendingPhotoFile(file);
                          setConfirmSubmitWithoutPhoto(false);
                          setPendingPhotoMeta(
                            file
                              ? {
                                  name: file.name,
                                  sizeBytes: file.size,
                                  state: "selected",
                                  attempts: 0,
                                }
                              : null
                          );
                        }}
                      />
                    </label>
                    {pendingPhotoMeta && (
                      <>
                        <p className="helper" role="status" aria-live="polite">
                          {pendingPhotoMeta.name} ({formatAttachmentSize(pendingPhotoMeta.sizeBytes)}) — {describeAttachmentState(pendingPhotoMeta)}
                        </p>
                        <label className="checkbox-label">
                          <input
                            type="checkbox"
                            checked={photoSafetyChecked}
                            onChange={(event) => setPhotoSafetyChecked(event.currentTarget.checked)}
                          />
                          I checked the photo. It has no faces, names, mail labels, unit numbers, or leases.
                        </label>
                        <div className="share-actions">
                          {pendingPhotoMeta.state === "failed" && (
                            <Button
                              className="button button-secondary button-compact"
                              type="button"
                              onClick={() => void handleLedgerSave()}
                              disabled={saveStatus === "saving"}
                            >
                              Retry photo upload
                            </Button>
                          )}
                          <Button
                            className="button button-secondary button-compact"
                            type="button"
                            onClick={() => {
                              setPendingPhotoFile(null);
                              setPendingPhotoMeta(null);
                              setConfirmSubmitWithoutPhoto(false);
                              setSaveError("");
                              if (savedSubmissionId) {
                                setSaveStatus("saved");
                                setSaveLabel("Saved");
                              }
                            }}
                            disabled={saveStatus === "saving"}
                          >
                            Remove photo
                          </Button>
                        </div>
                        {hasPendingAttachment(pendingPhotoMeta) && (
                          <div className="quick-save-option">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={confirmSubmitWithoutPhoto}
                                onChange={(event) => setConfirmSubmitWithoutPhoto(event.currentTarget.checked)}
                              />
                              Save this report without the pending photo.
                            </label>
                            <Button
                              className="button button-secondary button-compact"
                              type="button"
                              onClick={() => void handleLedgerSave({ skipPendingPhoto: true })}
                              disabled={!confirmSubmitWithoutPhoto || !canSaveLedger || saveStatus === "saving"}
                            >
                              Save report without photo
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="submission-actions">
                    <Button
                      className="button button-secondary"
                      type="button"
                      onClick={() => void handleLedgerSave()}
                      disabled={!canSaveLedger || saveStatus === "saving" || saveStatus === "saved"}
                    >
                      {saveLabel}
                    </Button>
                    {submissionUrl && (
                      <Button
                        className="button button-secondary"
                        type="button"
                        onClick={handleCopyLink}
                        disabled={!canCopyPermalink}
                        aria-disabled={!canCopyPermalink}
                        title={canCopyPermalink ? "Copy the record link" : "Check all three boxes to copy the record link"}
                        aria-describedby={!canCopyPermalink ? "copy-link-requirements" : undefined}
                      >
                        {linkCopyLabel}
                      </Button>
                    )}
                  </div>
                  {submissionUrl && !canCopyPermalink && (
                    <p className="helper" id="copy-link-requirements" role="status" aria-live="polite">Check all three boxes above to copy the record link.</p>
                  )}
                  {saveStatus === "saved" && submissionUrl && (
                    <p className="submission-note" role="status" aria-live="polite">
                      Saved. Record link: <a href={submissionUrl}>{submissionUrl}</a>. The building key isn't in the link, so neighbors will need it to see the record.
                    </p>
                  )}
                  {saveStatus === "error" && (
                    <p className="submission-error" role="alert">
                      {saveError || "We couldn't save the record, but your notice is still here. You can send it now and try saving again later."}
                    </p>
                  )}
                  {saveStatus === "saved" && saveWarnings.length > 0 && (
                    <div className="export-block" role="status" aria-live="polite">
                      <p className="helper">Saved. Check these before you share the record link:</p>
                      <ul className="helper-list">
                        {saveWarnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="privacy-strip" aria-live="polite">
                    <p className={`privacy-chip ${privacyStatus.hasContactHint ? "risk" : "ok"}`}>
                      {privacyStatus.hasContactHint ? "Email or phone number found" : "No email or phone number found"}
                    </p>
                    <p className={`privacy-chip ${privacyStatus.hasUnitHint ? "risk" : "ok"}`}>
                      {privacyStatus.hasUnitHint ? "Unit number found" : "No unit number found"}
                    </p>
                    <p className={`privacy-chip ${privacyStatus.hasEvidenceNote ? "ok" : "neutral"}`}>
                      {privacyStatus.hasEvidenceNote ? "Evidence note included" : "No evidence note"}
                    </p>
                  </div>
                  {linkStatusMessage && (
                    <p className="helper" role="status" aria-live="polite">
                      {linkStatusMessage}
                    </p>
                  )}
                  {(detailSummaryItems.length > 0 || savedMetaItems.length > 0) && (
                    <div className="submission-details">
                      <p className="helper">This goes in the record too:</p>
                      <ul>
                        {savedMetaItems.map((item) => (
                          <li key={item.label}>
                            <strong>{item.label}:</strong> {item.value}
                          </li>
                        ))}
                        {detailSummaryItems.map((item) => (
                          <li key={item.label}>
                            <strong>{item.label}:</strong> {item.value}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                      </>
                      )}
                  {moreActions}
                </div>
                )}
                <details className="helper-card share-summary">
                <summary>Summary for an inspector or legal aid (optional)</summary>
                <div className="export-header">
                  <div>
                    <p className="helper">Who is it for? {selectedAudience.description}</p>
                  </div>
                  <div className="export-actions">
                    <Button className="button button-secondary" type="button" onClick={handleSummaryCopy}>
                      {summaryCopyLabel}
                    </Button>
                    <Button className="button button-secondary" type="button" onClick={handleSummaryDownload}>
                      Download .txt
                    </Button>
                  </div>
                </div>
                <p className="helper" role="status" aria-live="polite">
                  {exportStatusMessage}
                </p>
                <div className="export-status">
                  <label>
                    Issue status
                    <SelectField
                      value={formState.exportStatus}
                      onValueChange={updateSelect("exportStatus")}
                      options={exportStatusOptions}
                      ariaLabel="Issue status"
                      placeholder="Select status"
                      required
                    />
                  </label>
                </div>
                <RadioGroup.Root
                  className="export-presets"
                  aria-label="Export audience"
                  value={exportAudience}
                  onValueChange={(value) => {
                    if (typeof value === "string") {
                      setExportAudience(value as ExportAudience);
                    }
                  }}
                >
                  {exportAudienceOptions.map((option) => (
                    <RadioGroup.Item
                      key={option.id}
                      value={option.id}
                      render={<div />}
                      className={`preset-card ${exportAudience === option.id ? "active" : ""}`}
                    >
                      <span className="preset-radio" aria-hidden="true">
                        <span className="preset-radio-outer">
                          <span className="preset-radio-indicator" />
                        </span>
                      </span>
                      <div>
                        <p className="preset-title">{option.label}</p>
                        <p className="helper">{option.description}</p>
                      </div>
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
                <pre className="output output-summary">{exportSummary}</pre>
                </details>
              </div>
              {backButton}
            </>
          )}

          {view === "next" && (
            <>
              {backButton}
              <RecordPanel
                timelineEntries={previewTimelineEntries}
                visibleNextSteps={visibleNextSteps}
                impactCount={impactCount}
                personal={Boolean(personal)}
                issueGuidance={issueGuidance}
                guidanceScript={guidanceScript}
                ruleCards={ruleCards}
              />
              {backButton}
            </>
          )}
        </form>
        )}
      </section>
    </div>
  );
};

export default NoticeBuilder;
