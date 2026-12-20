import type { RuleItem, ValidateError, ValidateFieldsError } from 'async-validator';
import type { ComponentSize, FormItemValidateState } from './constants';

export type Arrayable<T> = T | T[];

export type FormItemProp = Arrayable<string>;

export interface FormItemRule extends RuleItem {
  trigger?: Arrayable<string>;
}

export interface FormRules {
  [field: string]: Arrayable<FormItemRule> | FormRules | undefined;
}

export type FormLabelPosition = 'left' | 'right' | 'top';
export type RequireAsteriskPosition = 'left' | 'right';

export interface FormScrollIntoViewOptions {
  behavior?: 'auto' | 'instant' | 'smooth';
  block?: 'start' | 'center' | 'end' | 'nearest';
  inline?: 'start' | 'center' | 'end' | 'nearest';
}

export interface FormProps {
  /** Control the size of components in this form. */
  size?: ComponentSize;
  /** Disable all form controls in this form. */
  disabled?: boolean;
  /** Form data model. */
  model?: object;
  /** Validation rules keyed by field path. */
  rules?: FormRules;
  /** Label placement. Defaults to `'right'`. */
  labelPosition?: FormLabelPosition;
  /** Side of the label where the required asterisk is placed. */
  requireAsteriskPosition?: RequireAsteriskPosition;
  /** Width of every label, for example `'80px'` or `'auto'`. */
  labelWidth?: string | number;
  /** Text appended to every label. */
  labelSuffix?: string;
  /** Lay out form items inline. */
  inline?: boolean;
  /** Render validation messages inline with the field content. */
  inlineMessage?: boolean;
  /** Reserve space for validation status icons in controls. */
  statusIcon?: boolean;
  /** Show validation messages. Defaults to `true`. */
  showMessage?: boolean;
  /** Revalidate when the `rules` prop changes. Defaults to `true`. */
  validateOnRuleChange?: boolean;
  /** Hide the required asterisk while keeping validation. */
  hideRequiredAsterisk?: boolean;
  /** Scroll the first invalid field into view after validation fails. */
  scrollToError?: boolean;
  /** Options passed to `scrollIntoView`. */
  scrollIntoViewOptions?: FormScrollIntoViewOptions | boolean;
}

export type FormValidateCallback = (
  isValid: boolean,
  invalidFields?: ValidateFieldsError,
) => Promise<void> | void;

export type FormValidationResult = Promise<boolean>;

export interface FormValidateFailure {
  errors: ValidateError[] | null;
  fields: ValidateFieldsError;
}

export type FormEmit = (
  event: 'validate',
  prop: FormItemProp,
  isValid: boolean,
  message: string,
) => void;

export interface FormLabelWidthContext {
  autoLabelWidth: string;
  registerLabelWidth(val: number, oldVal: number): void;
  deregisterLabelWidth(val: number): void;
}

export interface FormContext extends FormProps, FormLabelWidthContext {
  emit: FormEmit;
  getField(prop: FormItemProp): FormItemContext | undefined;
  addField(field: FormItemContext): void;
  removeField(field: FormItemContext, oldPropString?: string): void;
  resetFields(props?: Arrayable<FormItemProp>): void;
  setInitialValues(initModel: object): void;
  clearValidate(props?: Arrayable<FormItemProp>): void;
  validateField(
    props?: Arrayable<FormItemProp>,
    callback?: FormValidateCallback,
  ): FormValidationResult;
}

export interface FormItemProps {
  /** Label text. */
  label?: string;
  /** Width of this label, for example `'80px'` or `'auto'`. */
  labelWidth?: string | number;
  /** Override the form's label placement. */
  labelPosition?: FormLabelPosition | '';
  /** Path into the form model. */
  prop?: FormItemProp;
  /** Required state; overrides `required` in the rules when set. */
  required?: boolean;
  /** Validation rules for this field. */
  rules?: Arrayable<FormItemRule>;
  /** Manually set an error message. */
  error?: string;
  /** Manually set the validation state. */
  validateStatus?: FormItemValidateState;
  /** `for` attribute of the label. */
  for?: string;
  /** Render the validation message inline. */
  inlineMessage?: boolean;
  /** Show the validation message. Defaults to `true`. */
  showMessage?: boolean;
  /** Control the size of this form item. */
  size?: ComponentSize;
}

export interface FormItemContext extends Omit<FormItemProps, 'size'> {
  $el: HTMLDivElement | undefined;
  size: ComponentSize;
  validateMessage: string;
  validateMessageId: string;
  validateState: FormItemValidateState;
  isGroup: boolean;
  labelId: string;
  inputIds: string[];
  hasLabel: boolean;
  fieldValue: unknown;
  propString: string;
  addInputId(id: string): void;
  removeInputId(id: string): void;
  validate(trigger: string, callback?: FormValidateCallback): FormValidationResult;
  resetField(): void;
  clearValidate(): void;
  setInitialValue(value: unknown): void;
  getInitialValue(): unknown;
}
