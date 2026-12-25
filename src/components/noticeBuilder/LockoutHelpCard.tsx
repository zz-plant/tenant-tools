import { toTelHref } from "../../data/helpResources";
import { lockoutHelp } from "../../data/rules";
import { formatTimelineDate } from "../../lib/dateUtils";

/** Who to call during a lockout or a shutoff. It shows above the notice, because a call helps sooner than a letter. */
const LockoutHelpCard = () => (
  <section className="issue-guide issue-guide-urgent" aria-labelledby="lockout-help-title">
    <h3 id="lockout-help-title">{lockoutHelp.title}</h3>
    <p>{lockoutHelp.intro}</p>
    <ul className="help-list issue-guide-calls">
      {lockoutHelp.calls.map((call) => (
        <li key={call.phone}>
          <span>{call.text}</span>
          <a className="help-call" href={toTelHref(call.phone)}>
            Call {call.phone}
          </a>
        </li>
      ))}
    </ul>
    <ul className="helper-list">
      {lockoutHelp.tips.map((tip) => (
        <li key={tip}>{tip}</li>
      ))}
    </ul>
    <p>{lockoutHelp.groups_intro}</p>
    <ul className="help-list issue-guide-calls">
      {lockoutHelp.groups.map((group) => (
        <li key={group.phone}>
          <span>
            <strong>{group.name}.</strong> {group.description}
          </span>
          <a className="help-call" href={toTelHref(group.phone)}>
            Call {group.phone}
          </a>
        </li>
      ))}
    </ul>
    <details className="helper-card">
      <summary>Is this a lockout?</summary>
      <div className="helper-card-body">
        <ul className="helper-list">
          {lockoutHelp.other_cases.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <ul className="rule-sources">
          {lockoutHelp.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title}
              </a>
            </li>
          ))}
        </ul>
        <p className="rule-meta">Last checked: {formatTimelineDate(lockoutHelp.last_reviewed)}</p>
      </div>
    </details>
    <p>
      <strong>{lockoutHelp.after}</strong>
    </p>
  </section>
);

export default LockoutHelpCard;
