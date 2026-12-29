import { Input } from "../ui";
import { fieldDefinitions } from "../../data/noticeData";
import { detailCharacterLimit } from "../../lib/submissions";
import { formatDate } from "../../lib/dateUtils";
import { factualTagOptions, freeTextSafetyNote } from "./constants";
import type { FormState, NoticeQuestion } from "./logic";

type NoticeQuestionsProps = {
  /** Start of each field's id. */
  idPrefix: string;
  questions: NoticeQuestion[];
  state: FormState;
  onChange: (update: (prev: FormState) => FormState) => void;
  onTagClick: (field: NoticeQuestion["field"], tag: string) => void;
};

/** The facts this notice cannot be sent without. They stay on screen after they are filled in. */
const NoticeQuestions = ({ idPrefix, questions, state, onChange, onTagClick }: NoticeQuestionsProps) => {
  if (questions.length === 0) {
    return null;
  }
  return (
    <>
      {questions.map(({ field, question, unknownField }) => {
        const value = String(state[field] ?? "");
        const definition: { type?: string; placeholder?: string } | undefined =
          field in fieldDefinitions ? fieldDefinitions[field as keyof typeof fieldDefinitions] : undefined;
        const isDate = field === "startDate" || field === "firstMessageDate" || definition?.type === "date";
        const tags = isDate ? undefined : factualTagOptions[field as keyof typeof fieldDefinitions];
        const inputId = `${idPrefix}-${field}`;
        return (
          <div key={field} className="notice-question">
            <label htmlFor={inputId}>{question}</label>
            {tags && (
              <div className="fact-tag-row" role="group" aria-label={`${question} Quick answers`}>
                {tags.map((tag) => {
                  const isIncluded = value.toLowerCase().includes(tag.toLowerCase());
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`fact-tag ${isIncluded ? "fact-tag-included" : ""}`}
                      aria-pressed={isIncluded}
                      onClick={() => onTagClick(field, tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
            <Input
              id={inputId}
              className="input"
              type={isDate ? "date" : "text"}
              // A deposit notice can be written before moving out. Everything else has already happened.
              max={isDate && field !== "moveOutDate" ? formatDate(new Date()) : undefined}
              value={value}
              onChange={(event) => {
                const next = event.currentTarget.value;
                onChange((prev) => ({ ...prev, [field]: next, ...(unknownField ? { [unknownField]: false } : {}) }));
              }}
              placeholder={isDate ? undefined : tags ? "Or type it here" : definition?.placeholder}
              maxLength={isDate ? undefined : detailCharacterLimit}
              aria-describedby={isDate ? undefined : `${inputId}-note`}
            />
            {!isDate && (
              <p className="helper" id={`${inputId}-note`}>
                {freeTextSafetyNote}
              </p>
            )}
            {unknownField && (
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(state[unknownField])}
                  onChange={(event) => {
                    const isUnknown = event.currentTarget.checked;
                    onChange((prev) => ({ ...prev, [unknownField]: isUnknown, [field]: isUnknown ? "" : prev[field] }));
                  }}
                />
                I don't know the exact date
              </label>
            )}
          </div>
        );
      })}
    </>
  );
};

export default NoticeQuestions;
