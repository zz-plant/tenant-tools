import { getDepositDeadlines, getProvisionInEffect } from "../../data/rules";
import { formatTimelineDate } from "../../lib/dateUtils";

/** The 30-day and 45-day dates, right under the move-out date they are counted from. */
export const DepositDates = ({ moveOutDate }: { moveOutDate: string }) => {
  const deadlines = getDepositDeadlines(moveOutDate);
  return (
    <div role="status">
      {deadlines && (
        <dl className="issue-guide-dates">
          <div>
            <dt>List of charges, if any, by</dt>
            <dd>{formatTimelineDate(deadlines.itemizedListBy)}</dd>
          </div>
          <div>
            <dt>Deposit by</dt>
            <dd>{formatTimelineDate(deadlines.returnBy)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
};

type DepositGuideCardProps = {
  /** `YYYY-MM-DD`. The card shows the rule in effect on this day. */
  today: string;
  tips: readonly string[];
};

const DepositGuideCard = ({ today, tips }: DepositGuideCardProps) => {
  const rule = getProvisionInEffect("deposit_return", today || undefined);
  return (
    <section className="issue-guide" aria-labelledby="deposit-guide-title">
      <h3 id="deposit-guide-title">When the deposit is due</h3>
      {rule && (
        <p>
          {rule.summary} ({rule.section})
        </p>
      )}
      {rule && (
        <ul className="helper-list">
          {rule.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      <ul className="helper-list">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </section>
  );
};

export default DepositGuideCard;
