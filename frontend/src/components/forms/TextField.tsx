import { forwardRef, type InputHTMLAttributes } from 'react';
import styles from './TextField.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Required so the label, hint and error can be programmatically associated. */
  id: string;
  /** Visible label text. */
  label: string;
  /** Optional hint rendered below the label. */
  hint?: string;
  /** Error message; when set the input is marked aria-invalid and references it. */
  error?: string | null;
}

/**
 * Accessible text input with a visible label, optional hint and an error message
 * referenced through aria-describedby.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { id, label, hint, error, className, 'aria-describedby': describedBy, type = 'text', ...rest },
  ref,
) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedByIds = [describedBy, hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
      <input
        {...rest}
        ref={ref}
        id={id}
        type={type}
        className={[styles.input, error ? styles.inputInvalid : '', className ?? '']
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds}
      />
    </div>
  );
});

export default TextField;
