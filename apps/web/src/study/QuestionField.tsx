import { useEffect, useRef, useState } from 'react';
import { ScaleSlider } from '@myrte/ui';
import { formatGoalValue } from '../goals/goals';
import {
  answerMap,
  EFFECTS,
  goalSliderRange,
  readAnswer,
  writeAnswer,
  type Answers,
  type Note,
  type Option,
  type Question,
} from './questionnaire';

function Choice({
  option,
  on,
  multiple,
  onPick,
}: {
  option: Option;
  on: boolean;
  multiple?: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className="q-choice"
      {...(multiple ? { 'aria-pressed': on } : { role: 'radio', 'aria-checked': on })}
      onClick={onPick}
    >
      {option.label}
    </button>
  );
}

function NoteField({
  note,
  answers,
  onAnswers,
}: {
  note: Note;
  answers: Answers;
  onAnswers: (next: Answers) => void;
}) {
  const text = typeof answers[note.key] === 'string' ? (answers[note.key] as string) : '';
  const [open, setOpen] = useState(text !== '');
  const field = useRef<HTMLTextAreaElement>(null);
  const opened = useRef(false);
  // Focus only after a tap on the button, never when the screen opens.
  useEffect(() => {
    if (open && opened.current) field.current?.focus();
  }, [open]);
  if (!open)
    return (
      <button
        type="button"
        className="quiet"
        onClick={() => {
          opened.current = true;
          setOpen(true);
        }}
      >
        {note.label}
      </button>
    );
  return (
    <div>
      <label htmlFor={`q-note-${note.key}`}>{note.label} (facultatif)</label>
      <textarea
        id={`q-note-${note.key}`}
        ref={field}
        maxLength={400}
        rows={2}
        value={text}
        onChange={(event) => onAnswers({ ...answers, [note.key]: event.target.value })}
      />
    </div>
  );
}

/** The answer area of one screen. `onAnswers(next, true)` also moves on. */
export function QuestionField({
  question,
  answers,
  labelId,
  compact = false,
  onAnswers,
}: {
  question: Question;
  answers: Answers;
  labelId: string;
  /** Several questions share the screen: smaller sliders, two-column choices. */
  compact?: boolean;
  onAnswers: (next: Answers, moveOn?: boolean) => void;
}) {
  const value = readAnswer(question, answers);
  const number = typeof value === 'number' ? value : null;
  const set = (next: unknown, moveOn?: boolean) =>
    onAnswers(writeAnswer(question, answers, next), moveOn);
  const note = question.note ? (
    <NoteField note={question.note} answers={answers} onAnswers={(next) => onAnswers(next)} />
  ) : null;

  switch (question.type) {
    case 'slider':
      return (
        <>
          <ScaleSlider
            min={question.min}
            max={question.max}
            value={number}
            onChange={(next) => set(next)}
            label={question.text}
            compact={compact}
            lowLabel={question.low}
            highLabel={question.high}
          />
          {question.unused ? (
            <button
              type="button"
              className="q-choice"
              aria-pressed={value === 'unused'}
              onClick={() => set('unused', true)}
            >
              {question.unused}
            </button>
          ) : null}
        </>
      );
    case 'mechanism-scale':
      return (
        <ScaleSlider
          min={1}
          max={5}
          value={number}
          onChange={(next) => set(next)}
          label={question.text}
          compact={compact}
          lowLabel="Pas du tout"
          highLabel="Beaucoup"
        />
      );
    case 'goal-score':
      return (
        <ScaleSlider
          min={1}
          max={10}
          value={number}
          onChange={(next) => set(next)}
          label={question.text}
          compact={compact}
          lowLabel={question.low}
          highLabel={question.high}
        />
      );
    case 'goal-value': {
      const { goal } = question;
      const range = goalSliderRange(goal);
      return (
        <ScaleSlider
          min={0}
          max={range.max}
          step={range.step}
          start={goal.current_value ?? 0}
          value={number}
          onChange={(next) => set(next)}
          label={question.text}
          compact={compact}
          lowLabel={formatGoalValue(0, goal.unit)}
          highLabel={`Cap : ${formatGoalValue(goal.target_value ?? range.max, goal.unit)}`}
          ticks={false}
          format={(next) => formatGoalValue(next, goal.unit)}
          emptyHint={
            goal.current_value === null
              ? 'Faites glisser jusqu’à votre niveau'
              : `Dernier niveau noté : ${formatGoalValue(goal.current_value, goal.unit)}`
          }
        />
      );
    }
    case 'choice':
    case 'yesno': {
      const options =
        question.type === 'choice'
          ? question.options
          : [
              { id: 'yes', label: 'Oui' },
              { id: 'no', label: 'Non' },
            ];
      const current = value === true ? 'yes' : value === false ? 'no' : value;
      return (
        <>
          <div
            className={
              options.length > 5 ||
              options.length === 2 ||
              (compact && options.every((option) => option.label.length <= 22))
                ? 'q-choices is-two'
                : 'q-choices'
            }
            role="radiogroup"
            aria-labelledby={labelId}
          >
            {options.map((option) => (
              <Choice
                key={option.id}
                option={option}
                on={current === option.id}
                // A question with a note stays on screen, so that the note can be added.
                onPick={() =>
                  set(question.type === 'yesno' ? option.id === 'yes' : option.id, !question.note)
                }
              />
            ))}
          </div>
          {note}
        </>
      );
    }
    case 'choices': {
      const list = Array.isArray(value) ? (value as string[]) : [];
      const toggle = (id: string) => {
        if (list.includes(id)) return set(list.filter((item) => item !== id));
        // "Nothing in particular" and the other answers exclude each other.
        return set(id === 'none' ? ['none'] : [...list.filter((item) => item !== 'none'), id]);
      };
      return (
        <>
          <div
            className={
              question.options.length > 6 ||
              (compact && question.options.every((option) => option.label.length <= 22))
                ? 'q-choices is-two'
                : 'q-choices'
            }
            role="group"
            aria-labelledby={labelId}
          >
            {question.options.map((option) => (
              <Choice
                key={option.id}
                option={option}
                multiple
                on={list.includes(option.id)}
                onPick={() => toggle(option.id)}
              />
            ))}
          </div>
          {note}
        </>
      );
    }
    case 'mechanism-effects':
      return (
        <>
          {(
            [
              ['d4a', 'Sur votre motivation'],
              ['d4b', 'Sur le maintien de vos séances'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="q-effects">
              <p id={`${key}-${question.row.id}-label`}>
                <strong>{label}</strong>
              </p>
              <div role="radiogroup" aria-labelledby={`${key}-${question.row.id}-label`}>
                {EFFECTS.map((option) => (
                  <Choice
                    key={option.id}
                    option={option}
                    on={answerMap(answers[key])[question.row.id] === option.id}
                    onPick={() =>
                      onAnswers({
                        ...answers,
                        [key]: { ...answerMap(answers[key]), [question.row.id]: option.id },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </>
      );
  }
}
