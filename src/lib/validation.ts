export type FieldError = string;
export type Validator<T> = (value: T) => FieldError | null;

export const required = (msg = 'この項目は必須です'): Validator<string> => (v) =>
  v != null && String(v).trim().length > 0 ? null : msg;

export const minLength = (len: number, msg?: string): Validator<string> => (v) =>
  (v ?? '').length >= len ? null : msg || `${len}文字以上で入力してください`;

export const pattern = (re: RegExp, msg = '形式が正しくありません'): Validator<string> => (v) =>
  re.test(v ?? '') ? null : msg;

export const email = (msg = 'メールアドレスの形式が正しくありません'): Validator<string> =>
  pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, msg);

export function compose<T>(...validators: Validator<T>[]): Validator<T> {
  return (v: T) => {
    for (const fn of validators) {
      const res = fn(v);
      if (res) return res;
    }
    return null;
  };
}

export type Schema<T extends Record<string, any>> = {
  [K in keyof T]?: Validator<T[K]>;
};

export function validate<T extends Record<string, any>>(data: T, schema: Schema<T>) {
  const errors: Partial<Record<keyof T, FieldError>> = {};
  for (const key in schema) {
    const validator = schema[key];
    if (!validator) continue;
    const err = validator(data[key]);
    if (err) errors[key] = err;
  }
  return errors;
}
