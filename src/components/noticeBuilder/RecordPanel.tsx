import { useState } from "react";
import { Button } from "../ui";
import { formatTimelineDate } from "../../lib/dateUtils";
import type { SubmissionTimelineEntry } from "../../lib/submissionTimeline";
import type { RuleCard } from "../../data/rules";
import { helpResourceGroups, toTelHref } from "../../data/helpResources";
import type { NextStep } from "./logic";
import { city } from "../../cities";

type RecordPanelProps = {
  canShowAfterBasics: boolean;
  /** Phones show this panel only on the last step, so the steps above stay short. */
  hideOnPhone?: boolean;
  onGoToStep1: () => void;
  timelineEntries: SubmissionTimelineEntry[];
  visibleNextSteps: NextStep[];
  impactCount: number;
  /** One household's problem, which neighbors do not see, so there is no count. */
  personal?: boolean;
  issueGuidance: { category: string; nextStep: string } | null;
  guidanceScript: string;
  ruleCards: RuleCard[];
};

/** "Record and next steps": timeline, unlockable next steps, report count, and public info links. */
const RecordPanel = ({
  canShowAfterBasics,
  hideOnPhone = false,
  onGoToStep1,
  timelineEntries,
  visibleNextSteps,
  impactCount,
  personal = false,
  issueGuidance,
  guidanceScript,
  ruleCards,
}: RecordPanelProps) => {
  const [scriptCopyLabel, setScriptCopyLabel] = useState("Copy 311 script");

  return (
    <section className={`panel panel-highlight record-panel${!canShowAfterBasics || hideOnPhone ? " record-panel-mobile-hidden" : ""}`} id="record">
    <div>
      <h2>Record and next steps</h2>
      <p className="helper">What to do after you send the notice.</p>
    </div>
    {!canShowAfterBasics ? (
      <div className="record-locked">
        <p className="helper">Finish step 1 to see this section.</p>
        <Button className="button button-secondary" type="button" onClick={onGoToStep1}>
          Go to step 1
        </Button>
      </div>
    ) : (
      <>
        <div>
          <h3>{personal ? "Timeline" : "Issue timeline"}</h3>
          {timelineEntries.length > 0 ? (
            <ul className="timeline">
              {timelineEntries.map((entry) => (
                <li key={`${entry.label}-${entry.date}`}>
                  <p className="timeline-date">{formatTimelineDate(entry.date)}</p>
                  <p className="timeline-label">{entry.label}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="helper">Add a date above to show the timeline.</p>
          )}
        </div>

        <div>
          <h3>What usually happens next</h3>
          <ul className="next-steps">
            {visibleNextSteps.map((step) => (
              <li key={step.label} className={step.unlocked ? "" : "locked"}>
                <div className="next-step-row">
                  <div>
                    <p className="next-step-title">{step.label}</p>
                    <p className="helper">
                      {!step.reminderDate
                        ? personal
                          ? step.unlocked
                            ? "You can do this now."
                            : "Add the date to see when you can do this."
                          : "Add the date the problem started to see when you can send this."
                        : step.unlocked
                          ? "You can do this now."
                          : `You can send this on ${formatTimelineDate(step.reminderDate)}, in ${step.remaining} day${step.remaining === 1 ? "" : "s"}, if it isn't fixed by then.`}
                    </p>
                  </div>
                  {!step.unlocked && step.calendarLink && (
                    <a className="button button-secondary calendar-link" href={step.calendarLink} target="_blank" rel="noreferrer">
                      Remind me in Google Calendar
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {!personal && (
        <div>
          <h3>Neighbors with this problem</h3>
          <div className="impact">
            <div className="impact-summary">
              <p className="impact-count">{impactCount}</p>
              <div>
                <p className="impact-label">{impactCount === 1 ? "Household reporting" : "Households reporting"}</p>
                <p className="impact-hint">You're included. Once you save, neighbors with the same problem can tap “Me too”.</p>
              </div>
            </div>
          </div>
        </div>
        )}

        <div>
          <h3>Help and sources</h3>
          <p className="helper">This is for information only and is not legal advice.</p>
          {issueGuidance && (
            <details className="helper-card">
              <summary>311 call info</summary>
              <div className="helper-card-body">
                <p>
                  <strong>311 request to choose:</strong> {issueGuidance.category}
                </p>
                <p>
                  <strong>What to say:</strong> {guidanceScript}
                </p>
                <p>
                  <strong>What happens next:</strong> {issueGuidance.nextStep}
                </p>
                <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <a className="button button-compact" href="tel:311">
                    Call 311
                  </a>
                  <Button
                    className="button button-secondary button-compact"
                    type="button"
                    onClick={async () => {
                      if (guidanceScript) {
                        await navigator.clipboard.writeText(guidanceScript);
                        setScriptCopyLabel("Script copied");
                        setTimeout(() => setScriptCopyLabel("Copy 311 script"), 2000);
                      }
                    }}
                  >
                    {scriptCopyLabel}
                  </Button>
                  <a
                    className="button button-secondary button-compact"
                    href={city.service311.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open {city.service311.portalLabel} ↗
                  </a>
                </div>
              </div>
            </details>
          )}

          {ruleCards.length > 0 && (
            <details className="helper-card">
              <summary>Local rules (information only)</summary>
              <div className="helper-card-body">
                <ul className="rule-cards">
                  {ruleCards.map((card) => (
                    <li key={card.id} className="rule-card">
                      <h4>{card.title}</h4>
                      {card.section && <p className="rule-meta">{card.section}</p>}
                      <p>{card.summary}</p>
                      {card.details && (
                        <ul className="rule-details">
                          {card.details.map((detail) => (
                            <li key={detail}>{detail}</li>
                          ))}
                        </ul>
                      )}
                      {card.upcoming && (
                        <div className="rule-upcoming">
                          <p>
                            <strong>Starting {formatTimelineDate(card.upcoming.startDate)}:</strong>{" "}
                            {card.upcoming.summary}
                          </p>
                          {card.upcoming.details && (
                            <ul className="rule-details">
                              {card.upcoming.details.map((detail) => (
                                <li key={detail}>{detail}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                      <ul className="rule-sources">
                        {card.sources.map((source) => (
                          <li key={source.url}>
                            <a href={source.url} target="_blank" rel="noreferrer">
                              {source.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                      <p className="rule-meta">Last checked: {formatTimelineDate(card.lastReviewed)}</p>
                    </li>
                  ))}
                </ul>
                <p>
                  <a href="/rights" target="_blank" rel="noreferrer">
                    Printable short guide to Chicago tenant rules
                  </a>
                </p>
              </div>
            </details>
          )}

          <details className="helper-card">
            <summary>Where to get help</summary>
            <div className="helper-card-body help-resources">
              <p>None of your information goes to these groups.</p>
              {helpResourceGroups.map((group) => (
                <div key={group.id} className="help-group">
                  <h4>{group.title}</h4>
                  {group.note && <p>{group.note}</p>}
                  <ul className="help-list">
                    {group.items.map((item) => (
                      <li key={item.url}>
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.name}
                        </a>
                        {item.phone && (
                          <>
                            {" · "}
                            <a href={toTelHref(item.phone)}>{item.phone}</a>
                          </>
                        )}
                        <span className="help-description">{item.description}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        </div>
      </>
    )}
  </section>
);
};

export default RecordPanel;
